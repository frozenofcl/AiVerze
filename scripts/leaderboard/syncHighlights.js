import fs from "fs";
import {
  buildArenaChart,
  buildImageCharts,
  extractArenaRows,
  extractFlightPayload,
  extractImageLeaderboard,
  extractLanguageHighlights,
  extractSpeechChart,
} from "./aaFlight.js";

const AA_BASE = "https://artificialanalysis.ai";
const MIN_BARS = 5;

const URLS = {
  home: `${AA_BASE}/`,
  imageT2I: `${AA_BASE}/image/leaderboard/text-to-image`,
  imageEdit: `${AA_BASE}/image/leaderboard/editing`,
  videoT2V: `${AA_BASE}/video/leaderboard/text-to-video`,
  videoI2V: `${AA_BASE}/video/leaderboard/image-to-video`,
  videoEdit: `${AA_BASE}/video/leaderboard/video-editing`,
  stt: `${AA_BASE}/speech-to-text`,
  tts: `${AA_BASE}/text-to-speech/leaderboard/controlled-voice`,
  sts: `${AA_BASE}/speech-to-speech`,
};

function parseExportJson(content, exportName) {
  const marker = `export const ${exportName}`;
  const idx = content.indexOf(marker);
  if (idx === -1) return null;
  const eq = content.indexOf("=", idx + marker.length);
  if (eq === -1) return null;
  const end = content.indexOf(";\n", eq);
  const raw = (end === -1 ? content.slice(eq + 1) : content.slice(eq + 1, end)).trim().replace(/;$/, "");
  try {
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

function loadPreviousHighlights(targetFile) {
  if (!fs.existsSync(targetFile)) return null;
  const text = fs.readFileSync(targetFile, "utf-8");
  const language = parseExportJson(text, "LANGUAGE_HIGHLIGHTS");
  const media = parseExportJson(text, "MEDIA_HIGHLIGHTS");
  if (!language || !media) return null;
  return { language, media };
}

function isValidChart(chart) {
  return (
    chart &&
    Array.isArray(chart.bars) &&
    chart.bars.length >= MIN_BARS &&
    chart.bars.every((b) => b && typeof b.name === "string" && typeof b.value === "number" && Number.isFinite(b.value))
  );
}

function pickChart(fresh, fallback, label, stats, warnings) {
  if (isValidChart(fresh)) {
    stats.updated.push(label);
    return fresh;
  }
  if (isValidChart(fallback)) {
    stats.reused.push(label);
    warnings.push(`${label}: reused previous snapshot`);
    return fallback;
  }
  throw new Error(`Highlight chart "${label}" failed to parse and no previous snapshot exists`);
}

async function fetchFlight(fetchUrl, url) {
  const html = await fetchUrl(url);
  return extractFlightPayload(html);
}

export async function syncHighlights({ fetchUrl, targetFile, syncedAt }) {
  const prev = loadPreviousHighlights(targetFile);
  const stats = { updated: [], reused: [] };
  const warnings = [];

  const keys = Object.keys(URLS);
  const settled = await Promise.allSettled(keys.map((key) => fetchFlight(fetchUrl, URLS[key])));
  const flights = {};
  for (let i = 0; i < keys.length; i++) {
    const key = keys[i];
    const res = settled[i];
    if (res.status === "fulfilled") {
      flights[key] = res.value;
    } else {
      warnings.push(`Fetch ${URLS[key]} failed: ${res.reason?.message || res.reason}`);
    }
  }

  const safeRun = (label, fn) => {
    try {
      return fn();
    } catch (err) {
      warnings.push(`${label} parse warning: ${err.message}`);
      return null;
    }
  };

  // Language Models (homepage Highest & API Default)
  const freshLang = flights.home ? safeRun("Language highlights", () => extractLanguageHighlights(flights.home)) : null;
  const language = {
    highest: [0, 1, 2].map((i) =>
      pickChart(freshLang?.highest?.[i], prev?.language?.highest?.[i], `Language (Highest) #${i + 1}`, stats, warnings),
    ),
    default: [0, 1, 2].map((i) =>
      pickChart(freshLang?.default?.[i], prev?.language?.default?.[i], `Language (Default) #${i + 1}`, stats, warnings),
    ),
  };

  // Image (Text to Image, Cost, Image Editing)
  const t2iRows = flights.imageT2I ? safeRun("Image T2I", () => extractImageLeaderboard(flights.imageT2I)) : null;
  const editRows = flights.imageEdit ? safeRun("Image Editing", () => extractImageLeaderboard(flights.imageEdit)) : null;
  const freshImage = buildImageCharts({
    textToImageRows: t2iRows ?? [],
    editingRows: editRows ?? [],
  });
  const image = freshImage.map((chart, i) =>
    pickChart(chart, prev?.media?.Image?.[i], `Image / ${chart.title}`, stats, warnings),
  );

  // Video (Text to Video, Image to Video, Video Editing)
  const videoSpecs = [
    { key: "videoT2V", meta: { title: "Text to Video", subtitle: "Video Arena Elo" } },
    { key: "videoI2V", meta: { title: "Image to Video", subtitle: "Video Arena Elo" } },
    { key: "videoEdit", meta: { title: "Video Editing", subtitle: "Video Arena Elo" } },
  ];
  const video = videoSpecs.map(({ key, meta }, i) => {
    const fresh = flights[key]
      ? safeRun(`Video / ${meta.title}`, () => buildArenaChart(extractArenaRows(flights[key]), meta))
      : null;
    return pickChart(fresh, prev?.media?.Video?.[i], `Video / ${meta.title}`, stats, warnings);
  });

  // Speech (STT, TTS Controlled Voice, STS)
  const freshStt = flights.stt
    ? safeRun("Speech / STT", () =>
        extractSpeechChart(
          flights.stt,
          "% of words transcribed incorrectly",
          { title: "Speech to Text", subtitle: "AA-WER · Word error rate", format: "wer", lower: true },
          { scale: 100, decimals: 2 },
        ),
      )
    : null;
  const freshTts = flights.tts
    ? safeRun("Speech / TTS", () =>
        buildArenaChart(extractArenaRows(flights.tts), {
          title: "Text to Speech",
          subtitle: "Controlled Voice Arena preference Elo",
        }),
      )
    : null;
  const freshSts = flights.sts
    ? safeRun("Speech / STS", () =>
        extractSpeechChart(
          flights.sts,
          "Speech Reasoning, Agentic Performance",
          {
            title: "Speech to Speech",
            subtitle: "Reasoning, agent performance, preference and task success",
          },
          { scale: 1, decimals: 2 },
        ),
      )
    : null;

  const speech = [
    pickChart(freshStt, prev?.media?.Speech?.[0], "Speech / Speech to Text", stats, warnings),
    pickChart(freshTts, prev?.media?.Speech?.[1], "Speech / Text to Speech", stats, warnings),
    pickChart(freshSts, prev?.media?.Speech?.[2], "Speech / Speech to Speech", stats, warnings),
  ];

  const media = { Image: image, Video: video, Speech: speech };

  if (!stats.updated.length) {
    throw new Error(`No highlight charts could be refreshed from Artificial Analysis. Warnings: ${warnings.join(" | ")}`);
  }

  const output = `// Artificial Analysis highlight charts (Language, Image, Video, Speech)
// Automatically synced via 'npm run sync:leaderboard'

export interface HighlightBar {
  name: string;
  lab: string;
  color: string;
  value: number;
  noApi?: boolean;
  path?: string;
}

export interface HighlightChart {
  title: string;
  subtitle: string;
  bars: HighlightBar[];
  lower?: boolean;
  format?: "usd" | "wer" | "minutes";
}

export type HighlightCategory = "Language Models" | "Image" | "Video" | "Speech";

export const HIGHLIGHT_UPDATED_AT: string = ${JSON.stringify(syncedAt)};

export const LANGUAGE_HIGHLIGHTS: { highest: HighlightChart[]; default: HighlightChart[] } = ${JSON.stringify(language, null, 2)};

export const MEDIA_HIGHLIGHTS: Record<Exclude<HighlightCategory, "Language Models">, HighlightChart[]> = ${JSON.stringify(media, null, 2)};
`;

  fs.writeFileSync(targetFile, output, "utf-8");
  return { stats, warnings };
}

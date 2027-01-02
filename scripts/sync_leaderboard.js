import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import { logActionExecution } from "./logger.js";
import { extractFlightPayload, extractLanguageModels, sanitizeId } from "./leaderboard/aaFlight.js";
import { syncHighlights } from "./leaderboard/syncHighlights.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, "..");
const targetFile = path.join(rootDir, "src", "data", "leaderboardData.ts");
const highlightsFile = path.join(rootDir, "src", "data", "leaderboardHighlights.ts");

function parseTokens(num) {
  if (num == null) return "—";
  if (num >= 1000000) return `${Math.round(num / 1000000)}M`;
  if (num >= 1000) return `${Math.round(num / 1000)}k`;
  return `${num}`;
}

function pct(scores, key) {
  return scores[key] != null ? Math.round(scores[key] * 10000) / 100 : null;
}

async function fetchUrl(url) {
  const res = await fetch(url, {
    signal: AbortSignal.timeout(25000),
    headers: {
      "User-Agent":
        "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
    },
  });
  if (!res.ok) throw new Error(`HTTP ${res.status} for ${url}`);
  return await res.text();
}

function normalizeRawScores(scores) {
  const out = {};
  for (const key of Object.keys(scores).sort()) {
    const val = scores[key];
    out[key] = typeof val === "number" && Number.isFinite(val) ? val : null;
  }
  return out;
}

function enrichPriceFromOpenRouter(slug, orByModelSlug, inPrice, outPrice) {
  if (inPrice != null && outPrice != null) return { inPrice, outPrice };
  const om = orByModelSlug.get(slug);
  if (!om?.pricing) return { inPrice, outPrice };
  const pIn = parseFloat(om.pricing.prompt || 0) * 1000000;
  const pOut = parseFloat(om.pricing.completion || 0) * 1000000;
  return {
    inPrice: inPrice == null && pIn > 0 ? Math.round(pIn * 100) / 100 : inPrice,
    outPrice: outPrice == null && pOut > 0 ? Math.round(pOut * 100) / 100 : outPrice,
  };
}

function buildModels(rawModels, orData) {
  const orByModelSlug = new Map();
  for (const om of orData) {
    if (!om?.id || om.id.includes(":")) continue;
    const modelSlug = sanitizeId(om.id.split("/").slice(1).join("/"));
    if (!orByModelSlug.has(modelSlug)) orByModelSlug.set(modelSlug, om);
  }

  const processedList = [];
  const seenIds = new Set();
  const allScoreKeys = new Set();

  for (const raw of rawModels) {
    const slug = raw.release?.slug || "unknown";
    const releaseName = raw.release?.name || raw.name || "Unknown";
    const suffix = raw.suffix || "";
    const cleanSuffix = suffix ? suffix.replace(/,\s*default\s*fallback/i, "").trim() : "";
    const customId = cleanSuffix ? `${slug}-${cleanSuffix}` : slug;
    const finalId = sanitizeId(customId);

    if (seenIds.has(finalId)) continue;
    seenIds.add(finalId);

    const scores = raw.scores || {};
    for (const k of Object.keys(scores)) allScoreKeys.add(k);

    const intel = typeof raw.intelligenceIndex === "number" && Number.isFinite(raw.intelligenceIndex)
      ? raw.intelligenceIndex
      : null;
    const cost = raw.intelligenceIndexCostPerTask ?? null;
    const timeSec = raw.intelligenceIndexTimePerTask != null ? raw.intelligenceIndexTimePerTask : null;
    const timeMin = timeSec != null ? Math.round((timeSec / 60) * 10) / 10 : null;
    const ttfa =
      raw.timeToFirstAnswerToken != null
        ? Math.round(raw.timeToFirstAnswerToken * 100) / 100
        : raw.timeToFirstToken != null
          ? Math.round(raw.timeToFirstToken * 100) / 100
          : null;

    const contextTokens = raw.contextWindowTokens ?? undefined;
    const isOpenWeights = Boolean(raw.isOpenWeights);
    const { inPrice, outPrice } = enrichPriceFromOpenRouter(
      slug,
      orByModelSlug,
      raw.price1mInputTokens != null ? raw.price1mInputTokens : null,
      raw.price1mOutputTokens != null ? raw.price1mOutputTokens : null,
    );

    const elo = scores["aa-briefcase"] != null ? scores["aa-briefcase"] : null;
    const creatorName = raw.modelCreatorName || "AI Lab";
    const displayName = raw.name || releaseName;
    const metricParts = [];
    if (intel !== null) metricParts.push(`an Intelligence Index of ${Math.round(intel)}`);
    if (elo !== null) metricParts.push(`a Briefcase Elo of ${Math.round(elo)}`);
    if (contextTokens != null) metricParts.push(`a ${parseTokens(contextTokens)} context window`);
    const metricsText =
      metricParts.length > 1
        ? `${metricParts.slice(0, -1).join(", ")}, and ${metricParts[metricParts.length - 1]}`
        : metricParts[0] || "Artificial Analysis evaluation metrics";

    processedList.push({
      id: finalId,
      name: displayName,
      shortName: raw.shortName || displayName,
      releaseSlug: slug,
      releaseName,
      suffix: raw.suffix || "",
      creator: creatorName,
      creatorColor: raw.modelCreatorColor || "#6b7280",
      creatorLogo: raw.modelCreatorLogo || null,
      description: `${creatorName}'s ${Boolean(raw.isReasoning) ? "frontier reasoning" : "frontier foundation"} model (${displayName}) evaluated on the Artificial Analysis benchmark index with ${metricsText}.`,
      license: isOpenWeights ? "Open" : "Proprietary",
      isReasoning: Boolean(raw.isReasoning),
      paramClass: raw.paramClass || null,
      priceClass: raw.priceClass || null,
      deprecated: Boolean(raw.deprecated),
      contextWindow: parseTokens(contextTokens),
      contextTokens,
      intelligenceIndex: intel,
      omniscienceNet: raw.omniscience != null ? raw.omniscience : null,
      briefcaseElo: elo,
      accuracy: pct(scores, "omniscience-accuracy"),
      nonHallucination: pct(scores, "omniscience-non-hallucination"),
      automationBench: pct(scores, "automationbench-aa"),
      terminalBenchScience: pct(scores, "terminal-bench-science"),
      frontierCode: pct(scores, "frontiercode-2-0"),
      hleDiamond: pct(scores, "hle-diamond"),
      gdpPdf: pct(scores, "gdp-pdf"),
      terminalBench4: pct(scores, "terminalbench-4-0"),
      critPt: pct(scores, "critpt-v2-hard"),
      scores: normalizeRawScores(scores),
      costPerTask: cost,
      timePerTaskMinutes: timeMin,
      timePerTaskSeconds: timeSec,
      timeToFirstAnswerToken: ttfa,
      latencyFirstChunk: ttfa,
      speedMedian: raw.outputSpeed != null ? raw.outputSpeed : null,
      inputPrice: inPrice,
      outputPrice: outPrice,
      cacheHitPrice: raw.cacheHitPrice ?? null,
      modelUrl: `https://artificialanalysis.ai/models/${slug}`,
      providersUrl: `https://artificialanalysis.ai/models/${slug}/providers`,
    });
  }

  processedList.sort((a, b) => {
    if (a.intelligenceIndex !== null && b.intelligenceIndex !== null) {
      return b.intelligenceIndex - a.intelligenceIndex;
    }
    if (a.intelligenceIndex !== null) return -1;
    if (b.intelligenceIndex !== null) return 1;
    return (b.briefcaseElo ?? -Infinity) - (a.briefcaseElo ?? -Infinity);
  });

  return { processedList, scoreKeyCount: allScoreKeys.size };
}

function renderLeaderboardFile(processedList) {
  return `// AI Frontier Benchmark Leaderboard
// Sourced from Artificial Analysis (artificialanalysis.ai) Intelligence, Pricing & Speed Index
// Automatically synced via 'npm run sync:leaderboard'

export interface LeaderboardModel {
  id: string;
  name: string;
  shortName?: string;
  releaseSlug: string;
  releaseName: string;
  suffix?: string;
  creator: string;
  creatorColor?: string;
  creatorLogo?: string | null;
  description?: string;
  license: "Proprietary" | "Open";
  isReasoning?: boolean;
  paramClass?: string | null;
  priceClass?: string | null;
  deprecated?: boolean;
  contextWindow: string;
  contextTokens?: number;
  intelligenceIndex: number | null;
  omniscienceNet?: number | null;
  briefcaseElo?: number | null;
  accuracy?: number | null;
  nonHallucination?: number | null;
  automationBench?: number | null;
  terminalBenchScience?: number | null;
  frontierCode?: number | null;
  hleDiamond?: number | null;
  gdpPdf?: number | null;
  terminalBench4?: number | null;
  critPt?: number | null;
  scores?: Record<string, number | null>;
  costPerTask: number | null;
  timePerTaskMinutes?: number | null;
  timePerTaskSeconds?: number | null;
  timeToFirstAnswerToken?: number | null;
  latencyFirstChunk: number | null;
  speedMedian: number | null;
  inputPrice: number | null;
  outputPrice: number | null;
  cacheHitPrice?: number | null;
  modelUrl: string;
  providersUrl?: string;
}

export const LEADERBOARD_MODELS: LeaderboardModel[] = ${JSON.stringify(processedList, null, 2)};
`;
}

async function main() {
  const startTime = Date.now();
  const syncedAt = new Date().toISOString();
  console.log("🚀 Syncing AiVerse AI Frontier Benchmark Leaderboard...");

  // 1. Fetch live language model leaderboard from Artificial Analysis
  console.log("[Artificial Analysis] Fetching live language model flight data...");
  const modelsHtml = await fetchUrl("https://artificialanalysis.ai/leaderboards/models");
  const rawModels = extractLanguageModels(extractFlightPayload(modelsHtml));
  console.log(`[Artificial Analysis] Ingested ${rawModels.length} models from flight data.`);
  if (!rawModels.length) throw new Error("No benchmark models found. Keeping existing leaderboard.");

  // 2. Fetch OpenRouter for exact-slug pricing enrichment
  let orData = [];
  try {
    console.log("[OpenRouter] Fetching live pricing indices...");
    const orJson = JSON.parse(await fetchUrl("https://openrouter.ai/api/v1/models"));
    orData = orJson.data || [];
    console.log(`[OpenRouter] Loaded ${orData.length} models for pricing enrichment.`);
  } catch (err) {
    console.warn("[OpenRouter] Warning during fetch:", err.message);
  }

  // 3. Build and write src/data/leaderboardData.ts
  const { processedList, scoreKeyCount } = buildModels(rawModels, orData);
  fs.writeFileSync(targetFile, renderLeaderboardFile(processedList), "utf-8");
  console.log(
    `✨ Synced ${processedList.length} models (${scoreKeyCount} benchmark score keys) into src/data/leaderboardData.ts!`,
  );

  // 4. Sync Language, Image, Video & Speech highlight charts into src/data/leaderboardHighlights.ts
  console.log("[Artificial Analysis] Syncing Language, Image, Video & Speech highlight charts...");
  const { stats, warnings } = await syncHighlights({
    fetchUrl,
    targetFile: highlightsFile,
    syncedAt,
  });
  for (const w of warnings) console.warn(`[Highlights] ${w}`);
  console.log(
    `✨ Synced highlights into src/data/leaderboardHighlights.ts (${stats.updated.length} updated, ${stats.reused.length} reused).`,
  );

  const durationMs = Date.now() - startTime;
  const status = warnings.length ? "warning" : "success";
  try {
    await logActionExecution({
      workflow: "Leaderboard Sync",
      action: "LEADERBOARD_SYNC",
      status,
      summary: `Leaderboard Sync completed: ${processedList.length} models, ${scoreKeyCount} score keys, ${stats.updated.length}/${stats.updated.length + stats.reused.length} highlight charts updated`,
      details: `Ingested Artificial Analysis language models, highlights (Language, Image, Video, Speech), and OpenRouter exact-slug pricing in ${durationMs}ms.${warnings.length ? ` Warnings: ${warnings.join(" | ")}` : ""}`,
      metadata: {
        totalModels: processedList.length,
        scoreKeyCount,
        highlightsUpdated: stats.updated.length,
        highlightsReused: stats.reused.length,
        warnings,
        durationMs,
        targetFiles: ["src/data/leaderboardData.ts", "src/data/leaderboardHighlights.ts"],
      },
    });
  } catch {
    // logging is best-effort
  }
}

main().catch((err) => {
  console.error("Leaderboard sync failed:", err);
  process.exit(1);
});

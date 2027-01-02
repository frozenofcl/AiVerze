/**
 * Pure parsers for Artificial Analysis Next.js flight payloads (`self.__next_f`).
 * No network or filesystem side effects so every parser can be unit tested directly.
 */

export function sanitizeId(str) {
  return String(str).toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
}

export function extractFlightPayload(html) {
  const chunks = [];
  const re = /self\.__next_f\.push\(\[1,"((?:[^"\\]|\\.)*)"\]\)/g;
  let match;
  while ((match = re.exec(html)) !== null) {
    try {
      chunks.push(JSON.parse(`"${match[1]}"`));
    } catch {
      // skip malformed chunk
    }
  }
  return chunks.join("");
}

export function readBalancedJson(text, start, openCh, closeCh) {
  if (text[start] !== openCh) return null;
  let depth = 0;
  let inString = false;
  let escaped = false;
  for (let i = start; i < text.length; i++) {
    const ch = text[i];
    if (inString) {
      if (escaped) escaped = false;
      else if (ch === "\\") escaped = true;
      else if (ch === '"') inString = false;
    } else if (ch === '"') {
      inString = true;
    } else if (ch === openCh) {
      depth++;
    } else if (ch === closeCh) {
      depth--;
      if (depth === 0) return text.slice(start, i + 1);
    }
  }
  return null;
}

export function findJsonArraysAfter(text, marker, startFrom = 0) {
  const results = [];
  let idx = startFrom;
  while ((idx = text.indexOf(marker, idx)) !== -1) {
    const arrStart = idx + marker.length - 1;
    const raw = readBalancedJson(text, arrStart, "[", "]");
    if (raw) {
      try {
        const data = JSON.parse(raw);
        if (Array.isArray(data)) results.push({ idx, data });
      } catch {
        // skip unparseable array
      }
    }
    idx += marker.length;
  }
  return results;
}

function roundTo(value, decimals) {
  const factor = 10 ** decimals;
  return Math.round(value * factor) / factor;
}

export function labFromLogo(logo, fallback = "AI Lab") {
  if (typeof logo === "string") {
    const match = logo.match(/\/logos\/([^/.?]+)/i);
    if (match) {
      const slug = match[1].toLowerCase();
      if (slug === "spacex") return "xAI";
      if (slug === "microsoft-ai") return "Microsoft";
      if (slug === "klingai") return "Kling";
      if (slug === "fishaudio") return "Fish Audio";
      return slug;
    }
  }
  return fallback;
}

function labKey(lab) {
  const normalized = String(lab || "").toLowerCase().trim();
  if (normalized.includes("microsoft")) return "microsoft";
  if (normalized.includes("kling")) return "kling";
  if (normalized.includes("spacex") || normalized === "xai") return "xai";
  if (normalized.includes("fish")) return "fish-audio";
  return normalized.replace(/[^a-z0-9]+/g, "");
}

function normalizeBar(item, { value = item.value, scale = 1, decimals = 2 } = {}) {
  const num = Number(value) * scale;
  if (!Number.isFinite(num)) return null;
  const bar = {
    name: String(item.label ?? item.name ?? "").trim(),
    lab: String(item.lab ?? labFromLogo(item.logo, "AI Lab")),
    color: typeof item.color === "string" && item.color ? item.color : "#6b7280",
    value: roundTo(num, decimals),
  };
  if (!bar.name) return null;
  if (item.pattern && item.pattern !== "$undefined") bar.noApi = true;
  if (typeof item.url === "string" && item.url.startsWith("/")) bar.path = item.url;
  return bar;
}

export function selectTopPerLab(rows, { valueKey = "elo", lower = false, limit = 10, filter } = {}) {
  const candidates = rows.filter((row) => {
    const val = row?.[valueKey];
    if (typeof val !== "number" || !Number.isFinite(val)) return false;
    return filter ? filter(row) : true;
  });
  candidates.sort((a, b) => (lower ? a[valueKey] - b[valueKey] : b[valueKey] - a[valueKey]));
  const seenLabs = new Set();
  const seenNames = new Set();
  const picked = [];
  for (const row of candidates) {
    const key = labKey(row.lab);
    if (seenLabs.has(key) || seenNames.has(row.name)) continue;
    seenLabs.add(key);
    seenNames.add(row.name);
    picked.push(row);
    if (picked.length >= limit) break;
  }
  return picked;
}

function toArenaBars(rows, { limit = 10, valueKey = "elo", lower = false, decimals = 2, filter } = {}) {
  return selectTopPerLab(rows, { valueKey, lower, limit, filter }).map((row) => {
    const bar = {
      name: row.name,
      lab: row.lab,
      color: row.color || "#6b7280",
      value: roundTo(row[valueKey], decimals),
    };
    if (row.path) bar.path = row.path;
    return bar;
  });
}

export function extractLanguageModels(flight) {
  const rawModels = [];
  const idRegex = /\{"id":"([a-f0-9-]{36})","release":\{"slug":"([^"]+)","name":"([^"]+)"\}/g;
  let match;
  while ((match = idRegex.exec(flight)) !== null) {
    const raw = readBalancedJson(flight, match.index, "{", "}");
    if (!raw) continue;
    try {
      rawModels.push(JSON.parse(raw));
    } catch {
      // ignore parse fragment
    }
  }
  return rawModels;
}

const LANGUAGE_CHART_DEFS = [
  { title: "Intelligence", subtitle: "Artificial Analysis Intelligence Index" },
  { title: "Time per Task", subtitle: "Inference time per index task (minutes)", lower: true, format: "minutes" },
  { title: "Cost per Task", subtitle: "Weighted average cost per index task (USD)", lower: true, format: "usd" },
];

export function extractLanguageHighlights(flight) {
  const arrays = findJsonArraysAfter(flight, '"data":[')
    .map((entry) => entry.data)
    .filter(
      (arr) =>
        arr.length >= 5 &&
        arr.every(
          (d) =>
            d &&
            typeof d === "object" &&
            typeof d.label === "string" &&
            typeof d.value === "number" &&
            Number.isFinite(d.value) &&
            typeof d.url === "string" &&
            d.url.startsWith("/models/"),
        ),
    );

  if (arrays.length < 6) {
    throw new Error(`Expected 6 language highlight series on AA homepage, found ${arrays.length}`);
  }

  const buildSet = (slice) => {
    const [intelRaw, timeRaw, costRaw] = slice;
    const isCost = (arr) => arr.some((d) => typeof d.displayValue === "string" && d.displayValue.includes("$"));
    if (!isCost(costRaw) || isCost(intelRaw) || isCost(timeRaw)) {
      throw new Error("AA homepage language highlight chart order changed unexpectedly");
    }
    return [intelRaw, timeRaw, costRaw].map((items, idx) => {
      const def = LANGUAGE_CHART_DEFS[idx];
      const bars = items
        .map((item) => normalizeBar(item, { decimals: idx === 0 ? 2 : 3 }))
        .filter(Boolean);
      bars.sort((a, b) => (def.lower ? a.value - b.value : b.value - a.value));
      return { ...def, bars };
    });
  };

  return {
    highest: buildSet(arrays.slice(0, 3)),
    default: buildSet(arrays.slice(3, 6)),
  };
}

export function extractImageLeaderboard(flight) {
  const marker = '"source":{"data":{';
  const idx = flight.indexOf(marker);
  if (idx === -1) throw new Error("Image leaderboard source.data block not found");
  const raw = readBalancedJson(flight, idx + '"source":'.length, "{", "}");
  if (!raw) throw new Error("Image leaderboard source.data JSON is incomplete");
  const parsed = JSON.parse(raw);
  const models = parsed?.data?.models;
  const scopeEntries = parsed?.data?.scopes?.[0]?.[1];
  if (!Array.isArray(models) || !Array.isArray(scopeEntries)) {
    throw new Error("Image leaderboard models/scopes schema changed");
  }
  const rows = [];
  for (const entry of scopeEntries) {
    if (!Array.isArray(entry) || typeof entry[0] !== "number" || typeof entry[1] !== "number") continue;
    const model = models[entry[0]];
    if (!model || !model.name || model.isCurrent === false) continue;
    const price =
      typeof model.pricePer1kImages === "number" && Number.isFinite(model.pricePer1kImages)
        ? model.pricePer1kImages
        : null;
    rows.push({
      id: model.id,
      name: model.name,
      lab: model.creator?.name || "AI Lab",
      color: model.creator?.color || "#6b7280",
      elo: entry[1],
      pricePer1kImages: price,
      path: typeof model.url === "string" && model.url.startsWith("/") ? model.url : undefined,
    });
  }
  return rows;
}

export function buildImageCharts({ textToImageRows, editingRows }, limit = 10) {
  const t2iBars = toArenaBars(textToImageRows, { limit, valueKey: "elo", decimals: 2 });
  // Match AA's cost overview: pick the strongest Elo model per lab that has API pricing, ordered cheapest first.
  const pricedTopPerLab = selectTopPerLab(textToImageRows, {
    limit,
    valueKey: "elo",
    filter: (row) => row.pricePer1kImages != null && row.pricePer1kImages >= 0,
  });
  const costBars = pricedTopPerLab
    .map((row) => ({
      name: row.name,
      lab: row.lab,
      color: row.color || "#6b7280",
      value: roundTo(row.pricePer1kImages, 2),
      ...(row.path ? { path: row.path } : {}),
    }))
    .sort((a, b) => a.value - b.value);
  const editBars = toArenaBars(editingRows, { limit, valueKey: "elo", decimals: 2 });

  return [
    { title: "Text to Image", subtitle: "Image Arena Elo", bars: t2iBars },
    { title: "Text to Image Cost", subtitle: "API price per 1,000 images (USD)", lower: true, format: "usd", bars: costBars },
    { title: "Image Editing", subtitle: "Image Arena Elo", bars: editBars },
  ];
}

export function extractArenaRows(flight) {
  // Arena pages emit the overall table first, followed by per-category sub-tables that repeat the same IDs.
  // Stop at the first repeated ID so only the overall scope is collected.
  const byId = new Map();
  const marker = '"values":{"id":"';
  let idx = 0;
  while ((idx = flight.indexOf(marker, idx)) !== -1) {
    const objStart = idx + '"values":'.length;
    const raw = readBalancedJson(flight, objStart, "{", "}");
    idx += marker.length;
    if (!raw) continue;
    let obj;
    try {
      obj = JSON.parse(raw);
    } catch {
      continue;
    }
    if (!obj || typeof obj.name !== "string" || typeof obj.elo !== "number" || !Number.isFinite(obj.elo)) continue;
    if (!obj.creator?.name) continue;
    if (byId.has(obj.id)) break;
    byId.set(obj.id, {
      id: obj.id,
      name: obj.name,
      lab: obj.creator.name,
      color: obj.creator.color || "#6b7280",
      elo: obj.elo,
      path: typeof obj.url === "string" && obj.url.startsWith("/") ? obj.url : undefined,
    });
  }
  return [...byId.values()].sort((a, b) => b.elo - a.elo);
}

export function buildArenaChart(rows, meta, limit = 10) {
  return { ...meta, bars: toArenaBars(rows, { limit, valueKey: "elo", decimals: 2 }) };
}

export function extractSpeechChart(flight, subtitleNeedle, meta, { scale = 1, decimals = 2, limit = 10 } = {}) {
  const anchor = flight.indexOf(subtitleNeedle);
  if (anchor === -1) throw new Error(`Speech chart section "${subtitleNeedle}" not found`);
  const candidates = findJsonArraysAfter(flight, '"data":[', anchor)
    .map((entry) => entry.data)
    .filter(
      (arr) =>
        arr.length >= 5 &&
        arr.every(
          (d) =>
            d &&
            typeof d === "object" &&
            typeof d.label === "string" &&
            typeof d.value === "number" &&
            Number.isFinite(d.value),
        ),
    );
  if (!candidates.length) throw new Error(`Speech chart data after "${subtitleNeedle}" not found`);

  const seen = new Set();
  const bars = [];
  for (const item of candidates[0]) {
    const bar = normalizeBar(item, { scale, decimals });
    if (!bar || seen.has(bar.name)) continue;
    seen.add(bar.name);
    bars.push(bar);
  }
  bars.sort((a, b) => (meta.lower ? a.value - b.value : b.value - a.value));
  return { ...meta, bars: bars.slice(0, limit) };
}

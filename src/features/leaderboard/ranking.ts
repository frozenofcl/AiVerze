import type { LeaderboardModel } from "../../data/leaderboardData";

export const metricNames = {
  intelligenceIndex: "Intelligence",
  frontierCode: "Coding",
  costPerTask: "Cost per task",
  speedMedian: "Output speed",
  timeToFirstAnswerToken: "Latency",
  contextTokens: "Context",
  timePerTaskMinutes: "Task time",
  inputPrice: "Input price",
  outputPrice: "Output price",
  briefcaseElo: "Briefcase Elo",
  accuracy: "Accuracy",
  nonHallucination: "Non-hallucination",
  name: "Model",
};

export type SortField = keyof typeof metricNames;
export type SortOrder = "asc" | "desc";

export function preferredOrder(field: SortField): SortOrder {
  return ["name", "costPerTask", "timePerTaskMinutes", "timeToFirstAnswerToken", "inputPrice", "outputPrice"].includes(field)
    ? "asc" : "desc";
}

export function metric(model: LeaderboardModel, field: SortField) {
  if (field === "timeToFirstAnswerToken") return model.timeToFirstAnswerToken ?? model.latencyFirstChunk;
  if (field === "name") return model.releaseName || model.name;
  return model[field];
}

export function rankReleases(models: LeaderboardModel[], field: SortField, order: SortOrder) {
  const grouped = new Map<string, LeaderboardModel[]>();
  for (const model of models) {
    const key = model.releaseSlug || model.id;
    const variants = grouped.get(key) ?? [];
    variants.push(model);
    grouped.set(key, variants);
  }

  const compare = (a: LeaderboardModel, b: LeaderboardModel) => {
    const x = metric(a, field);
    const y = metric(b, field);
    if (x == null || y == null) {
      if (x != null) return -1;
      if (y != null) return 1;
    } else {
      const diff = typeof x === "number" && typeof y === "number"
        ? x - y : String(x).localeCompare(String(y), "en", { numeric: true });
      if (diff) return order === "asc" ? diff : -diff;
    }
    return (b.intelligenceIndex ?? -1) - (a.intelligenceIndex ?? -1) || a.name.localeCompare(b.name);
  };

  const groups = Array.from(grouped, ([releaseSlug, variants]) => {
    variants.sort(compare);
    const bestVariant = variants[0];
    return { ...bestVariant, releaseSlug, releaseName: bestVariant.releaseName || bestVariant.name, variants, bestVariant };
  }).sort(compare);

  let rank = 0;
  return groups.map((group, i) => {
    const value = metric(group, field);
    if (!i || value !== metric(groups[i - 1], field)) rank = i + 1;
    return { ...group, rank: value == null || field === "name" ? null : rank };
  });
}

import { describe, expect, it } from "vitest";
import { LEADERBOARD_MODELS } from "../src/data/leaderboardData";
import { preferredOrder, rankReleases } from "../src/features/leaderboard/ranking";

const sample = LEADERBOARD_MODELS[0];
const models = [
  { ...sample, releaseSlug: "a", name: "A", intelligenceIndex: 50, costPerTask: 2 },
  { ...sample, releaseSlug: "a", name: "A lite", intelligenceIndex: 40, costPerTask: 0 },
  { ...sample, releaseSlug: "b", name: "B", intelligenceIndex: 50, costPerTask: 1 },
  { ...sample, releaseSlug: "c", name: "C", intelligenceIndex: null, costPerTask: null },
  { ...sample, releaseSlug: "d", name: "D", intelligenceIndex: 30, costPerTask: 4 },
];

describe("release rankings", () => {
  it("groups variants, shares ranks for ties and leaves absent scores unranked", () => {
    const ranked = rankReleases(models, "intelligenceIndex", "desc");
    expect(ranked.map(r => r.rank)).toEqual([1, 1, 3, null]);
    expect(ranked[0].variants.map(m => m.name)).toEqual(["A", "A lite"]);
  });

  it("selects the cheapest matching variant and respects free and missing values", () => {
    const ranked = rankReleases(models, "costPerTask", preferredOrder("costPerTask"));
    expect(ranked.map(r => r.name)).toEqual(["A lite", "B", "D", "C"]);
    const filtered = rankReleases(models.slice(2), "costPerTask", "asc");
    expect(filtered.map(r => r.rank)).toEqual([1, 2, null]);
  });

  it("uses the displayed fallback when sorting latency", () => {
    const slow = { ...models[0], timeToFirstAnswerToken: 2 };
    const fast = { ...models[2], timeToFirstAnswerToken: null, latencyFirstChunk: 1 };
    expect(rankReleases([slow, fast], "timeToFirstAnswerToken", "asc")[0].name).toBe("B");
  });
});

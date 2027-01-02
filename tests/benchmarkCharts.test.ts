import { describe, expect, it } from "vitest";
import { buildCharts, categories, HIGHLIGHT_UPDATED_AT } from "../src/features/leaderboard/highlights";

describe("benchmark highlights", () => {
  it("records a valid ISO sync timestamp", () => {
    expect(Number.isNaN(Date.parse(HIGHLIGHT_UPDATED_AT))).toBe(false);
  });

  it.each(categories)("orders each %s metric in its preferred direction", (category) => {
    const charts = buildCharts(category, true);
    expect(charts).toHaveLength(3);
    for (const chart of charts) {
      const values = chart.bars.map((b) => b.value);
      expect(values.length).toBeGreaterThanOrEqual(5);
      expect(values.every((v) => Number.isFinite(v))).toBe(true);
      expect(values).toEqual([...values].sort((a, b) => (chart.lower ? a - b : b - a)));
      expect(new Set(chart.bars.map((b) => b.name)).size).toBe(values.length);
    }
  });

  it("exposes valid Highest and API Default language highlight series", () => {
    const highest = buildCharts("Language Models", true);
    const defaults = buildCharts("Language Models", false);
    expect(highest).toHaveLength(3);
    expect(defaults).toHaveLength(3);
    for (const chart of [...highest, ...defaults]) {
      expect(chart.bars.length).toBeGreaterThanOrEqual(5);
      const values = chart.bars.map((b) => b.value);
      expect(values.every((v) => Number.isFinite(v) && v >= 0)).toBe(true);
      expect(values).toEqual([...values].sort((a, b) => (chart.lower ? a - b : b - a)));
    }
    // Highest intelligence leader should score at least as high as API Default leader.
    expect(highest[0].bars[0].value).toBeGreaterThanOrEqual(defaults[0].bars[0].value);
  });
});

import { describe, expect, it } from "vitest";
import {
  buildImageCharts,
  extractArenaRows,
  extractFlightPayload,
  extractImageLeaderboard,
  extractLanguageModels,
  extractSpeechChart,
  readBalancedJson,
  selectTopPerLab,
} from "../scripts/leaderboard/aaFlight.js";

describe("Artificial Analysis flight payload parsers", () => {
  it("decodes escaped __next_f chunks and reads balanced JSON ignoring braces inside strings", () => {
    const payload = JSON.stringify({
      id: "11111111-1111-1111-1111-111111111111",
      release: { slug: "test-model", name: "Test {Model}" },
      name: 'Test "Quoted" {Braces}',
      intelligenceIndex: 52.34,
      scores: { "terminalbench-4-0": 0, "frontiercode-2-0": 0.42 },
    });
    const html = `<script>self.__next_f.push([1,${JSON.stringify(payload)}])</script>`;
    const flight = extractFlightPayload(html);
    const models = extractLanguageModels(flight);
    expect(models).toHaveLength(1);
    expect(models[0].name).toBe('Test "Quoted" {Braces}');
    expect(models[0].scores["terminalbench-4-0"]).toBe(0);
    expect(readBalancedJson('{"a":"}not-end","b":1} trailing', 0, "{", "}")).toBe('{"a":"}not-end","b":1}');
  });

  it("extracts image leaderboard rows and preserves top model per lab", () => {
    const flight = JSON.stringify({
      source: {
        data: {
          models: [
            { id: "m1", name: "Alpha Pro", creator: { name: "OpenAI", color: "#111" }, pricePer1kImages: 100, isCurrent: true },
            { id: "m2", name: "Alpha Mini", creator: { name: "OpenAI", color: "#111" }, pricePer1kImages: 10, isCurrent: true },
            { id: "m3", name: "Beta 1", creator: { name: "Google", color: "#34a853" }, pricePer1kImages: null, isCurrent: true },
            { id: "m4", name: "Old Model", creator: { name: "Meta", color: "#0081fb" }, pricePer1kImages: 5, isCurrent: false },
          ],
          scopes: [[null, [[0, 1250.4], [1, 1180.2], [2, 1210.8], [3, 1300]]]],
        },
      },
    });
    const rows = extractImageLeaderboard(flight);
    expect(rows.map((r) => r.id)).toEqual(["m1", "m2", "m3"]);
    const charts = buildImageCharts({ textToImageRows: rows, editingRows: rows }, 10);
    expect(charts[0].bars.map((b) => b.name)).toEqual(["Alpha Pro", "Beta 1"]);
    expect(charts[1].bars.map((b) => b.name)).toEqual(["Alpha Pro"]);
    expect(charts[1].bars[0].value).toBe(100);
  });

  it("stops at the first repeated arena id to keep only the overall scope and picks top per lab", () => {
    const flight = JSON.stringify({
      a: { values: { id: "v1", name: "Model A", elo: 1215.7, creator: { name: "Lab A", color: "#111" } } },
      b: { values: { id: "v2", name: "Model B", elo: 1190, creator: { name: "Lab A", color: "#111" } } },
      c: { values: { id: "v3", name: "Model C", elo: 1205, creator: { name: "Lab B", color: "#222" } } },
      // Sub-table starts once v1 repeats; rows after this must be ignored.
      d: { values: { id: "v1", name: "Model A", elo: 1350, creator: { name: "Lab A", color: "#111" } } },
      e: { values: { id: "v4", name: "Subtable Only", elo: 1400, creator: { name: "Lab C", color: "#333" } } },
    });
    const rows = extractArenaRows(flight);
    expect(rows.map((r) => r.id)).toEqual(["v1", "v3", "v2"]);
    expect(rows[0].elo).toBe(1215.7);
    expect(selectTopPerLab(rows, { valueKey: "elo", limit: 10 }).map((r) => r.id)).toEqual(["v1", "v3"]);
  });

  it("scales STT WER values into percentages sorted ascending", () => {
    const items = [0.021, 0.015, 0.03, 0.019, 0.016].map((value, i) => ({
      label: `ASR ${i}`,
      color: "#111",
      logo: "/img/logos/openai.svg",
      value,
    }));
    const flight = `header % of words transcribed incorrectly ${JSON.stringify({ data: items })}`;
    const chart = extractSpeechChart(
      flight,
      "% of words transcribed incorrectly",
      { title: "Speech to Text", subtitle: "AA-WER", format: "wer", lower: true },
      { scale: 100, decimals: 2 },
    );
    expect(chart.bars.map((b) => b.value)).toEqual([1.5, 1.6, 1.9, 2.1, 3]);
  });
});

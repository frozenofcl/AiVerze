import { expect, it } from "vitest";
import { entries } from "../src/data";
import { sortByPopularity } from "../src/features/catalog/sortByPopularity";

it("orders featured entries by review count, then score, before pagination", () => {
  const make = (name: string, popular = true) => ({ ...entries[0], name, popular });
  const input = [make("A", false), make("B"), make("C"), make("D")];
  const ranked = sortByPopularity(input, {
    A: { count: 50, average: 5 },
    B: { count: 3, average: 4 },
    C: { count: 3, average: 5 },
    D: { count: 6, average: 3 },
  });
  expect(ranked.map(e => e.name)).toEqual(["D", "C", "B", "A"]);
  expect(input[0].name).toBe("A");
});

it("orders unrated ties by newest year and then name", () => {
  const make = (name: string, year: number) => ({ ...entries[0], name, year });
  const ranked = sortByPopularity([make("A", 2024), make("C", 2025), make("B", 2025)], {});
  expect(ranked.map(e => e.name)).toEqual(["B", "C", "A"]);
});

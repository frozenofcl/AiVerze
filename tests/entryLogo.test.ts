import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { readFileSync } from "node:fs";
import { expect, it } from "vitest";
import { EntryLogo } from "../src/components/EcosystemLogo";
import type { Entry } from "../src/types";

const render = (entry: Pick<Entry, "name" | "org" | "url">) =>
  renderToStaticMarkup(createElement(EntryLogo, { entry }));

it("renders artwork or a nonempty fallback for every catalog entry", () => {
  const entries: Entry[] = JSON.parse(readFileSync("public/data.json", "utf8")).entries;
  expect(entries.length).toBeGreaterThan(0);
  for (const entry of entries) {
    const html = render(entry);
    expect(html, entry.name).toMatch(/<svg|<img|>[^<>]+<\/span>/);
  }
});

it("uses built-in artwork and repository logos before initials", () => {
  expect(render({name: "GPT", org: "OpenAI"})).toContain("<svg");
  expect(render({name: "Aider", org: "Paul Gauthier", url: "https://github.com/Aider-AI/aider"}))
    .toContain("github.com/Aider-AI.png");
  expect(render({name: "BigCodeBench", org: "BigCode Project"})).toContain("bigcode-bench.github.io");
});

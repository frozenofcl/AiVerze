import {
  HIGHLIGHT_UPDATED_AT,
  LANGUAGE_HIGHLIGHTS,
  MEDIA_HIGHLIGHTS,
  type HighlightBar,
  type HighlightCategory,
  type HighlightChart,
} from "../../data/leaderboardHighlights";

export const categories = ["Language Models", "Image", "Video", "Speech"] as const;
export type Category = HighlightCategory;
export type Bar = HighlightBar;
export type Chart = HighlightChart;
export { HIGHLIGHT_UPDATED_AT };

export function buildCharts(category: Category, highest: boolean): Chart[] {
  if (category === "Language Models") {
    return highest ? LANGUAGE_HIGHLIGHTS.highest : LANGUAGE_HIGHLIGHTS.default;
  }
  return MEDIA_HIGHLIGHTS[category];
}

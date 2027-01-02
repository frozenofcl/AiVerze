import type { Entry, EntryRatingSummary } from "../../types";

export function sortByPopularity(
  entries: readonly Entry[],
  ratings: Record<string, EntryRatingSummary>,
): Entry[] {
  return [...entries].sort((a, b) => {
    const left = ratings[a.name];
    const right = ratings[b.name];
    return (
      Number(b.popular) - Number(a.popular) ||
      (right?.count ?? 0) - (left?.count ?? 0) ||
      (right?.average ?? 0) - (left?.average ?? 0) ||
      b.year - a.year ||
      a.name.localeCompare(b.name, "en")
    );
  });
}

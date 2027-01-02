import type { LeaderboardModel } from "../../data/leaderboardData";

export type Measured = LeaderboardModel & { costPerTask: number; intelligenceIndex: number };

export function valueSeries(models: LeaderboardModel[], budget: number) {
  const points = models.filter((m): m is Measured =>
    m.costPerTask != null && m.intelligenceIndex != null &&
    Number.isFinite(m.costPerTask) && m.costPerTask >= 0 && m.costPerTask <= budget &&
    Number.isFinite(m.intelligenceIndex) && m.intelligenceIndex >= 0
  ).sort((a, b) => a.costPerTask - b.costPerTask || b.intelligenceIndex - a.intelligenceIndex || a.name.localeCompare(b.name));

  // At each price, keep improvements over every cheaper model, including exact ties.
  const frontier: Measured[] = [];
  for (const point of points) {
    const last = frontier.at(-1);
    if (!last || point.intelligenceIndex > last.intelligenceIndex ||
      (point.intelligenceIndex === last.intelligenceIndex && point.costPerTask === last.costPerTask)) {
      frontier.push(point);
    }
  }
  const maxCost = points.at(-1)?.costPerTask ?? 0;
  const maxScore = Math.max(10, Math.ceil((frontier.at(-1)?.intelligenceIndex ?? 0) / 10) * 10);
  // Offset the logarithm to retain zero and spread out sub-dollar prices.
  const ceiling = Math.max(0.1, maxCost) * 1.05;
  const x = (cost: number) => 100 * Math.log1p(cost * 10) / Math.log1p(ceiling * 10);
  const y = (score: number) => 100 - 100 * score / maxScore;
  const ticks = [0, 0.05, 0.1, 0.2, 0.5, 1, 2, 5, 10, 20, 50, 100, 200, 500, 1000]
    .filter(t => t <= ceiling)
    .reduce<number[]>((acc, t) => {
      if (!acc.length || x(t) - x(acc[acc.length - 1]) >= 11) acc.push(t);
      return acc;
    }, []);
  return { points, frontier, ticks, x, y, maxScore };
}

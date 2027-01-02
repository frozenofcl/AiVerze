import { useMemo, useState } from "react";
import { LabLogo } from "../../shared/ui/LabLogo";
import type { LeaderboardModel } from "../../data/leaderboardData";
import { formatTaskCost } from "./cost";
import { formatScore } from "./format";
import { valueSeries, type Measured } from "./valueSeries";

const BUDGETS = [
  { label: "All", value: Infinity },
  { label: "≤ $1", value: 1 },
  { label: "≤ $5", value: 5 },
  { label: "≤ $10", value: 10 },
  { label: "≤ $25", value: 25 },
] as const;

const LEGEND = [
  { label: "OpenAI", color: "#111827", darkClass: "dark:bg-white" },
  { label: "Anthropic", color: "#cc785c", darkClass: "" },
  { label: "Google", color: "#34a853", darkClass: "" },
  { label: "DeepSeek", color: "#0066ff", darkClass: "" },
  { label: "Meta", color: "#0081fb", darkClass: "" },
  { label: "Mistral", color: "#fa520f", darkClass: "" },
  { label: "xAI", color: "#736cd3", darkClass: "" },
] as const;

function creatorColor(creator: string, fallback?: string): string {
  if (fallback) return fallback;
  const c = creator.toLowerCase();
  if (c.includes("anthropic")) return "#cc785c";
  if (c.includes("google") || c.includes("deepmind")) return "#34a853";
  if (c.includes("openai")) return "#111827";
  if (c.includes("meta") || c.includes("facebook")) return "#0081fb";
  if (c.includes("deepseek")) return "#0066ff";
  if (c.includes("mistral")) return "#fa520f";
  if (c.includes("xai") || c.includes("spacex") || c.includes("grok")) return "#736cd3";
  if (c.includes("microsoft")) return "#00a4ef";
  if (c.includes("alibaba") || c.includes("qwen")) return "#8b5cf6";
  if (c.includes("amazon") || c.includes("nova")) return "#ff9900";
  if (c.includes("cohere")) return "#39594c";
  return "#6b7280";
}

function formatTick(value: number): string {
  if (value === 0) return "$0";
  if (value < 1) return `$${value.toFixed(2).replace(/0$/, "")}`;
  return `$${value}`;
}

export function ValueMatrix({
  models,
  onDetails,
}: {
  models: LeaderboardModel[];
  onDetails: (model: LeaderboardModel) => void;
}) {
  const [budget, setBudget] = useState<number>(Infinity);
  const [active, setActive] = useState<Measured | null>(null);

  const { points, frontier, ticks, x, y, maxScore } = useMemo(
    () => valueSeries(models, budget),
    [models, budget],
  );

  const frontierIds = useMemo(() => new Set(frontier.map((m) => m.id)), [frontier]);

  const frontierPath = useMemo(() => {
    if (frontier.length === 0) return "";
    let d = `M ${x(frontier[0].costPerTask)} ${y(frontier[0].intelligenceIndex)}`;
    for (let i = 1; i < frontier.length; i++) {
      const prev = frontier[i - 1];
      const curr = frontier[i];
      if (curr.costPerTask === prev.costPerTask && curr.intelligenceIndex === prev.intelligenceIndex) {
        continue;
      }
      d += ` L ${x(curr.costPerTask)} ${y(prev.intelligenceIndex)} L ${x(curr.costPerTask)} ${y(curr.intelligenceIndex)}`;
    }
    return d;
  }, [frontier, x, y]);

  const yTicks = useMemo(() => {
    const steps = 4;
    return Array.from({ length: steps + 1 }, (_, i) => Math.round((maxScore / steps) * (steps - i)));
  }, [maxScore]);

  const activePoint = active && points.some((p) => p.id === active.id) ? active : null;

  return (
    <section
      aria-label="Value matrix"
      className="rounded-xl border border-neutral-200 dark:border-white/10 bg-white dark:bg-[#121212] p-5 animate-[fadeIn_0.15s_ease-out]"
    >
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 mb-4">
        <div>
          <h3 className="text-sm font-semibold text-neutral-950 dark:text-white">
            Value frontier (intelligence vs. cost per task)
          </h3>
          <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-0.5">
            Top-left means higher intelligence for less cost. Dashed line traces the best score at each price.
          </p>
        </div>

        <div
          role="group"
          aria-label="Maximum cost per task"
          className="inline-flex flex-wrap items-center gap-1 rounded-lg border border-neutral-200 dark:border-white/10 bg-neutral-50 dark:bg-[#191919] p-1 self-start sm:self-auto"
        >
          {BUDGETS.map((option) => (
            <button
              key={option.label}
              type="button"
              aria-pressed={budget === option.value}
              onClick={() => setBudget(option.value)}
              className="rounded-md px-2.5 py-1 text-[11px] font-medium cursor-pointer transition-colors text-neutral-600 dark:text-neutral-400 hover:text-neutral-950 dark:hover:text-white aria-pressed:bg-neutral-950 aria-pressed:text-white dark:aria-pressed:bg-white dark:aria-pressed:text-neutral-950"
            >
              {option.label}
            </button>
          ))}
        </div>
      </div>

      {!points.length ? (
        <div className="rounded-lg border border-dashed border-neutral-300 dark:border-white/15 bg-neutral-50/70 dark:bg-[#0a0a0a] px-4 py-12 text-center text-xs text-neutral-500 dark:text-neutral-400">
          No models with both intelligence and cost data fit within this budget.
        </div>
      ) : (
        <>
          <div className="flex flex-wrap items-center justify-between gap-2 mb-3 text-[11px] text-neutral-500 dark:text-neutral-400">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
              {LEGEND.map((item) => (
                <span key={item.label} className="inline-flex items-center gap-1.5">
                  <span
                    style={{ backgroundColor: item.color }}
                    className={`w-2 h-2 rounded-full ${item.darkClass}`}
                  />
                  {item.label}
                </span>
              ))}
            </div>
            <span className="font-mono tabular-nums">
              {points.length} models · {frontier.length} on frontier
            </span>
          </div>

          <div className="rounded-lg border border-neutral-200 dark:border-white/10 bg-neutral-50/70 dark:bg-[#0a0a0a] pt-4 pb-8 pl-9 pr-4">
            <div className="relative h-72 w-full">
              {/* Y-axis ticks & grid lines */}
              {yTicks.map((tick) => {
                const top = y(tick);
                return (
                  <div
                    key={tick}
                    style={{ top: `${top}%` }}
                    className="absolute inset-x-0 flex items-center pointer-events-none"
                  >
                    <span className="absolute right-full mr-2 -translate-y-1/2 text-[10px] font-mono tabular-nums text-neutral-500 dark:text-neutral-400">
                      {tick}
                    </span>
                    <div className="w-full border-t border-dashed border-neutral-200 dark:border-white/10" />
                  </div>
                );
              })}

              {/* X-axis ticks */}
              {ticks.map((tick) => {
                const left = x(tick);
                return (
                  <span
                    key={tick}
                    style={{ left: `${left}%` }}
                    className="absolute top-full mt-2 -translate-x-1/2 text-[10px] font-mono tabular-nums text-neutral-500 dark:text-neutral-400 whitespace-nowrap pointer-events-none"
                  >
                    {formatTick(tick)}
                  </span>
                );
              })}

              {/* Pareto frontier step curve */}
              {frontierPath && (
                <svg
                  viewBox="0 0 100 100"
                  preserveAspectRatio="none"
                  aria-hidden="true"
                  className="absolute inset-0 w-full h-full pointer-events-none text-neutral-500/70 dark:text-neutral-400/70 overflow-visible"
                >
                  <path
                    d={frontierPath}
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.5"
                    strokeDasharray="4 3"
                    vectorEffect="non-scaling-stroke"
                  />
                </svg>
              )}

              {/* Data points */}
              {points.map((point) => {
                const isFrontier = frontierIds.has(point.id);
                const isActive = activePoint?.id === point.id;
                const dotColor = creatorColor(point.creator, point.creatorColor);
                const isDarkOpenAI = point.creator.toLowerCase().includes("openai");

                return (
                  <button
                    key={point.id}
                    type="button"
                    onClick={() => onDetails(point)}
                    onMouseEnter={() => setActive(point)}
                    onMouseLeave={() => setActive((prev) => (prev?.id === point.id ? null : prev))}
                    onFocus={() => setActive(point)}
                    onBlur={() => setActive((prev) => (prev?.id === point.id ? null : prev))}
                    aria-label={`${point.name}: intelligence ${formatScore(point.intelligenceIndex)}, cost per task ${formatTaskCost(point.costPerTask)}${isFrontier ? " (frontier)" : ""}`}
                    style={{
                      left: `${x(point.costPerTask)}%`,
                      top: `${y(point.intelligenceIndex)}%`,
                      backgroundColor: dotColor,
                    }}
                    className={`absolute -translate-x-1/2 -translate-y-1/2 rounded-full border border-white dark:border-neutral-950 transition-transform cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-neutral-950 dark:focus-visible:ring-white ${
                      isDarkOpenAI ? "dark:!bg-white" : ""
                    } ${
                      isFrontier
                        ? "w-3 h-3 z-10 ring-2 ring-neutral-950/20 dark:ring-white/30"
                        : "w-2.5 h-2.5 opacity-75 hover:opacity-100"
                    } ${isActive ? "scale-150 z-20 !opacity-100" : "hover:scale-150 hover:z-20"}`}
                  />
                );
              })}
            </div>
          </div>

          <div
            role="status"
            className="mt-3 flex min-h-8 flex-wrap items-center justify-between gap-2 text-xs text-neutral-600 dark:text-neutral-400"
          >
            {activePoint ? (
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                <span className="inline-flex items-center gap-1.5 font-semibold text-neutral-950 dark:text-white">
                  <LabLogo creator={activePoint.creator} size={14} />
                  {activePoint.name}
                </span>
                <span className="font-mono tabular-nums">
                  Intelligence {formatScore(activePoint.intelligenceIndex)}
                </span>
                <span className="font-mono tabular-nums">
                  Cost {formatTaskCost(activePoint.costPerTask)}
                </span>
                {frontierIds.has(activePoint.id) && (
                  <span className="rounded-full bg-neutral-950 text-white dark:bg-white dark:text-neutral-950 px-2 py-0.5 text-[10px] font-semibold">
                    Frontier
                  </span>
                )}
              </div>
            ) : (
              <span>Hover or focus a point to inspect it. Click any point for model details.</span>
            )}
            <span className="text-[11px] text-neutral-500 dark:text-neutral-400">
              Cost per task (log scale)
            </span>
          </div>
        </>
      )}
    </section>
  );
}

import React, { useMemo, useState } from "react";
import {
  ArrowRight,
  BarChart3,
  Gauge,

} from "lucide-react";
import { LEADERBOARD_MODELS, type LeaderboardModel } from "../../data/leaderboardData";
import {
  computeLicenseMix,
  computeTaxonomyBreakdown,
  computeTopTasks,
  getTopFrontierModels,
} from "./dashboard";
import { useTheme } from "../../shared/lib/theme";
import type { Entry, TaskFilter, TypeFilter } from "../../types";
import { LabLogo } from "../../shared/ui/LabLogo";

interface DashboardAnalyticsBentoProps {
  entries: Entry[];
  onSelectEntry: (entry: Entry) => void;
  onFilterByType: (type: TypeFilter) => void;
  onFilterByTask: (task: TaskFilter) => void;
  onOpenLeaderboard: () => void;
}

type LeftViewMode = "types" | "licenses" | "tasks";
type RightViewMode = "ranked" | "scatter";

export const DashboardAnalyticsBento: React.FC<DashboardAnalyticsBentoProps> = ({
  entries,
  onSelectEntry,
  onFilterByType,
  onFilterByTask,
  onOpenLeaderboard,
}) => {
  const { resolvedTheme } = useTheme();
  const isAmoled = resolvedTheme === "amoled";

  // Left panel: Taxonomy / License / Tasks
  const [leftView, setLeftView] = useState<LeftViewMode>("types");
  const [hoveredKey, setHoveredKey] = useState<string | null>(null);

  // Right panel: Model rankings Pulse
  const [rightView, setRightView] = useState<RightViewMode>("ranked");
  const [weightsFilter, setWeightsFilter] = useState<"All" | "Open" | "Proprietary">("All");
  const [reasoningOnly, setReasoningOnly] = useState(false);
  const [hoveredModelId, setHoveredModelId] = useState<string | null>(null);

  const taxonomySlices = useMemo(() => computeTaxonomyBreakdown(entries), [entries]);
  const licenseSlices = useMemo(() => computeLicenseMix(entries), [entries]);
  const topTasks = useMemo(() => computeTopTasks(entries, 7), [entries]);
  const maxTaskCount = topTasks[0]?.count || 1;

  const activeDonutData = useMemo(() => {
    const source =
      leftView === "licenses"
        ? licenseSlices.map((s) => ({
            key: s.id,
            label: s.label,
            count: s.count,
            pct: s.pct,
            stroke: s.stroke,
            dotClass: s.dotClass,
            filterType: undefined as TypeFilter | undefined,
          }))
        : taxonomySlices.map((s) => ({
            key: s.type,
            label: s.label,
            count: s.count,
            pct: s.pct,
            stroke: s.stroke,
            dotClass: s.dotClass,
            filterType: s.type as TypeFilter,
          }));

    const radius = 56;
    const circumference = 2 * Math.PI * radius;
    const total = entries.length || 1;

    let offset = 0;
    const segments = source.map((item) => {
      const dashLength = (item.count / total) * circumference;
      const seg = {
        ...item,
        dashLength,
        dashOffset: -offset,
      };
      offset += dashLength;
      return seg;
    });

    return { radius, circumference, segments };
  }, [entries.length, leftView, licenseSlices, taxonomySlices]);

  const hoveredSlice = hoveredKey
    ? activeDonutData.segments.find((s) => s.key === hoveredKey)
    : null;

  const rankedModels = useMemo(
    () =>
      getTopFrontierModels(LEADERBOARD_MODELS, {
        weights: weightsFilter,
        reasoningOnly,
        limit: 3,
        distinctLabs: true,
      }),
    [weightsFilter, reasoningOnly],
  );

  const scatterModels = useMemo(
    () =>
      getTopFrontierModels(LEADERBOARD_MODELS, {
        weights: weightsFilter,
        reasoningOnly,
        limit: 24,
      }).filter(
        (m) =>
          typeof m.speedMedian === "number" &&
          m.speedMedian > 0 &&
          typeof m.intelligenceIndex === "number",
      ),
    [weightsFilter, reasoningOnly],
  );

  const scatterBounds = useMemo(() => {
    if (scatterModels.length === 0) {
      return { maxSpeed: 300, minIntel: 20, maxIntel: 70 };
    }
    const speeds = scatterModels.map((m) => m.speedMedian ?? 0);
    const intels = scatterModels.map((m) => m.intelligenceIndex ?? 0);
    return {
      maxSpeed: Math.max(250, Math.ceil(Math.max(...speeds) / 50) * 50),
      minIntel: Math.max(0, Math.floor(Math.min(...intels) / 5) * 5 - 5),
      maxIntel: Math.min(100, Math.ceil(Math.max(...intels) / 5) * 5 + 3),
    };
  }, [scatterModels]);

  const hoveredScatterModel = hoveredModelId
    ? scatterModels.find((m) => m.id === hoveredModelId) ?? null
    : null;

  const handleOpenLeaderboardModel = (m: LeaderboardModel) => {
    const target = m.releaseName.toLowerCase();
    const match = entries.find(
      (e) =>
        e.name.toLowerCase() === target ||
        e.name.toLowerCase().includes(target) ||
        target.includes(e.name.toLowerCase()),
    );
    if (match) {
      onSelectEntry(match);
    } else {
      onOpenLeaderboard();
    }
  };

  const chartColors = isAmoled
    ? ["#f5f5f5", "#939393", "#c4c4c4", "#555555", "#747474"]
    : ["#171717", "#808080", "#484848", "#bcbcbc", "#999999"];

  return (
    <section
      aria-label="Catalog and model rankings"
      className="grid grid-cols-1 lg:grid-cols-12 gap-5 w-full text-left"
    >
      {/* ── Left Panel (5 cols): Interactive Taxonomy / License / Task Intelligence ── */}
      <div
        className={`lg:col-span-5 p-5 sm:p-6 rounded-xl border flex flex-col justify-between gap-5 ${
          isAmoled
            ? "bg-[#121212] border-white/[0.08]"
            : "bg-white border-neutral-200/85 shadow-xs"
        }`}
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3.5 border-b border-neutral-200/70 dark:border-white/[0.06]">
          <div>

            <h3 className="text-base sm:text-lg font-semibold tracking-tight text-neutral-900 dark:text-white">
              Catalog
            </h3>
          </div>

          <div
            className={`inline-flex items-center p-1 rounded-lg border self-start sm:self-auto ${
              isAmoled
                ? "bg-[#191919] border-white/[0.08]"
                : "bg-neutral-100 border-neutral-200/80"
            }`}
          >
            {(
              [
                { id: "types", label: "Types" },
                { id: "licenses", label: "Licenses" },
                { id: "tasks", label: "Tasks" },
              ] as const
            ).map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setLeftView(item.id);
                  setHoveredKey(null);
                }}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-all cursor-pointer ${
                  leftView === item.id
                    ? isAmoled
                      ? "bg-white/10 text-white"
                      : "bg-white text-neutral-950 shadow-2xs"
                    : "text-neutral-500 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-white border border-transparent"
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>

        {leftView === "tasks" ? (
          <div className="space-y-3 flex-1">
            {topTasks.map((t) => {
              const widthPct = Math.max(6, Math.round((t.count / maxTaskCount) * 100));
              return (
                <button
                  key={t.task}
                  type="button"
                  onClick={() => onFilterByTask(t.task as TaskFilter)}
                  className="w-full text-left group cursor-pointer space-y-1.5"
                >
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-neutral-800 dark:text-neutral-200 group-hover:underline transition-colors">
                      {t.task}
                    </span>
                    <span className="text-xs tabular-nums text-neutral-500 dark:text-neutral-400">
                      {t.count} ({t.pct}%)
                    </span>
                  </div>
                  <div className="h-2 w-full rounded-full bg-neutral-100 dark:bg-white/[0.06] overflow-hidden">
                    <div
                      className="h-full rounded-full bg-neutral-700 dark:bg-neutral-300 group-hover:brightness-110 transition-all duration-300"
                      style={{ width: `${widthPct}%` }}
                    />
                  </div>
                </button>
              );
            })}
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center gap-4 flex-1">
            {/* Interactive SVG Donut */}
            <div className="relative w-36 h-36 sm:w-40 sm:h-40 shrink-0 flex items-center justify-center">
              <svg viewBox="0 0 150 150" className="w-full h-full -rotate-90" aria-hidden="true">
                <circle
                  cx="75"
                  cy="75"
                  r={activeDonutData.radius}
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="16"
                  className="text-neutral-100 dark:text-white/[0.06]"
                />
                {activeDonutData.segments.map((seg, index) => {
                  const isHovered = hoveredKey === seg.key;
                  const dimmed = hoveredKey !== null && !isHovered;
                  return (
                    <circle
                      key={seg.key}
                      cx="75"
                      cy="75"
                      r={activeDonutData.radius}
                      fill="none"
                      stroke={chartColors[index % chartColors.length]}
                      strokeWidth={isHovered ? 20 : 16}
                      strokeDasharray={`${seg.dashLength} ${activeDonutData.circumference}`}
                      strokeDashoffset={seg.dashOffset}
                      strokeLinecap="butt"
                      onMouseEnter={() => setHoveredKey(seg.key)}
                      onMouseLeave={() => setHoveredKey(null)}
                      onClick={() => seg.filterType && onFilterByType(seg.filterType)}
                      className="transition-all duration-200 cursor-pointer"
                      style={{ opacity: dimmed ? 0.35 : 1 }}
                    />
                  );
                })}
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center text-center pointer-events-none px-3">
                <span className="text-2xl font-bold tabular-nums text-neutral-900 dark:text-white">
                  {hoveredSlice ? hoveredSlice.count : entries.length}
                </span>
                <span className="text-[10px] font-semibold text-neutral-500 dark:text-neutral-400 truncate max-w-[92px]">
                  {hoveredSlice ? `${hoveredSlice.pct}% share` : "Total resources"}
                </span>
              </div>
            </div>

            {/* Interactive Legend */}
            <div className="w-full space-y-1">
              {activeDonutData.segments.map((seg, index) => {
                const isHovered = hoveredKey === seg.key;
                return (
                  <button
                    key={seg.key}
                    type="button"
                    onMouseEnter={() => setHoveredKey(seg.key)}
                    onMouseLeave={() => setHoveredKey(null)}
                    onClick={() => seg.filterType && onFilterByType(seg.filterType)}
                    className={`w-full flex items-center justify-between px-3 py-2 rounded-lg text-xs transition-colors ${
                      seg.filterType ? "cursor-pointer" : "cursor-default"
                    } ${
                      isHovered
                        ? isAmoled
                          ? "bg-white/[0.08]"
                          : "bg-neutral-100"
                        : isAmoled
                        ? "hover:bg-white/[0.04]"
                        : "hover:bg-neutral-50"
                    }`}
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="size-2.5 shrink-0 rounded-full" style={{ backgroundColor: chartColors[index % chartColors.length] }} />
                      <span className="font-medium text-neutral-800 dark:text-neutral-200 truncate">
                        {seg.label}
                      </span>
                    </div>
                    <span className="text-xs tabular-nums text-neutral-500 dark:text-neutral-400 shrink-0 ml-2">
                      {seg.count} ({seg.pct}%)
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        <div className="pt-3 border-t border-neutral-200/70 dark:border-white/[0.06] flex flex-wrap items-center justify-between gap-2 text-xs text-neutral-500 dark:text-neutral-400">

          <button
            type="button"
            onClick={() => onFilterByType("All")}
            className="font-semibold text-neutral-900 dark:text-neutral-200 hover:underline inline-flex items-center gap-1 cursor-pointer shrink-0"
          >
            <span>Browse catalog</span>
            <ArrowRight size={11} />
          </button>
        </div>
      </div>

      {/* ── Right Panel (7 cols): Frontier Benchmark Intelligence Pulse ── */}
      <div
        className={`lg:col-span-7 p-5 sm:p-6 rounded-xl border flex flex-col justify-between gap-4 ${
          isAmoled
            ? "bg-[#121212] border-white/[0.08]"
            : "bg-white border-neutral-200/85 shadow-xs"
        }`}
      >
        <div className="flex flex-col justify-between gap-3 pb-3.5 border-b border-neutral-200/70 dark:border-white/[0.06]">
          <div>

            <h3 className="text-base sm:text-lg font-semibold tracking-tight text-neutral-900 dark:text-white">
              Model rankings
            </h3>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Weights Filter */}
            <div
              className={`inline-flex items-center p-0.5 rounded-lg border ${
                isAmoled
                  ? "bg-[#191919] border-white/[0.08]"
                  : "bg-neutral-100 border-neutral-200/80"
              }`}
            >
              {(["All", "Open", "Proprietary"] as const).map((w) => (
                <button
                  key={w}
                  type="button"
                  onClick={() => setWeightsFilter(w)}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-all cursor-pointer ${
                    weightsFilter === w
                      ? isAmoled
                        ? "bg-white/10 text-white"
                        : "bg-white text-neutral-950 shadow-2xs"
                      : "text-neutral-500 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-white border border-transparent"
                  }`}
                >
                  {w}
                </button>
              ))}
            </div>

            {/* Reasoning Filter */}
            <button
              type="button"
              onClick={() => setReasoningOnly((r) => !r)}
              aria-pressed={reasoningOnly}
              className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-semibold border transition-all cursor-pointer ${
                reasoningOnly
                  ? "bg-neutral-200 text-black dark:bg-white/15 dark:text-white border-transparent"
                  : isAmoled
                  ? "border-white/[0.08] bg-[#191919] text-neutral-400 hover:text-white"
                  : "border-neutral-200 bg-neutral-50 text-neutral-600 hover:text-neutral-900"
              }`}
            >

              <span>Reasoning</span>
            </button>

            {/* View Mode Toggle: Ranked vs Scatter */}
            <div
              className={`inline-flex items-center p-0.5 rounded-lg border ${
                isAmoled
                  ? "bg-[#191919] border-white/[0.08]"
                  : "bg-neutral-100 border-neutral-200/80"
              }`}
            >
              <button
                type="button"
                onClick={() => setRightView("ranked")}
                className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-all cursor-pointer ${
                  rightView === "ranked"
                    ? isAmoled
                      ? "bg-white/10 text-white"
                      : "bg-white text-neutral-900 shadow-2xs"
                    : "text-neutral-500 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-white"
                }`}
              >
                <BarChart3 size={11} />
                <span>Top 3</span>
              </button>
              <button
                type="button"
                onClick={() => setRightView("scatter")}
                className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-all cursor-pointer ${
                  rightView === "scatter"
                    ? isAmoled
                      ? "bg-white/10 text-white"
                      : "bg-white text-neutral-900 shadow-2xs"
                    : "text-neutral-500 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-white"
                }`}
              >
                <Gauge size={11} />
                <span>Speed vs. score</span>
              </button>
            </div>
          </div>
        </div>

        {rightView === "ranked" ? (
            <div className="divide-y divide-neutral-200 dark:divide-white/10">
              <div className="flex items-center gap-3 pb-2 text-xs text-neutral-500 dark:text-neutral-400">
                <span className="flex-1">Model</span>
                <span className="hidden sm:block">Speed</span>
                <span className="w-10 text-right" title="Intelligence Index">Score</span>
              </div>
              {rankedModels.length === 0 && <p className="py-5 text-sm text-neutral-500">No models match these filters.</p>}
            {rankedModels.map((model, idx) => {
              const score = Math.round(model.intelligenceIndex ?? 0);

              return (
                <button
                  key={model.id}
                  type="button"
                  onClick={() => handleOpenLeaderboardModel(model)}
                  className="group flex w-full items-center gap-3 py-3 text-left"
                >
                  <span className="w-4 shrink-0 text-xs tabular-nums text-neutral-500 dark:text-neutral-400">{idx + 1}</span>
                  <LabLogo creator={model.creator} size={20} />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-medium text-neutral-950 group-hover:underline dark:text-white">{model.releaseName}</span>
                    <span className="block truncate text-xs text-neutral-500 dark:text-neutral-400">
                      {model.creator} · {model.license} · {model.contextWindow} context
                    </span>
                  </span>
                  {model.speedMedian != null && (
                    <span className="hidden text-xs tabular-nums text-neutral-500 sm:block dark:text-neutral-400">{Math.round(model.speedMedian)} tok/s</span>
                  )}
                  <span className="w-10 text-right text-sm font-semibold tabular-nums text-neutral-950 dark:text-white" title="Intelligence Index">{score}</span>
                </button>
              );
            })}
          </div>
        ) : (
          /* Interactive Intelligence vs Speed Scatter Plot */
          <div className="space-y-2.5">
            <div
              className={`relative rounded-lg border p-3 ${
                isAmoled
                  ? "bg-[#0a0a0a] border-white/[0.06]"
                  : "bg-neutral-50/70 border-neutral-200/70"
              }`}
            >
              <svg
                viewBox="0 0 520 210"
                className="w-full h-52 overflow-visible"
                role="img"
                aria-label="Scatter plot comparing model Intelligence Index against generation speed in tokens per second"
              >
                {/* Horizontal gridlines */}
                {[0.2, 0.5, 0.8].map((frac) => {
                  const y = 180 - frac * 155;
                  const val = Math.round(
                    scatterBounds.minIntel +
                      frac * (scatterBounds.maxIntel - scatterBounds.minIntel),
                  );
                  return (
                    <g key={frac}>
                      <line
                        x1="36"
                        x2="504"
                        y1={y}
                        y2={y}
                        stroke="currentColor"
                        strokeDasharray="3 4"
                        className="text-neutral-200 dark:text-white/[0.08]"
                      />
                      <text
                        x="30"
                        y={y + 3}
                        textAnchor="end"
                        className="fill-neutral-400 text-[9px] font-mono"
                      >
                        {val}
                      </text>
                    </g>
                  );
                })}

                {/* Axis Labels */}
                <text x="36" y="12" className="fill-neutral-400 text-[9px] font-semibold">
                  Intelligence Index ↑
                </text>
                <text
                  x="504"
                  y="204"
                  textAnchor="end"
                  className="fill-neutral-400 text-[9px] font-semibold"
                >
                  Median Speed (tok/s) →
                </text>

                {/* Data Points */}
                {scatterModels.map((m) => {
                  const speed = m.speedMedian ?? 0;
                  const intel = m.intelligenceIndex ?? 0;
                  const x = 42 + Math.min(1, speed / scatterBounds.maxSpeed) * 452;
                  const yNorm =
                    (intel - scatterBounds.minIntel) /
                    Math.max(1, scatterBounds.maxIntel - scatterBounds.minIntel);
                  const y = 180 - Math.max(0, Math.min(1, yNorm)) * 155;
                  const isHovered = hoveredModelId === m.id;
                  const fill = m.license === "Open" ? (isAmoled ? "#ffffff" : "#171717") : "#737373";

                  return (
                    <g
                      key={m.id}
                      onMouseEnter={() => setHoveredModelId(m.id)}
                      onMouseLeave={() => setHoveredModelId(null)}
                      onClick={() => handleOpenLeaderboardModel(m)}
                      className="cursor-pointer"
                    >
                      <circle
                        cx={x}
                        cy={y}
                        r={isHovered ? 11 : 7}
                        fill={fill}
                        fillOpacity={isHovered ? 0.25 : 0.14}
                      />
                      <circle
                        cx={x}
                        cy={y}
                        r={isHovered ? 5.5 : 4}
                        fill={fill}
                        stroke={isAmoled ? "#0a0a0a" : "#ffffff"}
                        strokeWidth="1.5"
                      />
                    </g>
                  );
                })}
              </svg>

              {/* Active Tooltip Readout Bar */}
              <div className="mt-2 pt-2 border-t border-neutral-200/70 dark:border-white/[0.06] flex flex-wrap items-center justify-between gap-2 text-[11px]">
                {hoveredScatterModel ? (
                  <>
                    <div className="flex items-center gap-2 font-semibold text-neutral-900 dark:text-white">
                      <LabLogo creator={hoveredScatterModel.creator} size={14} />
                      <span>{hoveredScatterModel.releaseName}</span>
                      <span className="text-neutral-400 font-normal">
                        ({hoveredScatterModel.creator})
                      </span>
                    </div>
                    <div className="flex items-center gap-3 font-mono text-neutral-600 dark:text-neutral-300">
                      <span>IQ {hoveredScatterModel.intelligenceIndex != null ? Math.round(hoveredScatterModel.intelligenceIndex) : "--"}</span>
                      <span>{Math.round(hoveredScatterModel.speedMedian ?? 0)} tok/s</span>
                      <span>
                        {hoveredScatterModel.costPerTask !== null
                          ? `$${hoveredScatterModel.costPerTask.toFixed(2)}/task`
                          : hoveredScatterModel.license}
                      </span>
                    </div>
                  </>
                ) : (
                  <>
                    <div className="flex items-center gap-3 text-neutral-500 dark:text-neutral-400">
                      <span className="inline-flex items-center gap-1.5">
                        <span className="w-2 h-2 rounded-full bg-neutral-500" /> Proprietary
                      </span>
                      <span className="inline-flex items-center gap-1.5">
                        <span className="w-2 h-2 rounded-full bg-neutral-900 dark:bg-white" /> Open Weights
                      </span>
                    </div>
                    <span className="text-neutral-500 dark:text-neutral-400">
                      Hover or click any point to inspect model
                    </span>
                  </>
                )}
              </div>
            </div>
          </div>
        )}

        <div className="pt-3 border-t border-neutral-200/70 dark:border-white/[0.06] flex flex-wrap items-center justify-between gap-2 text-xs text-neutral-500 dark:text-neutral-400">
          <span>Source · Artificial Analysis</span>
          <button
            type="button"
            onClick={onOpenLeaderboard}
            className="font-semibold text-neutral-900 dark:text-neutral-200 hover:underline inline-flex items-center gap-1 cursor-pointer"
          >
            <span>View all rankings</span>
            <ArrowRight size={11} />
          </button>
        </div>
      </div>
    </section>
  );
};

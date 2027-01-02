import { ValueMatrix } from "./ValueMatrix";
import { formatCost, formatTaskCost } from "./cost";
import { formatInteger, formatPercent, formatScore } from "./format";
import { BenchmarkCharts } from "./BenchmarkCharts";
import { metric, metricNames, preferredOrder, rankReleases, type SortField, type SortOrder } from "./ranking";
import React, { useState, useMemo } from "react";
import {
  Trophy,
  ExternalLink,
  ChevronUp,
  ChevronDown,
  ChartScatter,
  Layers,
  RotateCcw,
  ArrowRight,
  ArrowLeft,
  ArrowDown,
  Search,
  X,
} from "lucide-react";
import { LEADERBOARD_MODELS, type LeaderboardModel } from "../../data/leaderboardData";
import { LabLogo } from "../../shared/ui/LabLogo";

const getCreatorColor = (creator: string): string => {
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
};

const formatTime = (val: number | null | undefined): string => {
  if (val === null || val === undefined) return "--";
  return val.toFixed(1);
};

const formatLatency = (val: number | null | undefined): string => {
  if (val === null || val === undefined) return "--";
  return val.toFixed(2);
};

interface LeaderboardViewProps {
  onBackToHome?: () => void;
  onSelectEntryByName?: (name: string) => void;
}

const presets: SortField[] = ["intelligenceIndex", "frontierCode", "costPerTask", "speedMedian", "timeToFirstAnswerToken", "contextTokens"];

function formatMetric(model: LeaderboardModel, field: SortField) {
  const value = metric(model, field);
  if (typeof value !== "number") return "—";
  switch (field) {
    case "contextTokens": return model.contextWindow;
    case "timeToFirstAnswerToken": return formatLatency(value) + " s";
    case "timePerTaskMinutes": return formatTime(value) + " min";
    case "speedMedian": return `${formatInteger(value)} tok/s`;
    case "costPerTask": return formatTaskCost(value);
    case "inputPrice":
    case "outputPrice": return formatCost(value) + " / 1M";
    case "frontierCode":
    case "accuracy":
    case "nonHallucination": return formatPercent(value);
    case "intelligenceIndex":
    case "briefcaseElo": return formatInteger(value);
    default: return formatScore(value);
  }
}

export const LeaderboardView: React.FC<LeaderboardViewProps> = ({
  onBackToHome,
  onSelectEntryByName,
}) => {
  const [searchQuery, setSearchQuery] = useState("");
  const [weightsFilter, setWeightsFilter] = useState<string>("All");
  const [minContext, setMinContext] = useState<string>("All");
  const [priceFilter, setPriceFilter] = useState<string>("All");
  const [reasoningFilter, setReasoningFilter] = useState<string>("All");
  const [statusFilter, setStatusFilter] = useState<string>("Current");

  const [sortField, setSortField] = useState<SortField>("intelligenceIndex");
  const [sortOrder, setSortOrder] = useState<SortOrder>("desc");

  const [expandedReleases, setExpandedReleases] = useState<Set<string>>(() => new Set());

  const [expandColumns, setExpandColumns] = useState<boolean>(false);
  const [showMatrix, setShowMatrix] = useState<boolean>(false);
  const [showPodium, setShowPodium] = useState<boolean>(false);
  const [selectedModel, setSelectedModel] = useState<LeaderboardModel | null>(null);

  const toggleExpand = (slug: string) => {
    setExpandedReleases((prev) => {
      const next = new Set(prev);
      if (next.has(slug)) {
        next.delete(slug);
      } else {
        next.add(slug);
      }
      return next;
    });
  };

  const handleSort = (field: SortField) => {
    if (sortField === field) {
      setSortOrder(sortOrder === "asc" ? "desc" : "asc");
    } else {
      setSortField(field);
      setSortOrder(preferredOrder(field));
    }
  };

  const renderSortIndicator = (field: SortField) => {
    if (sortField !== field) {
      return <span className="opacity-30 text-[10px] ml-1">↑↓</span>;
    }
    return sortOrder === "asc" ? (
      <span className="text-neutral-950 dark:text-white font-semibold ml-1 text-xs">↑</span>
    ) : (
      <span className="text-neutral-950 dark:text-white font-semibold ml-1 text-xs">↓</span>
    );
  };

  const filteredModels = useMemo(() => {
    return LEADERBOARD_MODELS.filter((m) => {
      if (searchQuery.trim()) {
        const q = searchQuery.trim().toLowerCase();
        const matchesName = m.name?.toLowerCase().includes(q);
        const matchesRelease = m.releaseName?.toLowerCase().includes(q);
        const matchesCreator = m.creator?.toLowerCase().includes(q);
        const matchesSuffix = m.suffix?.toLowerCase().includes(q);
        if (!matchesName && !matchesRelease && !matchesCreator && !matchesSuffix) return false;
      }

      if (weightsFilter === "Open" && m.license !== "Open") return false;
      if (weightsFilter === "Proprietary" && m.license !== "Proprietary") return false;

      if (minContext !== "All" && (m.contextTokens ?? 0) < Number(minContext)) return false;

      if (priceFilter !== "All") {
        if (m.costPerTask === null) return false;
        if (priceFilter === "< $2" && m.costPerTask >= 2) return false;
        if (priceFilter === "$2 - $10" && (m.costPerTask < 2 || m.costPerTask > 10)) return false;
        if (priceFilter === "> $10" && m.costPerTask <= 10) return false;
      }

      if (reasoningFilter === "Reasoning" && !m.isReasoning) return false;
      if (reasoningFilter === "Non-reasoning" && m.isReasoning) return false;

      if (statusFilter === "Current" && m.deprecated) return false;
      if (statusFilter === "Deprecated" && !m.deprecated) return false;

      return true;
    });
  }, [searchQuery, weightsFilter, minContext, priceFilter, reasoningFilter, statusFilter]);

  const groupedReleases = useMemo(
    () => rankReleases(filteredModels, sortField, sortOrder),
    [filteredModels, sortField, sortOrder],
  );
  const scored = groupedReleases.filter(group => group.rank != null);
  const podiumModels = scored.slice(0, 3);
  const hasActiveFilters =
    searchQuery !== "" ||
    weightsFilter !== "All" ||
    minContext !== "All" ||
    priceFilter !== "All" ||
    reasoningFilter !== "All" ||
    statusFilter !== "Current";

  const resetFilters = () => {
    setSearchQuery("");
    setWeightsFilter("All");
    setMinContext("All");
    setPriceFilter("All");
    setReasoningFilter("All");
    setStatusFilter("Current");
  };

  const selectClass =
    "appearance-none pl-3 pr-7 py-1.5 rounded-md text-xs font-medium border border-neutral-300 dark:border-white/15 bg-white dark:bg-[#191919] text-neutral-800 dark:text-neutral-200 focus:outline-none focus:border-neutral-500 cursor-pointer hover:border-neutral-400 dark:hover:border-white/25 transition-colors";

  return (
    <div className="w-full bg-white text-neutral-950 dark:bg-neutral-950 dark:text-neutral-50 min-h-[calc(100vh-4rem)]">
      <div className="flex flex-col gap-6 w-full max-w-[1680px] mx-auto px-5 sm:px-8 py-8 sm:py-10 text-left animate-[fadeUp_0.2s_ease-out]">
        {/* Header */}
        <header className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-6 border-b border-neutral-200 dark:border-white/10">
          <div>
            <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-xs text-neutral-500 dark:text-neutral-400 mb-2">
              {onBackToHome && (
                <>
                  <button
                    type="button"
                    onClick={onBackToHome}
                    className="hover:text-neutral-950 dark:hover:text-white hover:underline underline-offset-2 cursor-pointer transition-colors"
                  >
                    Home
                  </button>
                  <span aria-hidden="true" className="text-neutral-300 dark:text-neutral-700">/</span>
                </>
              )}
              <span className="font-medium text-neutral-900 dark:text-neutral-200">Rankings</span>
            </nav>

            <h1 className="text-3xl sm:text-4xl font-semibold tracking-[-0.04em] text-neutral-950 dark:text-white">
              AI rankings
            </h1>
            <p className="text-sm text-neutral-600 dark:text-neutral-400 mt-1.5 max-w-2xl">
              Compare language, image, video and speech models using benchmarks from{" "}
              <a
                href="https://artificialanalysis.ai/"
                target="_blank"
                rel="noreferrer"
                className="underline underline-offset-2 hover:text-neutral-950 dark:hover:text-white"
              >
                Artificial Analysis
              </a>
              .
            </p>
          </div>

          <button
            type="button"
            onClick={() => {
              const heading = document.getElementById("language-rankings");
              heading?.focus({ preventScroll: true });
              heading?.scrollIntoView({ block: "start" });
            }}
            className="inline-flex items-center gap-1.5 self-start md:self-end rounded-lg border border-neutral-200 dark:border-white/15 px-3 py-2 text-xs font-semibold hover:bg-neutral-100 dark:hover:bg-white/10 cursor-pointer"
          >
            <ArrowDown size={14} /> Jump to rankings
          </button>
        </header>

        <BenchmarkCharts />

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-neutral-200 dark:border-white/10 pt-5">
          <h2 id="language-rankings" tabIndex={-1} className="scroll-mt-24 text-xl font-semibold tracking-tight">Language model rankings</h2>
          <div className="flex items-center gap-2 shrink-0 flex-wrap">
            <button
              type="button"
              disabled={!scored.length} aria-pressed={showPodium} onClick={() => setShowPodium(!showPodium)}
              className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-md text-xs font-medium border transition-colors cursor-pointer ${
                showPodium
                  ? "bg-neutral-950 text-white border-neutral-950 dark:bg-white dark:text-neutral-950 dark:border-white font-semibold"
                  : "border-neutral-300 dark:border-white/15 bg-white dark:bg-[#121212] hover:bg-neutral-50 dark:hover:bg-white/[0.06] text-neutral-800 dark:text-neutral-200"
              }`}
            >
              <Trophy size={13} />
              <span>{showPodium ? "Hide podium" : "Show podium"}</span>
            </button>

            <button
              type="button"
              aria-expanded={showMatrix}
              onClick={() => setShowMatrix(!showMatrix)}
              className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-md text-xs font-medium border transition-colors cursor-pointer ${
                showMatrix
                  ? "bg-neutral-950 text-white border-neutral-950 dark:bg-white dark:text-neutral-950 dark:border-white font-semibold"
                  : "border-neutral-300 dark:border-white/15 bg-white dark:bg-[#121212] hover:bg-neutral-50 dark:hover:bg-white/[0.06] text-neutral-800 dark:text-neutral-200"
              }`}
            >
              <ChartScatter size={13} />
              <span>{showMatrix ? "Hide matrix" : "Value matrix"}</span>
            </button>

          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2" aria-label="Rank by" role="group">
          <span className="mr-1 text-xs font-medium text-neutral-500 dark:text-neutral-400">Rank by</span>
          {presets.map(field => (
            <button key={field} type="button" aria-pressed={sortField === field}
              onClick={() => {
                handleSort(field);
                if (field === "frontierCode" || field === "speedMedian") setExpandColumns(true);
              }}
              className="rounded-full border border-neutral-200 dark:border-white/15 px-3 py-1.5 text-xs font-medium cursor-pointer hover:border-neutral-500 aria-pressed:bg-neutral-950 aria-pressed:text-white dark:aria-pressed:bg-white dark:aria-pressed:text-neutral-950">
              {metricNames[field]} {sortField === field && (sortOrder === "desc" ? "↓" : "↑")}
            </button>
          ))}
        </div>

        {showPodium && podiumModels.length > 0 && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            {podiumModels.map(model => (
              <button key={model.id} type="button" onClick={() => setSelectedModel(model.bestVariant)}
                className="min-w-0 rounded-xl border border-neutral-200 dark:border-white/10 bg-white dark:bg-[#121212] p-4 text-left cursor-pointer transition-colors hover:border-neutral-400 dark:hover:border-white/40">
                <div className="flex items-center gap-2">
                  <LabLogo creator={model.creator} size={20} />
                  <span className="text-xs text-neutral-500 dark:text-neutral-400 truncate">{model.creator}</span>
                  <span className="ml-auto text-xs font-semibold tabular-nums rounded-md bg-amber-400/15 text-amber-800 dark:text-amber-300 px-2 py-1">#{model.rank}</span>
                </div>
                <div className="mt-2 truncate font-semibold tracking-tight" title={model.name}>{model.name}</div>
                <div className="mt-3 flex justify-between items-end gap-2 border-t border-neutral-100 dark:border-white/10 pt-3">
                  {[sortField, sortField === "costPerTask" ? "intelligenceIndex" as const : "costPerTask" as const].map(field => (
                    <div key={field} className="last:text-right">
                      <div className="text-[11px] text-neutral-500 dark:text-neutral-400">{metricNames[field]}</div>
                      <div className={field === sortField ? "font-semibold text-xl tabular-nums" : "font-medium text-sm tabular-nums"}>{formatMetric(model, field)}</div>
                    </div>
                  ))}
                </div>
              </button>
            ))}
          </div>
        )}

        {showMatrix && <ValueMatrix models={filteredModels} onDetails={setSelectedModel} />}

        {/* Filters & Search Toolbar */}
        <div className="flex flex-col gap-3">
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
            <div className="relative w-full sm:w-80">
              <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-neutral-400 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                aria-label="Search models and labs" placeholder="Search models and labs"
                className="w-full pl-9 pr-8 py-2 rounded-md text-xs border border-neutral-300 dark:border-white/15 bg-white dark:bg-[#121212] text-neutral-950 dark:text-white placeholder:text-neutral-400 focus:outline-none focus:border-neutral-500 focus:ring-2 focus:ring-neutral-500/15 transition-colors"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery("")}
                  aria-label="Clear filter"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-neutral-400 hover:text-neutral-950 dark:hover:text-white cursor-pointer"
                >
                  <X size={13} />
                </button>
              )}
            </div>

            <button
              type="button"
              onClick={() => setExpandColumns(!expandColumns)}
              className="self-start sm:self-auto inline-flex items-center gap-1.5 px-3 py-2 rounded-md text-xs font-medium border border-neutral-300 dark:border-white/15 bg-white dark:bg-[#121212] hover:bg-neutral-50 dark:hover:bg-white/[0.06] text-neutral-800 dark:text-neutral-200 transition-colors cursor-pointer whitespace-nowrap"
            >
              <span>{expandColumns ? "Collapse columns" : "Expand columns"}</span>
              {expandColumns ? <ArrowLeft size={13} /> : <ArrowRight size={13} />}
            </button>
          </div>

          <div className="flex items-center gap-2 overflow-x-auto no-scrollbar flex-wrap">
            <div className="relative">
              <select aria-label="Model weights" value={weightsFilter} onChange={(e) => setWeightsFilter(e.target.value)} className={selectClass}>
                <option value="All">Weights: All</option>
                <option value="Open">Weights: Open</option>
                <option value="Proprietary">Weights: Proprietary</option>
              </select>
              <ChevronDown size={12} className="absolute right-2 top-1/2 -translate-y-1/2 text-neutral-500 pointer-events-none" />
            </div>

            <div className="relative">
              <select aria-label="Minimum context" value={minContext} onChange={(e) => setMinContext(e.target.value)} className={selectClass}>
                <option value="All">Any context</option>
                <option value="128000">128K+ context</option>
                <option value="256000">256K+ context</option>
                <option value="1000000">1M+ context</option>
              </select>
              <ChevronDown size={12} className="absolute right-2 top-1/2 -translate-y-1/2 text-neutral-500 pointer-events-none" />
            </div>

            <div className="relative">
              <select aria-label="Cost per task" value={priceFilter} onChange={(e) => setPriceFilter(e.target.value)} className={selectClass}>
                <option value="All">Price: All</option>
                <option value="< $2">Price: &lt; $2</option>
                <option value="$2 - $10">Price: $2 - $10</option>
                <option value="> $10">Price: &gt; $10</option>
              </select>
              <ChevronDown size={12} className="absolute right-2 top-1/2 -translate-y-1/2 text-neutral-500 pointer-events-none" />
            </div>

            <div className="relative">
              <select aria-label="Reasoning mode" value={reasoningFilter} onChange={(e) => setReasoningFilter(e.target.value)} className={selectClass}>
                <option value="All">Reasoning: All</option>
                <option value="Reasoning">Reasoning: Reasoning</option>
                <option value="Non-reasoning">Reasoning: Non-reasoning</option>
              </select>
              <ChevronDown size={12} className="absolute right-2 top-1/2 -translate-y-1/2 text-neutral-500 pointer-events-none" />
            </div>

            <div className="relative">
              <select aria-label="Release status" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className={selectClass}>
                <option value="Current">Status: Current</option>
                <option value="Deprecated">Status: Deprecated</option>
                <option value="All">Status: All</option>
              </select>
              <ChevronDown size={12} className="absolute right-2 top-1/2 -translate-y-1/2 text-neutral-500 pointer-events-none" />
            </div>

            {hasActiveFilters && (
              <button
                type="button"
                onClick={resetFilters}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-neutral-500 hover:text-neutral-950 dark:hover:text-white cursor-pointer transition-colors"
              >
                <RotateCcw size={11} />
                <span>Reset</span>
              </button>
            )}

            <div className="ml-auto text-xs text-neutral-500 dark:text-neutral-400 font-mono flex flex-wrap items-center gap-3 tabular-nums">
              <button
                type="button"
                onClick={() => {
                  if (expandedReleases.size > 0) {
                    setExpandedReleases(new Set());
                  } else {
                    setExpandedReleases(
                      new Set(groupedReleases.filter((g) => g.variants.length > 1).map((g) => g.releaseSlug))
                    );
                  }
                }}
                className="text-[11px] font-sans text-neutral-600 dark:text-neutral-400 hover:text-neutral-950 dark:hover:text-white underline underline-offset-2 cursor-pointer transition-colors"
              >
                {expandedReleases.size > 0 ? "Collapse all" : "Expand all"}
              </button>
              <span aria-hidden="true">·</span>
              <span>{groupedReleases.length} releases ({filteredModels.length} variants)</span>
            </div>
          </div>
        </div>

        <p role="status" className="text-xs text-neutral-500 dark:text-neutral-400">
          {sortField === "name" ? "Sorted by release name." : (
            <>{scored.length} of {groupedReleases.length} releases ranked by {metricNames[sortField].toLowerCase()} ({sortOrder === "desc" ? "highest first" : "lowest first"}). Ties share a rank. Missing values appear last.</>
          )}
        </p>
        {!groupedReleases.length ? (
          <div className="rounded-xl border border-dashed border-neutral-300 dark:border-white/20 p-10 text-center">
            <p className="font-medium">No models match these filters</p>
            <button type="button" className="mt-3 text-sm underline cursor-pointer" onClick={resetFilters}>Clear filters</button>
          </div>
        ) : (

        <div className="rounded-lg border border-neutral-200 dark:border-white/10 overflow-hidden bg-white dark:bg-[#121212]">
          <div className="overflow-auto max-h-[72dvh]">
            <table className="w-full text-left border-collapse text-xs">
              <thead className="sticky top-0 z-10 bg-white dark:bg-neutral-950">
                <tr className="border-b border-neutral-200 dark:border-white/10 bg-neutral-50 dark:bg-[#191919] text-neutral-700 dark:text-neutral-300">
                  <th
                    rowSpan={2}
                    onClick={() => handleSort("name")}
                    className="py-2.5 px-4 font-semibold text-xs border-r border-neutral-200 dark:border-white/[0.08] cursor-pointer hover:text-neutral-950 dark:hover:text-white select-none whitespace-nowrap min-w-[270px]"
                  >
                    <div className="flex items-center justify-between">
                      <span>Rank · Model</span>
                      {renderSortIndicator("name")}
                    </div>
                  </th>

                  <th
                    colSpan={expandColumns ? 5 : 1}
                    className="py-2 px-3 font-semibold text-xs text-center border-r border-neutral-200 dark:border-white/[0.08]"
                  >
                    Intelligence
                  </th>

                  <th
                    colSpan={expandColumns ? 3 : 1}
                    className="py-2 px-3 font-semibold text-xs text-center border-r border-neutral-200 dark:border-white/[0.08]"
                  >
                    Price
                  </th>

                  <th
                    colSpan={expandColumns ? 2 : 1}
                    className="py-2 px-3 font-semibold text-xs text-center border-r border-neutral-200 dark:border-white/[0.08]"
                  >
                    Speed
                  </th>

                  <th className="py-2 px-3 font-semibold text-xs text-center border-r border-neutral-200 dark:border-white/[0.08]">
                    Latency
                  </th>

                  <th className="py-2 px-3 font-semibold text-xs text-center border-r border-neutral-200 dark:border-white/[0.08]">
                    Features
                  </th>

                  <th rowSpan={2} className="py-2.5 px-4 font-semibold text-xs text-center select-none whitespace-nowrap min-w-[150px]">
                    Links
                  </th>
                </tr>

                <tr className="border-b border-neutral-200 dark:border-white/10 text-[11px] text-neutral-500 dark:text-neutral-400 bg-neutral-50/50 dark:bg-[#151515]">
                  <th
                    onClick={() => handleSort("intelligenceIndex")}
                    className="py-2 px-3 font-medium cursor-pointer hover:text-neutral-950 dark:hover:text-white border-r border-neutral-200 dark:border-white/[0.08] text-center select-none whitespace-nowrap"
                  >
                    Intelligence Index {renderSortIndicator("intelligenceIndex")}
                  </th>

                  {expandColumns && (
                    <>
                      <th
                        onClick={() => handleSort("briefcaseElo")}
                        className="py-2 px-3 font-medium cursor-pointer hover:text-neutral-950 dark:hover:text-white border-r border-neutral-200 dark:border-white/[0.08] text-center select-none whitespace-nowrap"
                      >
                        Briefcase Elo {renderSortIndicator("briefcaseElo")}
                      </th>
                      <th
                        onClick={() => handleSort("accuracy")}
                        className="py-2 px-3 font-medium cursor-pointer hover:text-neutral-950 dark:hover:text-white border-r border-neutral-200 dark:border-white/[0.08] text-center select-none whitespace-nowrap"
                      >
                        Accuracy {renderSortIndicator("accuracy")}
                      </th>
                      <th
                        onClick={() => handleSort("nonHallucination")}
                        className="py-2 px-3 font-medium cursor-pointer hover:text-neutral-950 dark:hover:text-white border-r border-neutral-200 dark:border-white/[0.08] text-center select-none whitespace-nowrap"
                      >
                        Non-Halluc. {renderSortIndicator("nonHallucination")}
                      </th>
                      <th
                        onClick={() => handleSort("frontierCode")}
                        className="py-2 px-3 font-medium cursor-pointer hover:text-neutral-950 dark:hover:text-white border-r border-neutral-200 dark:border-white/[0.08] text-center select-none whitespace-nowrap"
                      >
                        FrontierCode {renderSortIndicator("frontierCode")}
                      </th>
                    </>
                  )}

                  <th
                    onClick={() => handleSort("costPerTask")}
                    className="py-2 px-3 font-medium cursor-pointer hover:text-neutral-950 dark:hover:text-white border-r border-neutral-200 dark:border-white/[0.08] text-center select-none whitespace-nowrap"
                  >
                    Cost / Task {renderSortIndicator("costPerTask")}
                  </th>

                  {expandColumns && (
                    <>
                      <th
                        onClick={() => handleSort("inputPrice")}
                        className="py-2 px-3 font-medium cursor-pointer hover:text-neutral-950 dark:hover:text-white border-r border-neutral-200 dark:border-white/[0.08] text-center select-none whitespace-nowrap"
                      >
                        Input $/1M {renderSortIndicator("inputPrice")}
                      </th>
                      <th
                        onClick={() => handleSort("outputPrice")}
                        className="py-2 px-3 font-medium cursor-pointer hover:text-neutral-950 dark:hover:text-white border-r border-neutral-200 dark:border-white/[0.08] text-center select-none whitespace-nowrap"
                      >
                        Output $/1M {renderSortIndicator("outputPrice")}
                      </th>
                    </>
                  )}

                  <th
                    onClick={() => handleSort("timePerTaskMinutes")}
                    className="py-2 px-3 font-medium cursor-pointer hover:text-neutral-950 dark:hover:text-white border-r border-neutral-200 dark:border-white/[0.08] text-center select-none whitespace-nowrap"
                  >
                    Time / Task (m) {renderSortIndicator("timePerTaskMinutes")}
                  </th>

                  {expandColumns && (
                    <th
                      onClick={() => handleSort("speedMedian")}
                      className="py-2 px-3 font-medium cursor-pointer hover:text-neutral-950 dark:hover:text-white border-r border-neutral-200 dark:border-white/[0.08] text-center select-none whitespace-nowrap"
                    >
                      Speed (tok/s) {renderSortIndicator("speedMedian")}
                    </th>
                  )}

                  <th
                    onClick={() => handleSort("timeToFirstAnswerToken")}
                    className="py-2 px-3 font-medium cursor-pointer hover:text-neutral-950 dark:hover:text-white border-r border-neutral-200 dark:border-white/[0.08] text-center select-none whitespace-nowrap"
                  >
                    First token (s) {renderSortIndicator("timeToFirstAnswerToken")}
                  </th>

                  <th
                    onClick={() => handleSort("contextTokens")}
                    className="py-2 px-3 font-medium cursor-pointer hover:text-neutral-950 dark:hover:text-white border-r border-neutral-200 dark:border-white/[0.08] text-center select-none whitespace-nowrap"
                  >
                    Context {renderSortIndicator("contextTokens")}
                  </th>
                </tr>
              </thead>

              <tbody className="divide-y divide-neutral-100 dark:divide-white/[0.06]">
                {groupedReleases.map((group) => {
                  const isExpanded = expandedReleases.has(group.releaseSlug);
                  const hasMultiple = group.variants.length > 1;

                  if (isExpanded && hasMultiple) {
                    const totalMetricCols = 4 + (expandColumns ? 7 : 0);

                    return (
                      <React.Fragment key={group.releaseSlug}>
                        <tr
                          onClick={() => toggleExpand(group.releaseSlug)}
                          className="group cursor-pointer transition-colors bg-neutral-50/70 dark:bg-white/[0.025] hover:bg-neutral-100/70 dark:hover:bg-white/[0.04]"
                        >
                          <td className="py-2.5 px-3 border-r border-neutral-100 dark:border-white/[0.06]">
                            <div className="flex items-center gap-2">
                              <span className="w-7 shrink-0 text-right tabular-nums text-neutral-500 dark:text-neutral-400">{group.rank ?? "—"}</span>
                              <span
                                style={{ backgroundColor: group.creatorColor || getCreatorColor(group.creator) }}
                                className="w-1 h-4 rounded-full shrink-0"
                              />
                              <LabLogo creator={group.creator} size={15} />
                              <span className="font-semibold text-neutral-950 dark:text-white text-xs">
                                {group.releaseName}
                              </span>
                              <ChevronUp size={13} className="text-neutral-400 group-hover:text-neutral-900 dark:group-hover:text-white ml-0.5" />
                            </div>
                          </td>

                          {Array.from({ length: totalMetricCols }).map((_, idx) => (
                            <td key={idx} className="border-r border-neutral-100 dark:border-white/[0.06]" />
                          ))}

                          <td
                            rowSpan={group.variants.length + 1}
                            className="py-3 px-3 text-center align-middle font-mono text-neutral-700 dark:text-neutral-300 border-r border-neutral-100 dark:border-white/[0.06]"
                          >
                            {group.contextWindow}
                          </td>

                          <td rowSpan={group.variants.length + 1} className="py-3 px-4 text-center align-middle">
                            <div className="flex items-center justify-center gap-3 text-xs">
                              <a
                                href={group.modelUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                onClick={(e) => e.stopPropagation()}
                                className="inline-flex items-center gap-0.5 font-medium text-neutral-800 dark:text-neutral-200 hover:underline underline-offset-2"
                              >
                                <span>Model</span>
                                <ExternalLink size={10} className="opacity-60" />
                              </a>
                              <a
                                href={group.providersUrl || `${group.modelUrl}/providers`}
                                target="_blank"
                                rel="noopener noreferrer"
                                onClick={(e) => e.stopPropagation()}
                                className="inline-flex items-center gap-0.5 font-medium text-neutral-800 dark:text-neutral-200 hover:underline underline-offset-2"
                              >
                                <span>Providers</span>
                                <ExternalLink size={10} className="opacity-60" />
                              </a>
                            </div>
                          </td>
                        </tr>

                        {group.variants.map((v) => (
                          <tr
                            key={v.id}
                            onClick={() => setSelectedModel(v)}
                            className={`cursor-pointer transition-colors ${
                              selectedModel?.id === v.id
                                ? "bg-neutral-100 dark:bg-white/[0.08]"
                                : "hover:bg-neutral-50 dark:hover:bg-white/[0.03]"
                            }`}
                          >
                            <td className="py-2 pl-9 pr-3 border-r border-neutral-100 dark:border-white/[0.06]">
                              <span className="text-neutral-600 dark:text-neutral-400 text-xs">
                                {v.suffix || v.name}
                              </span>
                            </td>

                            <td className="py-2 px-3 text-center tabular-nums font-semibold text-neutral-900 dark:text-neutral-100 border-r border-neutral-100 dark:border-white/[0.06]">
                              {v.intelligenceIndex != null ? formatInteger(v.intelligenceIndex) : "--"}
                            </td>

                            {expandColumns && (
                              <>
                                <td className="py-2 px-3 text-center tabular-nums font-mono text-neutral-600 dark:text-neutral-400 border-r border-neutral-100 dark:border-white/[0.06]">
                                  {v.briefcaseElo != null ? formatInteger(v.briefcaseElo) : "--"}
                                </td>
                                <td className="py-2 px-3 text-center tabular-nums font-mono text-neutral-600 dark:text-neutral-400 border-r border-neutral-100 dark:border-white/[0.06]">
                                  {v.accuracy != null ? formatPercent(v.accuracy) : "--"}
                                </td>
                                <td className="py-2 px-3 text-center tabular-nums font-mono text-neutral-600 dark:text-neutral-400 border-r border-neutral-100 dark:border-white/[0.06]">
                                  {v.nonHallucination != null ? formatPercent(v.nonHallucination) : "--"}
                                </td>
                                <td className="py-2 px-3 text-center tabular-nums font-mono text-neutral-600 dark:text-neutral-400 border-r border-neutral-100 dark:border-white/[0.06]">
                                  {v.frontierCode != null ? formatPercent(v.frontierCode) : "--"}
                                </td>
                              </>
                            )}

                            <td className="py-2 px-3 text-center tabular-nums font-mono text-neutral-800 dark:text-neutral-200 border-r border-neutral-100 dark:border-white/[0.06]">
                              {formatTaskCost(v.costPerTask)}
                            </td>

                            {expandColumns && (
                              <>
                                <td className="py-2 px-3 text-center tabular-nums font-mono text-neutral-600 dark:text-neutral-400 border-r border-neutral-100 dark:border-white/[0.06]">
                                  {formatCost(v.inputPrice)}
                                </td>
                                <td className="py-2 px-3 text-center tabular-nums font-mono text-neutral-600 dark:text-neutral-400 border-r border-neutral-100 dark:border-white/[0.06]">
                                  {formatCost(v.outputPrice)}
                                </td>
                              </>
                            )}

                            <td className="py-2 px-3 text-center tabular-nums font-mono text-neutral-700 dark:text-neutral-300 border-r border-neutral-100 dark:border-white/[0.06]">
                              {formatTime(v.timePerTaskMinutes)}
                            </td>

                            {expandColumns && (
                              <td className="py-2 px-3 text-center tabular-nums font-mono text-neutral-600 dark:text-neutral-400 border-r border-neutral-100 dark:border-white/[0.06]">
                                {v.speedMedian != null ? formatInteger(v.speedMedian) : "--"}
                              </td>
                            )}

                            <td className="py-2 px-3 text-center tabular-nums font-mono text-neutral-700 dark:text-neutral-300 border-r border-neutral-100 dark:border-white/[0.06]">
                              {formatLatency(v.timeToFirstAnswerToken ?? v.latencyFirstChunk)}
                            </td>
                          </tr>
                        ))}
                      </React.Fragment>
                    );
                  }

                  const top = group.bestVariant;

                  return (
                    <tr
                      key={group.releaseSlug}
                      onClick={() => {
                        if (hasMultiple) {
                          toggleExpand(group.releaseSlug);
                        } else {
                          setSelectedModel(top);
                        }
                      }}
                      className={`cursor-pointer transition-colors ${
                        selectedModel?.id === top.id
                          ? "bg-neutral-100 dark:bg-white/[0.08]"
                          : "hover:bg-neutral-50 dark:hover:bg-white/[0.03]"
                      }`}
                    >
                      <td className="py-2.5 px-3 border-r border-neutral-100 dark:border-white/[0.06]">
                        <div className="flex items-center gap-2">
                          <span className="w-7 shrink-0 text-right tabular-nums text-neutral-500 dark:text-neutral-400">{group.rank ?? "—"}</span>
                          <span
                            style={{ backgroundColor: group.creatorColor || getCreatorColor(group.creator) }}
                            className="w-1 h-4 rounded-full shrink-0"
                          />
                          <LabLogo creator={group.creator} size={15} />
                          <span className="font-semibold text-neutral-950 dark:text-white text-xs">
                            {group.releaseName}
                          </span>
                          {hasMultiple && top.suffix && (
                            <span className="text-neutral-500 dark:text-neutral-400 text-xs">
                              {top.suffix}
                            </span>
                          )}
                          {hasMultiple && (
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                toggleExpand(group.releaseSlug);
                              }}
                              className="text-neutral-400 hover:text-neutral-900 dark:hover:text-white cursor-pointer"
                              title="Expand variants"
                              aria-label="Expand variants"
                            >
                              <ChevronDown size={13} />
                            </button>
                          )}
                        </div>
                      </td>

                      <td className="py-2 px-3 text-center tabular-nums font-semibold text-neutral-900 dark:text-neutral-100 border-r border-neutral-100 dark:border-white/[0.06]">
                        {top.intelligenceIndex != null ? formatInteger(top.intelligenceIndex) : "--"}
                      </td>

                      {expandColumns && (
                        <>
                          <td className="py-2 px-3 text-center tabular-nums font-mono text-neutral-600 dark:text-neutral-400 border-r border-neutral-100 dark:border-white/[0.06]">
                            {top.briefcaseElo != null ? formatInteger(top.briefcaseElo) : "--"}
                          </td>
                          <td className="py-2 px-3 text-center tabular-nums font-mono text-neutral-600 dark:text-neutral-400 border-r border-neutral-100 dark:border-white/[0.06]">
                            {top.accuracy != null ? formatPercent(top.accuracy) : "--"}
                          </td>
                          <td className="py-2 px-3 text-center tabular-nums font-mono text-neutral-600 dark:text-neutral-400 border-r border-neutral-100 dark:border-white/[0.06]">
                            {top.nonHallucination != null ? formatPercent(top.nonHallucination) : "--"}
                          </td>
                          <td className="py-2 px-3 text-center tabular-nums font-mono text-neutral-600 dark:text-neutral-400 border-r border-neutral-100 dark:border-white/[0.06]">
                            {top.frontierCode != null ? formatPercent(top.frontierCode) : "--"}
                          </td>
                        </>
                      )}

                      <td className="py-2 px-3 text-center tabular-nums font-mono text-neutral-800 dark:text-neutral-200 border-r border-neutral-100 dark:border-white/[0.06]">
                        {formatTaskCost(top.costPerTask)}
                      </td>

                      {expandColumns && (
                        <>
                          <td className="py-2 px-3 text-center tabular-nums font-mono text-neutral-600 dark:text-neutral-400 border-r border-neutral-100 dark:border-white/[0.06]">
                            {formatCost(top.inputPrice)}
                          </td>
                          <td className="py-2 px-3 text-center tabular-nums font-mono text-neutral-600 dark:text-neutral-400 border-r border-neutral-100 dark:border-white/[0.06]">
                            {formatCost(top.outputPrice)}
                          </td>
                        </>
                      )}

                      <td className="py-2 px-3 text-center tabular-nums font-mono text-neutral-700 dark:text-neutral-300 border-r border-neutral-100 dark:border-white/[0.06]">
                        {formatTime(top.timePerTaskMinutes)}
                      </td>

                      {expandColumns && (
                        <td className="py-2 px-3 text-center tabular-nums font-mono text-neutral-600 dark:text-neutral-400 border-r border-neutral-100 dark:border-white/[0.06]">
                          {top.speedMedian != null ? formatInteger(top.speedMedian) : "--"}
                        </td>
                      )}

                      <td className="py-2 px-3 text-center tabular-nums font-mono text-neutral-700 dark:text-neutral-300 border-r border-neutral-100 dark:border-white/[0.06]">
                        {formatLatency(top.timeToFirstAnswerToken ?? top.latencyFirstChunk)}
                      </td>

                      <td className="py-2 px-3 text-center tabular-nums font-mono text-neutral-700 dark:text-neutral-300 border-r border-neutral-100 dark:border-white/[0.06]">
                        {group.contextWindow}
                      </td>

                      <td className="py-2 px-4 text-center">
                        <div className="flex items-center justify-center gap-3 text-xs">
                          <a
                            href={group.modelUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            onClick={(e) => e.stopPropagation()}
                            className="inline-flex items-center gap-0.5 font-medium text-neutral-800 dark:text-neutral-200 hover:underline underline-offset-2"
                          >
                            <span>Model</span>
                            <ExternalLink size={10} className="opacity-60" />
                          </a>
                          <a
                            href={group.providersUrl || `${group.modelUrl}/providers`}
                            target="_blank"
                            rel="noopener noreferrer"
                            onClick={(e) => e.stopPropagation()}
                            className="inline-flex items-center gap-0.5 font-medium text-neutral-800 dark:text-neutral-200 hover:underline underline-offset-2"
                          >
                            <span>Providers</span>
                            <ExternalLink size={10} className="opacity-60" />
                          </a>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        )}

        {/* Model Deep-Dive Modal */}
        {selectedModel && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/70 backdrop-blur-sm animate-[fadeIn_0.15s_ease-out]"
            onClick={() => setSelectedModel(null)}
          >
            <div
              className="relative w-full max-w-xl max-h-[90dvh] overflow-y-auto no-scrollbar p-5 sm:p-6 rounded-lg border border-neutral-200 dark:border-white/15 bg-white dark:bg-[#121212] shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-start justify-between gap-4 mb-5">
                <div className="min-w-0">
                  <div className="flex items-center gap-2 mb-1.5 text-xs text-neutral-500 dark:text-neutral-400">
                    <LabLogo creator={selectedModel.creator} size={15} />
                    <span>{selectedModel.creator}</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono text-neutral-700 dark:text-neutral-300">{selectedModel.license}</span>
                  </div>
                  <h2 className="text-xl sm:text-2xl font-semibold tracking-[-0.03em] text-neutral-950 dark:text-white">
                    {selectedModel.name}
                  </h2>
                  {selectedModel.description && (
                    <p className="text-xs sm:text-sm leading-relaxed text-neutral-600 dark:text-neutral-400 mt-2 max-w-lg">
                      {selectedModel.description}
                    </p>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedModel(null)}
                  aria-label="Close modal"
                  className="p-1.5 rounded-md border border-transparent hover:border-neutral-200 dark:hover:border-white/10 hover:bg-neutral-100 dark:hover:bg-white/[0.06] text-neutral-500 hover:text-neutral-950 dark:hover:text-white cursor-pointer"
                >
                  <X size={16} />
                </button>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 border border-neutral-200 dark:border-white/10 rounded-lg overflow-hidden bg-neutral-200 dark:bg-white/10 gap-px mb-5">
                {[
                  { label: "Intelligence", value: selectedModel.intelligenceIndex != null ? formatScore(selectedModel.intelligenceIndex) : "--" },
                  { label: "Briefcase Elo", value: selectedModel.briefcaseElo != null ? formatInteger(selectedModel.briefcaseElo) : "--" },
                  { label: "Cost / task", value: formatTaskCost(selectedModel.costPerTask) },
                  {
                    label: "Time / task",
                    value: selectedModel.timePerTaskMinutes != null ? `${formatTime(selectedModel.timePerTaskMinutes)}m` : "--",
                  },
                ].map((metric) => (
                  <div key={metric.label} className="p-3 bg-neutral-50/70 dark:bg-[#191919]">
                    <span className="text-[11px] text-neutral-500 dark:text-neutral-400">{metric.label}</span>
                    <p className="text-lg font-semibold font-mono text-neutral-950 dark:text-white tabular-nums mt-0.5">
                      {metric.value}
                    </p>
                  </div>
                ))}
              </div>

              <div className="flex flex-col gap-2.5 mb-5">
                <span className="text-xs font-semibold text-neutral-950 dark:text-white">
                  Verified benchmarks
                </span>
                <div className="grid grid-cols-2 border border-neutral-200 dark:border-white/10 rounded-lg overflow-hidden bg-neutral-200 dark:bg-white/10 gap-px text-xs">
                  {[
                    { label: "Accuracy", value: selectedModel.accuracy != null ? `${formatScore(selectedModel.accuracy)}%` : "--" },
                    { label: "Non-hallucination", value: selectedModel.nonHallucination != null ? `${formatScore(selectedModel.nonHallucination)}%` : "--" },
                    { label: "FrontierCode 2.0", value: selectedModel.frontierCode != null ? `${formatScore(selectedModel.frontierCode)}%` : "--" },
                    { label: "Terminal-Bench 4.0", value: selectedModel.terminalBench4 != null ? `${formatScore(selectedModel.terminalBench4)}%` : "--" },
                    {
                      label: "First token",
                      value: formatMetric(selectedModel, "timeToFirstAnswerToken"),
                    },
                    { label: "Context window", value: selectedModel.contextWindow },
                  ].map((item) => (
                    <div
                      key={item.label}
                      className="p-3 bg-white dark:bg-[#121212] flex items-center justify-between gap-2"
                    >
                      <span className="text-neutral-500 dark:text-neutral-400">{item.label}</span>
                      <span className="font-mono font-medium text-neutral-950 dark:text-white tabular-nums">
                        {item.value}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="flex items-center justify-end gap-2.5 pt-4 border-t border-neutral-200 dark:border-white/10 flex-wrap">
                {onSelectEntryByName && (
                  <button
                    type="button"
                    onClick={() => {
                      onSelectEntryByName(selectedModel.name);
                      setSelectedModel(null);
                    }}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-md text-xs font-medium border border-neutral-300 dark:border-white/15 bg-white dark:bg-[#121212] hover:bg-neutral-50 dark:hover:bg-white/[0.06] text-neutral-800 dark:text-neutral-200 transition-colors cursor-pointer"
                  >
                    <Layers size={13} />
                    <span>Explore in catalog</span>
                  </button>
                )}
                <a
                  href={selectedModel.modelUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-md text-xs font-semibold bg-neutral-950 hover:bg-neutral-800 text-white dark:bg-white dark:hover:bg-neutral-200 dark:text-neutral-950 transition-colors"
                >
                  <span>View on Artificial Analysis</span>
                  <ExternalLink size={12} />
                </a>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

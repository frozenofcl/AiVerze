import React, { memo, useMemo } from "react";
import { Star, Layers, Box, Database, Server, LayoutGrid, Bot, Bookmark, RotateCcw, Building2 } from "lucide-react";
import type { Entry, TypeFilter, TaskFilter } from "../../types";

interface SidebarProps {
  entries: Entry[];
  currentFilter: TypeFilter;
  currentTask: TaskFilter;
  typeFilters: string[];
  taskFilters: string[];
  popularOnly: boolean;
  filteredCount: number;
  onTypeFilter: (f: TypeFilter) => void;
  onTaskFilter: (f: TaskFilter) => void;
  onPopularToggle: () => void;
  savedOnly?: boolean;
  savedCount?: number;
  onSavedToggle?: () => void;
  onResetFilters?: () => void;
  catalogDisplayMode?: "assets" | "ecosystems";
  onSelectDisplayMode?: (mode: "assets" | "ecosystems") => void;
  ecosystemsCount?: number;
}

const TYPE_ICONS: Record<string, React.ReactNode> = {
  All: <LayoutGrid size={13} />,
  AI: <Bot size={13} />,
  Framework: <Layers size={13} />,
  Dataset: <Database size={13} />,
  Platform: <Server size={13} />,
  Model: <Box size={13} />,
};

export const Sidebar = memo(function Sidebar({
  entries,
  currentFilter,
  currentTask,
  typeFilters,
  taskFilters,
  popularOnly,
  filteredCount,
  onTypeFilter,
  onTaskFilter,
  onPopularToggle,
  savedOnly,
  savedCount = 0,
  onSavedToggle,
  onResetFilters,
  catalogDisplayMode = "assets",
  onSelectDisplayMode,
  ecosystemsCount = 227,
}: SidebarProps) {
  const { typeCounts, taskCounts, popularCount } = useMemo(() => {
    const byType: Record<string, number> = {};
    const byTask: Record<string, number> = {};
    let popular = 0;
    for (const e of entries) {
      byType[e.type] = (byType[e.type] ?? 0) + 1;
      byTask[e.task] = (byTask[e.task] ?? 0) + 1;
      if (e.popular) popular++;
    }
    const typeCounts = typeFilters.reduce<Record<string, number>>((acc, f) => {
      acc[f] = f === "All" ? entries.length : byType[f] ?? 0;
      return acc;
    }, {});
    const taskCounts = taskFilters.reduce<Record<string, number>>((acc, f) => {
      acc[f] = f === "All Tasks" ? entries.length : byTask[f] ?? 0;
      return acc;
    }, {});
    return { typeCounts, taskCounts, popularCount: popular };
  }, [entries, typeFilters, taskFilters]);

  const hasActiveFilters =
    currentFilter !== "All" ||
    currentTask !== "All Tasks" ||
    popularOnly ||
    !!savedOnly;

  const handleReset = () => {
    if (onResetFilters) {
      onResetFilters();
    } else {
      onTypeFilter("All");
      onTaskFilter("All Tasks");
      if (popularOnly) onPopularToggle();
      if (savedOnly && onSavedToggle) onSavedToggle();
    }
  };

  const rowClass = (active: boolean) =>
    `w-full flex items-center justify-between px-2.5 py-1.5 rounded-md text-xs transition-colors cursor-pointer ${
      active
        ? "bg-neutral-950 text-white dark:bg-white dark:text-neutral-950 font-semibold"
        : "text-neutral-600 dark:text-neutral-400 hover:bg-neutral-100 dark:hover:bg-white/[0.06] hover:text-neutral-950 dark:hover:text-white font-medium"
    }`;

  const countClass = (active: boolean) =>
    `text-[11px] font-mono tabular-nums shrink-0 ${
      active ? "text-neutral-300 dark:text-neutral-600" : "text-neutral-400 dark:text-neutral-500"
    }`;

  return (
    <aside className="w-full flex flex-col gap-4 text-left">
      <div className="rounded-lg border border-neutral-200 dark:border-white/10 bg-white dark:bg-[#121212] p-4 space-y-5">
        {/* Header */}
        <div className="flex items-center justify-between pb-3 border-b border-neutral-200 dark:border-white/[0.08]">
          <span className="text-xs font-semibold text-neutral-950 dark:text-white">
            Filters
          </span>
          {hasActiveFilters && (
            <button
              type="button"
              onClick={handleReset}
              className="text-[11px] font-medium text-neutral-600 dark:text-neutral-400 hover:text-neutral-950 dark:hover:text-white hover:underline underline-offset-2 flex items-center gap-1 cursor-pointer transition-colors"
            >
              <RotateCcw size={10} />
              <span>Reset</span>
            </button>
          )}
        </div>

        {/* Explorer View */}
        {onSelectDisplayMode && (
          <div className="space-y-1 pb-4 border-b border-neutral-100 dark:border-white/[0.08]">
            <p className="text-[11px] font-medium text-neutral-500 dark:text-neutral-400 mb-2 px-1">
              View
            </p>
            <button
              type="button"
              onClick={() => onSelectDisplayMode("assets")}
              className={rowClass(catalogDisplayMode === "assets")}
            >
              <span className="flex items-center gap-2">
                <Box size={13} className="opacity-80" />
                <span>All resources</span>
              </span>
              <span className={countClass(catalogDisplayMode === "assets")}>
                {entries.length}
              </span>
            </button>

            <button
              type="button"
              onClick={() => onSelectDisplayMode("ecosystems")}
              className={rowClass(catalogDisplayMode === "ecosystems")}
            >
              <span className="flex items-center gap-2">
                <Building2 size={13} className="opacity-80" />
                <span>AI labs</span>
              </span>
              <span className={countClass(catalogDisplayMode === "ecosystems")}>
                {ecosystemsCount ?? 227}
              </span>
            </button>
          </div>
        )}

        {/* Collections */}
        <div>
          <p className="text-[11px] font-medium text-neutral-500 dark:text-neutral-400 mb-2 px-1">
            Collections
          </p>
          <div className="space-y-1">
            {onSavedToggle && (
              <button
                type="button"
                onClick={onSavedToggle}
                className={rowClass(Boolean(savedOnly))}
              >
                <span className="flex items-center gap-2">
                  <Bookmark size={13} className={savedOnly ? "fill-current" : "opacity-75"} />
                  <span>Bookmarks</span>
                </span>
                <span className={countClass(Boolean(savedOnly))}>
                  {savedCount}
                </span>
              </button>
            )}

            <button
              type="button"
              onClick={onPopularToggle}
              className={rowClass(popularOnly)}
            >
              <span className="flex items-center gap-2">
                <Star size={13} className={popularOnly ? "fill-amber-400 text-amber-400" : "opacity-75"} />
                <span>Featured</span>
              </span>
              <span className={countClass(popularOnly)}>
                {popularCount}
              </span>
            </button>
          </div>
        </div>

        {/* Category */}
        <div>
          <p className="text-[11px] font-medium text-neutral-500 dark:text-neutral-400 mb-2 px-1">
            Category
          </p>
          <div className="space-y-1">
            {typeFilters.map((f) => {
              const isSelected = currentFilter === f;
              return (
                <button
                  key={f}
                  type="button"
                  onClick={() => onTypeFilter(f as TypeFilter)}
                  className={rowClass(isSelected)}
                >
                  <span className="flex items-center gap-2">
                    <span className="opacity-80">
                      {TYPE_ICONS[f] ?? <Box size={13} />}
                    </span>
                    <span>{f === "All" ? "All categories" : f}</span>
                  </span>
                  <span className={countClass(isSelected)}>
                    {typeCounts[f]}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Domain / Task */}
        <div>
          <p className="text-[11px] font-medium text-neutral-500 dark:text-neutral-400 mb-2 px-1">
            Domain / task
          </p>
          <div className="space-y-1 max-h-60 overflow-y-auto pr-1">
            {taskFilters.map((f) => {
              const isSelected = currentTask === f;
              return (
                <button
                  key={f}
                  type="button"
                  onClick={() => onTaskFilter(f as TaskFilter)}
                  className={rowClass(isSelected)}
                >
                  <span className="truncate pr-2">{f}</span>
                  <span className={countClass(isSelected)}>
                    {taskCounts[f]}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Footer */}
        <div className="pt-3 border-t border-neutral-100 dark:border-white/[0.08] text-[11px] text-neutral-500 dark:text-neutral-400 flex items-center justify-between px-1">
          <span>Matching</span>
          <span className="font-semibold font-mono text-neutral-950 dark:text-white tabular-nums">
            {filteredCount} / {entries.length}
          </span>
        </div>
      </div>
    </aside>
  );
});

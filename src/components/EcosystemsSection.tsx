import React, { useState, useMemo, useRef } from "react";
import {
  RotateCcw,
  ChevronLeft,
  ChevronRight,
  List,
  LayoutGrid,
  Layers,
  Crown,
  Globe,
  Zap,
  Wrench,
  Palette,
  GraduationCap,
  ChevronsUpDown,
  ChevronDown,
  ChevronUp,
} from "lucide-react";
import type { Entry, EntryRatingSummary } from "../types";
import {
  groupEntriesByEcosystem,
  type EcosystemGroup,
  ECOSYSTEM_TIERS,
} from "../lib/ecosystems";
import { EcosystemCard } from "./EcosystemCard";
import { EcosystemDeepDive } from "./EcosystemDeepDive";

const TIER_ICONS: Record<string, React.ComponentType<{ size?: number; className?: string }>> = {
  Crown,
  Globe,
  Zap,
  Wrench,
  Palette,
  GraduationCap,
};

type FilterFocusType = "All" | "Frontier" | "Open" | "Multi";

interface EcosystemsSectionProps {
  entries: Entry[];
  onSelectEntry: (entry: Entry) => void;
  bookmarks: string[];
  onToggleBookmark: (name: string) => void;
  ratingSummaries: Record<string, EntryRatingSummary>;
  selectedEcosystemId?: string | null;
  onSelectEcosystem?: (eco: EcosystemGroup) => void;
  onClearSelectedEcosystem?: () => void;
  searchQuery?: string;
  onSearchQueryChange?: (q: string) => void;
}

export const EcosystemsSection: React.FC<EcosystemsSectionProps> = ({
  entries,
  onSelectEntry,
  bookmarks,
  onToggleBookmark,
  ratingSummaries,
  selectedEcosystemId,
  onSelectEcosystem,
  onClearSelectedEcosystem,
  searchQuery: propSearchQuery,
  onSearchQueryChange,
}) => {
  const [internalSearchQuery, setInternalSearchQuery] = useState("");
  const searchQuery = propSearchQuery !== undefined ? propSearchQuery : internalSearchQuery;
  const setSearchQuery = onSearchQueryChange || setInternalSearchQuery;
  const [internalActiveEcosystem, setInternalActiveEcosystem] = useState<EcosystemGroup | null>(null);
  const [filterFocus, setFilterFocus] = useState<FilterFocusType>("All");
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(12);
  const [viewMode, setViewMode] = useState<"tiers" | "grid" | "list">("tiers");

  const [expandedTiers, setExpandedTiers] = useState<Set<string>>(() => {
    return new Set(ECOSYSTEM_TIERS.map((t) => t.id));
  });

  const sectionRef = useRef<HTMLDivElement>(null);

  const allEcosystems = useMemo(() => {
    return groupEntriesByEcosystem(entries);
  }, [entries]);

  const activeEcosystem = useMemo(() => {
    if (internalActiveEcosystem) return internalActiveEcosystem;
    if (selectedEcosystemId) {
      const target = selectedEcosystemId.trim().toLowerCase();
      const targetSlug = target.replace(/[^a-z0-9]+/g, "-");
      return (
        allEcosystems.find(
          (eco) =>
            eco.id === targetSlug ||
            eco.name.toLowerCase() === target ||
            eco.normalizedOrg.toLowerCase() === target ||
            eco.name.toLowerCase().replace(/[^a-z0-9]+/g, "-") === targetSlug
        ) || null
      );
    }
    return null;
  }, [internalActiveEcosystem, selectedEcosystemId, allEcosystems]);

  const handleFilterFocus = (focus: FilterFocusType) => {
    setFilterFocus(focus);
    setCurrentPage(1);
  };

  const filteredEcosystems = useMemo(() => {
    let result = allEcosystems;

    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      result = result.filter(
        (eco) =>
          eco.name.toLowerCase().includes(q) ||
          eco.description.toLowerCase().includes(q) ||
          eco.domain.toLowerCase().includes(q) ||
          eco.entries.some((e) => e.name.toLowerCase().includes(q) || e.task.toLowerCase().includes(q))
      );
    }

    if (filterFocus === "Frontier") {
      result = result.filter((eco) =>
        ["OpenAI", "Google DeepMind", "Anthropic", "xAI"].includes(eco.name)
      );
    } else if (filterFocus === "Open") {
      result = result.filter(
        (eco) =>
          ["Meta AI", "DeepSeek AI", "Mistral AI", "Alibaba (Qwen)", "Hugging Face"].includes(eco.name) ||
          eco.licenses.some((l) => l.toLowerCase().includes("mit") || l.toLowerCase().includes("apache"))
      );
    } else if (filterFocus === "Multi") {
      result = result.filter((eco) => eco.totalCount >= 5);
    }

    return result;
  }, [allEcosystems, searchQuery, filterFocus]);

  const tieredEcosystems = useMemo(() => {
    const assignedIds = new Set<string>();
    const tiersWithLabs = ECOSYSTEM_TIERS.map((tier) => {
      const matchingLabs = filteredEcosystems.filter((eco) => {
        return tier.labs.some(
          (labName) =>
            eco.name.toLowerCase() === labName.toLowerCase() ||
            eco.normalizedOrg.toLowerCase() === labName.toLowerCase() ||
            eco.id === labName.toLowerCase().replace(/[^a-z0-9]+/g, "-")
        );
      });
      matchingLabs.forEach((l) => assignedIds.add(l.id));
      const totalAssets = matchingLabs.reduce((sum, l) => sum + l.totalCount, 0);
      return {
        ...tier,
        ecosystems: matchingLabs,
        totalAssets,
      };
    }).filter((tier) => tier.ecosystems.length > 0);

    const unassigned = filteredEcosystems.filter((eco) => !assignedIds.has(eco.id));
    if (unassigned.length > 0) {
      tiersWithLabs.push({
        id: "other",
        name: "Specialized & Emerging AI Laboratories",
        shortTitle: "Specialized Labs",
        description: "Independent research teams, application builders, and specialized model architectures.",
        badge: "Specialized Labs",
        iconName: "Zap",
        labs: unassigned.map((e) => e.name),
        ecosystems: unassigned,
        totalAssets: unassigned.reduce((sum, l) => sum + l.totalCount, 0),
      });
    }

    return tiersWithLabs;
  }, [filteredEcosystems]);

  const isTierExpanded = (tierId: string) => {
    if (searchQuery.trim().length > 0) return true;
    return expandedTiers.has(tierId);
  };

  const allTiersExpanded = tieredEcosystems.length > 0 && tieredEcosystems.every((t) => isTierExpanded(t.id));

  const toggleAllTiers = () => {
    if (allTiersExpanded) {
      setExpandedTiers(new Set());
    } else {
      setExpandedTiers(new Set(tieredEcosystems.map((t) => t.id)));
    }
  };

  const toggleTier = (tierId: string) => {
    setExpandedTiers((prev) => {
      const next = new Set(prev);
      if (next.has(tierId)) {
        next.delete(tierId);
      } else {
        next.add(tierId);
      }
      return next;
    });
  };

  const totalPages = Math.max(1, Math.ceil(filteredEcosystems.length / pageSize));

  const paginatedEcosystems = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return filteredEcosystems.slice(start, start + pageSize);
  }, [filteredEcosystems, currentPage, pageSize]);

  const handlePageChange = (newPage: number) => {
    const page = Math.max(1, Math.min(newPage, totalPages));
    setCurrentPage(page);
    sectionRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const getVisiblePages = (current: number, total: number) => {
    if (total <= 7) {
      return Array.from({ length: total }, (_, i) => i + 1);
    }
    if (current <= 4) {
      return [1, 2, 3, 4, 5, "...", total];
    }
    if (current >= total - 3) {
      return [1, "...", total - 4, total - 3, total - 2, total - 1, total];
    }
    return [1, "...", current - 1, current, current + 1, "...", total];
  };

  const visiblePages = getVisiblePages(currentPage, totalPages);

  const openEcosystem = (eco: EcosystemGroup) => {
    if (onSelectEcosystem) {
      onSelectEcosystem(eco);
    } else {
      setInternalActiveEcosystem(eco);
    }
  };

  if (activeEcosystem) {
    return (
      <EcosystemDeepDive
        ecosystem={activeEcosystem}
        onBack={() => {
          setInternalActiveEcosystem(null);
          onClearSelectedEcosystem?.();
        }}
        onSelectEntry={(entryName) => {
          const found = entries.find((e) => e.name === entryName);
          if (found) onSelectEntry(found);
        }}
        bookmarks={bookmarks}
        onToggleBookmark={onToggleBookmark}
        ratingSummaries={ratingSummaries}
      />
    );
  }

  return (
    <div ref={sectionRef} className="flex flex-col gap-6 w-full text-left animate-[fadeUp_0.2s_ease-out] scroll-mt-24">
      {/* Filter & View Toolbar */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3.5 pb-4 border-b border-neutral-200 dark:border-white/10">
        <div className="flex items-center gap-1.5 flex-wrap">
          {[
            { id: "All" as const, label: "All labs" },
            { id: "Frontier" as const, label: "Frontier labs" },
            { id: "Open" as const, label: "Open weights" },
            { id: "Multi" as const, label: "5+ resources" },
          ].map((pill) => {
            const isSelected = filterFocus === pill.id;
            return (
              <button
                key={pill.id}
                type="button"
                onClick={() => handleFilterFocus(pill.id)}
                className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors cursor-pointer whitespace-nowrap border ${
                  isSelected
                    ? "bg-neutral-950 text-white border-neutral-950 dark:bg-white dark:text-neutral-950 dark:border-white font-semibold"
                    : "border-neutral-200 dark:border-white/10 bg-white dark:bg-[#121212] text-neutral-600 dark:text-neutral-400 hover:text-neutral-950 dark:hover:text-white hover:border-neutral-400 dark:hover:border-white/25"
                }`}
              >
                {pill.label}
              </button>
            );
          })}
        </div>

        <div className="flex items-center justify-between sm:justify-end gap-2.5 w-full lg:w-auto flex-wrap">
          {viewMode === "tiers" && (
            <button
              type="button"
              onClick={toggleAllTiers}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium border border-neutral-300 dark:border-white/15 bg-white dark:bg-[#121212] text-neutral-800 dark:text-neutral-200 hover:bg-neutral-50 dark:hover:bg-white/[0.06] transition-colors cursor-pointer"
              title={allTiersExpanded ? "Collapse all tiers" : "Expand all tiers"}
            >
              <ChevronsUpDown size={12} className="opacity-70" />
              <span>{allTiersExpanded ? "Collapse all" : "Expand all"}</span>
            </button>
          )}

          <span className="text-[11px] font-mono text-neutral-500 dark:text-neutral-400 whitespace-nowrap hidden sm:inline tabular-nums">
            {filteredEcosystems.length === allEcosystems.length
              ? `${allEcosystems.length} labs`
              : `${filteredEcosystems.length} / ${allEcosystems.length} labs`}
          </span>

          <div className="flex items-center p-0.5 rounded-md bg-neutral-100 dark:bg-[#191919] border border-neutral-200 dark:border-white/10 shrink-0">
            {(
              [
                { id: "tiers", label: "Organized", icon: Layers, title: "Organized by tiers" },
                { id: "grid", label: "Grid", icon: LayoutGrid, title: "Grid view" },
                { id: "list", label: "List", icon: List, title: "List view" },
              ] as const
            ).map((mode) => {
              const ModeIcon = mode.icon;
              const active = viewMode === mode.id;
              return (
                <button
                  key={mode.id}
                  type="button"
                  onClick={() => setViewMode(mode.id)}
                  className={`flex items-center gap-1.5 px-2.5 py-1 rounded-[5px] text-xs font-medium transition-colors cursor-pointer ${
                    active
                      ? "bg-white dark:bg-[#121212] text-neutral-950 dark:text-white font-semibold"
                      : "text-neutral-500 hover:text-neutral-950 dark:hover:text-white"
                  }`}
                  title={mode.title}
                >
                  <ModeIcon size={13} />
                  <span className="hidden sm:inline">{mode.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Empty State */}
      {filteredEcosystems.length === 0 ? (
        <div className="p-12 text-center rounded-lg border border-dashed border-neutral-300 dark:border-white/15 bg-neutral-50/50 dark:bg-[#121212] flex flex-col items-center justify-center my-4">
          <p className="text-base font-semibold text-neutral-950 dark:text-white mb-1.5">
            No AI labs matched your search
          </p>
          <p className="text-xs text-neutral-500 dark:text-neutral-400 mb-5 max-w-sm">
            Try searching for another organization or resetting your filters.
          </p>
          <button
            type="button"
            onClick={() => {
              setSearchQuery("");
              setFilterFocus("All");
              setCurrentPage(1);
            }}
            className="px-4 py-2 rounded-md text-xs font-semibold bg-neutral-950 hover:bg-neutral-800 text-white dark:bg-white dark:hover:bg-neutral-200 dark:text-neutral-950 cursor-pointer transition-colors inline-flex items-center gap-1.5"
          >
            <RotateCcw size={12} />
            <span>Reset filters</span>
          </button>
        </div>
      ) : viewMode === "tiers" ? (
        <div className="flex flex-col gap-4 w-full">
          {tieredEcosystems.map((tier) => {
            const isExpanded = isTierExpanded(tier.id);
            const Icon = TIER_ICONS[tier.iconName] || Zap;

            return (
              <section
                key={tier.id}
                className="rounded-lg border border-neutral-200 dark:border-white/10 bg-white dark:bg-[#121212] overflow-hidden"
              >
                <button
                  type="button"
                  onClick={() => toggleTier(tier.id)}
                  aria-expanded={isExpanded}
                  className="w-full flex items-center justify-between p-4 sm:px-5 sm:py-4 hover:bg-neutral-50 dark:hover:bg-white/[0.03] transition-colors cursor-pointer text-left select-none"
                >
                  <div className="flex items-center gap-3 min-w-0 flex-1">
                    <div className="w-8 h-8 rounded-md bg-neutral-50 dark:bg-[#191919] text-neutral-700 dark:text-neutral-300 flex items-center justify-center shrink-0 border border-neutral-200 dark:border-white/10">
                      <Icon size={15} />
                    </div>

                    <div className="flex items-center gap-2.5 flex-wrap min-w-0">
                      <h3 className="font-semibold text-sm sm:text-base text-neutral-950 dark:text-white tracking-[-0.02em]">
                        {tier.name}
                      </h3>

                      <span className="text-[11px] font-mono text-neutral-500 dark:text-neutral-400 tabular-nums">
                        {tier.ecosystems.length} {tier.ecosystems.length === 1 ? "lab" : "labs"} · {tier.totalAssets} resources
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0 ml-2">
                    <span className="text-xs font-medium text-neutral-500 dark:text-neutral-400 hidden sm:inline">
                      {isExpanded ? "Collapse" : "Expand"}
                    </span>
                    {isExpanded ? (
                      <ChevronUp size={15} className="text-neutral-700 dark:text-neutral-300" />
                    ) : (
                      <ChevronDown size={15} className="text-neutral-500 dark:text-neutral-400" />
                    )}
                  </div>
                </button>

                {isExpanded && (
                  <div className="p-4 sm:p-5 border-t border-neutral-200 dark:border-white/[0.08] bg-neutral-50/50 dark:bg-[#0b0b0b] animate-[fadeIn_0.15s_ease-out]">
                    <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                      {tier.ecosystems.map((eco) => (
                        <EcosystemCard
                          key={eco.id}
                          ecosystem={eco}
                          onExplore={openEcosystem}
                          onSelectEntry={onSelectEntry}
                        />
                      ))}
                    </div>
                  </div>
                )}
              </section>
            );
          })}
        </div>
      ) : (
        <>
          <div className={viewMode === "list" ? "flex flex-col gap-3" : "grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4"}>
            {paginatedEcosystems.map((eco) => (
              <EcosystemCard
                key={eco.id}
                ecosystem={eco}
                onExplore={openEcosystem}
                onSelectEntry={onSelectEntry}
              />
            ))}
          </div>

          {totalPages > 1 && (
            <div className="flex flex-col sm:flex-row items-center justify-between gap-4 pt-6 mt-2 border-t border-neutral-200 dark:border-white/10">
              <div className="flex flex-wrap items-center gap-3 text-xs text-neutral-500 dark:text-neutral-400">
                <span className="tabular-nums">
                  Showing <strong className="text-neutral-950 dark:text-white font-semibold">{(currentPage - 1) * pageSize + 1}–{Math.min(currentPage * pageSize, filteredEcosystems.length)}</strong> of <strong className="text-neutral-950 dark:text-white font-semibold">{filteredEcosystems.length}</strong> labs <span className="opacity-75">(Page {currentPage} of {totalPages})</span>
                </span>
                <span aria-hidden="true" className="opacity-40">·</span>
                <div className="flex items-center gap-1">
                  <span className="text-[11px] mr-0.5">Per page:</span>
                  {[12, 24, 48].map((size) => (
                    <button
                      key={size}
                      type="button"
                      onClick={() => {
                        setPageSize(size);
                        setCurrentPage(1);
                      }}
                      className={`px-2 py-0.5 rounded-md text-[11px] font-mono transition-colors cursor-pointer ${
                        pageSize === size
                          ? "bg-neutral-950 text-white dark:bg-white dark:text-neutral-950 font-semibold"
                          : "text-neutral-500 hover:text-neutral-950 dark:hover:text-white hover:bg-neutral-100 dark:hover:bg-white/[0.06]"
                      }`}
                    >
                      {size}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => handlePageChange(currentPage - 1)}
                  disabled={currentPage === 1}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-md text-xs font-medium border border-neutral-300 dark:border-white/15 bg-white dark:bg-[#121212] text-neutral-800 dark:text-neutral-200 hover:bg-neutral-50 dark:hover:bg-white/[0.06] disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer transition-colors"
                >
                  <ChevronLeft size={13} />
                  <span>Previous</span>
                </button>

                <div className="flex items-center gap-1">
                  {visiblePages.map((page, idx) => {
                    if (page === "...") {
                      return (
                        <span key={`dots-${idx}`} className="px-1.5 text-xs text-neutral-400 select-none">
                          …
                        </span>
                      );
                    }
                    const pageNum = page as number;
                    const isCurrent = pageNum === currentPage;
                    return (
                      <button
                        key={pageNum}
                        type="button"
                        onClick={() => handlePageChange(pageNum)}
                        className={`min-w-8 h-8 flex items-center justify-center rounded-md text-xs font-mono transition-colors cursor-pointer ${
                          isCurrent
                            ? "bg-neutral-950 text-white dark:bg-white dark:text-neutral-950 font-semibold"
                            : "border border-neutral-200 dark:border-white/10 bg-white dark:bg-[#121212] text-neutral-700 dark:text-neutral-300 hover:bg-neutral-50 dark:hover:bg-white/[0.06]"
                        }`}
                      >
                        {pageNum}
                      </button>
                    );
                  })}
                </div>

                <button
                  type="button"
                  onClick={() => handlePageChange(currentPage + 1)}
                  disabled={currentPage === totalPages}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-md text-xs font-medium border border-neutral-300 dark:border-white/15 bg-white dark:bg-[#121212] text-neutral-800 dark:text-neutral-200 hover:bg-neutral-50 dark:hover:bg-white/[0.06] disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer transition-colors"
                >
                  <span>Next</span>
                  <ChevronRight size={13} />
                </button>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
};

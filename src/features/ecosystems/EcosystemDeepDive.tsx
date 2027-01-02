import { EntryLogo, EcosystemLogo } from "../../shared/ui/EcosystemLogo";
import React, { useState, useMemo } from "react";
import {
  ArrowLeft,
  ExternalLink,
  Sparkles,
  Box,
  Layers,
  Database,
  Server,
  Bot,
  Star,
  Bookmark,
  ArrowRight,
  ChevronDown,
  ChevronUp,
  ChevronsUpDown,
  LayoutGrid,
  List,
} from "lucide-react";
import type { EntryRatingSummary } from "../../types";
import {
  type EcosystemGroup,
  groupEcosystemEntriesIntoFamilies,
  type ModelFamilyGroup,
} from "./ecosystems";
import { LabLogo } from "../../shared/ui/LabLogo";
import { EntryCard } from "../catalog/EntryCard";

interface EcosystemDeepDiveProps {
  ecosystem: EcosystemGroup;
  onBack: () => void;
  onSelectEntry: (name: string) => void;
  bookmarks: string[];
  onToggleBookmark: (name: string) => void;
  ratingSummaries: Record<string, EntryRatingSummary>;
}

export const EcosystemDeepDive: React.FC<EcosystemDeepDiveProps> = ({
  ecosystem,
  onBack,
  onSelectEntry,
  bookmarks,
  onToggleBookmark,
  ratingSummaries,
}) => {
  const [selectedType, setSelectedType] = useState<string>("All");
  const [selectedFamilyFilter, setSelectedFamilyFilter] = useState<string>("All");
  const [viewMode, setViewMode] = useState<"grid" | "list">("grid");

  const filteredEntries = useMemo(() => {
    if (selectedType === "All") return ecosystem.entries;
    return ecosystem.entries.filter((e) => e.type === selectedType);
  }, [ecosystem.entries, selectedType]);

  const allFamilies: ModelFamilyGroup[] = useMemo(() => {
    return groupEcosystemEntriesIntoFamilies(filteredEntries, ecosystem.name);
  }, [filteredEntries, ecosystem.name]);

  const families: ModelFamilyGroup[] = useMemo(() => {
    if (selectedFamilyFilter === "All") return allFamilies;
    return allFamilies.filter((f) => f.id === selectedFamilyFilter);
  }, [allFamilies, selectedFamilyFilter]);

  const [collapsedFamilies, setCollapsedFamilies] = useState<Set<string>>(() => new Set());
  const expandedFamilies = useMemo(
    () => new Set(allFamilies.map((f) => f.id).filter((id) => !collapsedFamilies.has(id))),
    [allFamilies, collapsedFamilies]
  );

  const allExpanded = families.length > 0 && families.every((f) => expandedFamilies.has(f.id));

  const toggleAllFamilies = () => {
    if (allExpanded) {
      setCollapsedFamilies(new Set(allFamilies.map((f) => f.id)));
    } else {
      setCollapsedFamilies(new Set());
    }
  };

  const toggleFamily = (familyId: string) => {
    setCollapsedFamilies((prev) => {
      const next = new Set(prev);
      if (next.has(familyId)) {
        next.delete(familyId);
      } else {
        next.add(familyId);
      }
      return next;
    });
  };

  const typeFilterOptions = [
    { id: "All", label: "All resources", count: ecosystem.totalCount, icon: Sparkles },
    ...(ecosystem.modelsCount > 0 ? [{ id: "Model", label: "Models", count: ecosystem.modelsCount, icon: Box }] : []),
    ...(ecosystem.frameworksCount > 0 ? [{ id: "Framework", label: "Frameworks", count: ecosystem.frameworksCount, icon: Layers }] : []),
    ...(ecosystem.datasetsCount > 0 ? [{ id: "Dataset", label: "Datasets", count: ecosystem.datasetsCount, icon: Database }] : []),
    ...(ecosystem.platformsCount > 0 ? [{ id: "Platform", label: "Platforms", count: ecosystem.platformsCount, icon: Server }] : []),
    ...(ecosystem.appsCount > 0 ? [{ id: "AI", label: "Applications", count: ecosystem.appsCount, icon: Bot }] : []),
  ];

  return (
    <div className="flex flex-col gap-6 w-full animate-[fadeUp_0.2s_ease-out] text-left">
      {/* Breadcrumb & Back */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-neutral-200 dark:border-white/10">
        <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-xs text-neutral-500 dark:text-neutral-400">
          <button
            type="button"
            onClick={onBack}
            className="hover:text-neutral-950 dark:hover:text-white hover:underline underline-offset-2 cursor-pointer transition-colors"
          >
            AI labs
          </button>
          <span aria-hidden="true" className="text-neutral-300 dark:text-neutral-700">/</span>
          <span className="font-medium text-neutral-900 dark:text-neutral-200">
            {ecosystem.name}
          </span>
        </nav>

        <button
          type="button"
          onClick={onBack}
          className="self-start sm:self-auto inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium border border-neutral-300 dark:border-white/15 bg-white dark:bg-[#121212] text-neutral-800 dark:text-neutral-200 hover:bg-neutral-50 dark:hover:bg-white/[0.06] transition-colors cursor-pointer"
        >
          <ArrowLeft size={13} />
          <span>Back to all labs</span>
        </button>
      </div>

      {/* Lab Header Banner */}
      <header className="p-5 sm:p-6 rounded-lg border border-neutral-200 dark:border-white/10 bg-white dark:bg-[#121212]">
        <div className="flex flex-col md:flex-row md:items-start justify-between gap-5">
          <div className="flex items-start gap-4 min-w-0">
            <EcosystemLogo
              name={ecosystem.name}
              website={ecosystem.website}
              size={48}
              className="rounded-lg shrink-0"
            />
            <div className="min-w-0">
              <div className="flex items-center gap-2.5 flex-wrap">
                <h2 className="text-2xl sm:text-3xl font-semibold tracking-[-0.03em] text-neutral-950 dark:text-white truncate">
                  {ecosystem.name}
                </h2>
                <span className="px-2 py-0.5 rounded-md text-xs font-mono border border-neutral-200 dark:border-white/10 bg-neutral-50 dark:bg-[#191919] text-neutral-600 dark:text-neutral-300 tabular-nums">
                  {ecosystem.totalCount} resources
                </span>
                {ecosystem.website && (
                  <a
                    href={ecosystem.website}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-xs text-neutral-700 dark:text-neutral-300 hover:text-neutral-950 dark:hover:text-white underline underline-offset-4 font-medium"
                  >
                    <span>Website</span>
                    <ExternalLink size={11} className="opacity-70" />
                  </a>
                )}
              </div>
              <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-1">
                {ecosystem.domain}
              </p>
              <p className="text-sm leading-relaxed text-neutral-600 dark:text-neutral-300 mt-3 max-w-3xl">
                {ecosystem.description}
              </p>
            </div>
          </div>

          <div className="flex flex-row md:flex-col items-center md:items-end gap-2 shrink-0 pt-3 md:pt-0 border-t md:border-t-0 border-neutral-100 dark:border-white/[0.08]">
            <span className="text-[11px] font-medium text-neutral-500 dark:text-neutral-400">
              Licenses
            </span>
            <div className="flex flex-wrap md:justify-end gap-1">
              {ecosystem.licenses.map((lic) => (
                <span
                  key={lic}
                  className="px-2 py-0.5 rounded-md text-[10px] font-mono bg-neutral-50 dark:bg-[#191919] text-neutral-600 dark:text-neutral-300 border border-neutral-200 dark:border-white/10"
                >
                  {lic}
                </span>
              ))}
            </div>
          </div>
        </div>
      </header>

      {/* Toolbar */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3.5 pb-1">
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar py-0.5">
          {typeFilterOptions.map((opt) => {
            const Icon = opt.icon;
            const isSelected = selectedType === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => {
                  setSelectedType(opt.id);
                  setSelectedFamilyFilter("All");
                }}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium transition-colors cursor-pointer whitespace-nowrap border ${
                  isSelected
                    ? "bg-neutral-950 text-white border-neutral-950 dark:bg-white dark:text-neutral-950 dark:border-white font-semibold"
                    : "border-neutral-200 dark:border-white/10 bg-white dark:bg-[#121212] text-neutral-600 dark:text-neutral-400 hover:text-neutral-950 dark:hover:text-white hover:border-neutral-400 dark:hover:border-white/25"
                }`}
              >
                <Icon size={12} className="opacity-80" />
                <span>{opt.label}</span>
                <span
                  className={`text-[10px] font-mono tabular-nums ${
                    isSelected ? "text-neutral-300 dark:text-neutral-600" : "text-neutral-400 dark:text-neutral-500"
                  }`}
                >
                  {opt.count}
                </span>
              </button>
            );
          })}
        </div>

        <div className="flex items-center justify-between lg:justify-end gap-2.5 shrink-0">
          <div className="flex items-center p-0.5 rounded-md bg-neutral-100 dark:bg-[#191919] border border-neutral-200 dark:border-white/10">
            <button
              type="button"
              onClick={() => setViewMode("grid")}
              className={`flex items-center gap-1.5 px-2.5 py-1 rounded-[5px] text-xs font-medium transition-colors cursor-pointer ${
                viewMode === "grid"
                  ? "bg-white dark:bg-[#121212] text-neutral-950 dark:text-white font-semibold"
                  : "text-neutral-500 hover:text-neutral-950 dark:hover:text-white"
              }`}
              title="Grid view"
            >
              <LayoutGrid size={13} />
              <span className="hidden sm:inline">Grid</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode("list")}
              className={`flex items-center gap-1.5 px-2.5 py-1 rounded-[5px] text-xs font-medium transition-colors cursor-pointer ${
                viewMode === "list"
                  ? "bg-white dark:bg-[#121212] text-neutral-950 dark:text-white font-semibold"
                  : "text-neutral-500 hover:text-neutral-950 dark:hover:text-white"
              }`}
              title="List view"
            >
              <List size={13} />
              <span className="hidden sm:inline">List</span>
            </button>
          </div>

          <span className="text-[11px] font-mono text-neutral-500 dark:text-neutral-400 whitespace-nowrap hidden sm:inline tabular-nums">
            {families.length} {families.length === 1 ? "family" : "families"} · {filteredEntries.length} items
          </span>

          <button
            type="button"
            onClick={toggleAllFamilies}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium border border-neutral-300 dark:border-white/15 bg-white dark:bg-[#121212] text-neutral-800 dark:text-neutral-200 hover:bg-neutral-50 dark:hover:bg-white/[0.06] transition-colors cursor-pointer"
          >
            <ChevronsUpDown size={12} className="opacity-70" />
            <span>{allExpanded ? "Collapse all" : "Expand all"}</span>
          </button>
        </div>
      </div>

      {/* Family filter strip */}
      {allFamilies.length > 1 && (
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1 text-xs">
          <span className="text-[11px] font-medium text-neutral-500 dark:text-neutral-400 shrink-0 mr-1">
            Series:
          </span>
          <button
            type="button"
            onClick={() => setSelectedFamilyFilter("All")}
            className={`px-2.5 py-1 rounded-md text-xs font-medium transition-colors cursor-pointer whitespace-nowrap border ${
              selectedFamilyFilter === "All"
                ? "bg-neutral-950 text-white border-neutral-950 dark:bg-white dark:text-neutral-950 dark:border-white font-semibold"
                : "border-neutral-200 dark:border-white/10 text-neutral-600 dark:text-neutral-400 hover:text-neutral-950 dark:hover:text-white"
            }`}
          >
            All ({allFamilies.length})
          </button>
          {allFamilies.map((fam) => {
            const active = selectedFamilyFilter === fam.id;
            return (
              <button
                key={fam.id}
                type="button"
                onClick={() => setSelectedFamilyFilter(fam.id)}
                className={`flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium transition-colors cursor-pointer whitespace-nowrap border ${
                  active
                    ? "bg-neutral-950 text-white border-neutral-950 dark:bg-white dark:text-neutral-950 dark:border-white font-semibold"
                    : "border-neutral-200 dark:border-white/10 text-neutral-600 dark:text-neutral-400 hover:text-neutral-950 dark:hover:text-white"
                }`}
              >
                <span
                  style={{ backgroundColor: fam.accentColor }}
                  className="w-1.5 h-1.5 rounded-full shrink-0"
                />
                <span>{fam.name}</span>
                <span className="opacity-60 font-mono tabular-nums">({fam.entries.length})</span>
              </button>
            );
          })}
        </div>
      )}

      {/* Family sections */}
      {filteredEntries.length === 0 ? (
        <div className="p-12 text-center rounded-lg border border-dashed border-neutral-300 dark:border-white/15 bg-neutral-50/50 dark:bg-[#121212]">
          <p className="text-sm font-medium text-neutral-600 dark:text-neutral-400">
            No resources found in this category for {ecosystem.name}.
          </p>
        </div>
      ) : (
        <div className="flex flex-col gap-5 w-full">
          {families.map((family) => {
            const isExpanded = expandedFamilies.has(family.id);

            return (
              <section
                key={family.id}
                className="rounded-lg border border-neutral-200 dark:border-white/10 bg-white dark:bg-[#121212] overflow-hidden"
              >
                <button
                  type="button"
                  onClick={() => toggleFamily(family.id)}
                  aria-expanded={isExpanded}
                  className={`w-full flex items-center justify-between p-4 sm:px-5 sm:py-3.5 transition-colors cursor-pointer select-none text-left bg-neutral-50/70 dark:bg-[#191919]/70 hover:bg-neutral-100/70 dark:hover:bg-white/[0.04] ${
                    isExpanded ? "border-b border-neutral-200 dark:border-white/[0.08]" : ""
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0 flex-1">
                    <span
                      style={{ backgroundColor: family.accentColor }}
                      className="w-1 h-5 rounded-full shrink-0"
                    />
                    <LabLogo creator={ecosystem.name} size={18} />
                    <div className="flex items-center gap-2.5 flex-wrap min-w-0">
                      <h3 className="font-semibold text-sm sm:text-base text-neutral-950 dark:text-white tracking-[-0.02em] truncate">
                        {family.name}
                      </h3>
                      <span className="text-[11px] font-mono text-neutral-500 dark:text-neutral-400 tabular-nums">
                        {family.entries.length} {family.entries.length === 1 ? "item" : "items"}
                      </span>
                      {family.subtitle && (
                        <span className="text-xs text-neutral-500 dark:text-neutral-400 hidden lg:inline truncate max-w-md">
                          · {family.subtitle}
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-3 shrink-0 ml-2">
                    {family.contextWindow && (
                      <span className="text-[11px] font-mono px-2 py-0.5 rounded-md bg-white dark:bg-[#121212] text-neutral-600 dark:text-neutral-300 border border-neutral-200 dark:border-white/10 hidden sm:inline">
                        {family.contextWindow}
                      </span>
                    )}
                    {family.highlightMetric && (
                      <span className="text-[11px] font-mono px-2 py-0.5 rounded-md bg-white dark:bg-[#121212] text-neutral-700 dark:text-neutral-300 border border-neutral-200 dark:border-white/10 hidden md:inline truncate max-w-[160px]">
                        {family.highlightMetric}
                      </span>
                    )}
                    <div className="flex items-center gap-1 text-xs font-medium text-neutral-500 dark:text-neutral-400">
                      <span className="hidden sm:inline">
                        {isExpanded ? "Collapse" : "Expand"}
                      </span>
                      {isExpanded ? (
                        <ChevronUp size={15} className="text-neutral-700 dark:text-neutral-300" />
                      ) : (
                        <ChevronDown size={15} className="text-neutral-500 dark:text-neutral-400" />
                      )}
                    </div>
                  </div>
                </button>

                {isExpanded && (
                  <div className="p-4 sm:p-5">
                    {viewMode === "grid" ? (
                      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                        {family.entries.map((entry, index) => (
                          <EntryCard
                            key={entry.name}
                            entry={entry}
                            entryName={entry.name}
                            onSelect={onSelectEntry}
                            index={index}
                            ratingSummary={ratingSummaries[entry.name]}
                            isBookmarked={bookmarks.includes(entry.name)}
                            onToggleBookmark={onToggleBookmark}
                          />
                        ))}
                      </div>
                    ) : (
                      <div className="border border-neutral-200 dark:border-white/10 rounded-lg overflow-hidden divide-y divide-neutral-200 dark:divide-white/[0.08]">
                        {family.entries.map((entry) => {
                          const entryRating = ratingSummaries[entry.name];
                          const isBookmarked = bookmarks.includes(entry.name);

                          return (
                            <div
                              key={entry.name}
                              onClick={() => onSelectEntry(entry.name)}
                              className="group flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 bg-white dark:bg-[#121212] hover:bg-neutral-50 dark:hover:bg-[#191919] transition-colors cursor-pointer"
                            >
                              <div className="flex items-start sm:items-center gap-3 min-w-0 flex-1">
                                <EntryLogo entry={entry} size={26} />
                                <div className="flex flex-col min-w-0 flex-1">
                                  <div className="flex items-center gap-2 flex-wrap mb-1">
                                    <span className="text-sm font-semibold text-neutral-950 dark:text-white group-hover:underline underline-offset-4 truncate">
                                      {entry.name}
                                    </span>
                                    <span className="text-[10px] font-medium px-2 py-0.5 rounded-md border border-neutral-200 dark:border-white/10 bg-neutral-50 dark:bg-[#191919] text-neutral-600 dark:text-neutral-300">
                                      {entry.task}
                                    </span>
                                    {entry.size && entry.size !== "N/A" && entry.size !== "Unknown" && (
                                      <span className="text-[10px] font-mono px-2 py-0.5 rounded-md border border-neutral-200 dark:border-white/10 text-neutral-500 dark:text-neutral-400">
                                        {entry.size}
                                      </span>
                                    )}
                                    <span className="text-[10px] font-mono text-neutral-500 dark:text-neutral-400">
                                      {entry.license}
                                    </span>
                                    {entry.popular && (
                                      <Star size={11} className="fill-amber-400 text-amber-400 shrink-0" />
                                    )}
                                  </div>
                                  <p className="text-xs text-neutral-600 dark:text-neutral-400 line-clamp-2 leading-relaxed">
                                    {entry.description || entry.summary}
                                  </p>
                                </div>
                              </div>

                              <div className="flex items-center justify-between sm:justify-end gap-3 shrink-0 pt-2 sm:pt-0 border-t sm:border-t-0 border-neutral-100 dark:border-white/[0.06] text-xs text-neutral-500 dark:text-neutral-400">
                                <div className="flex items-center gap-2 text-[11px] font-mono tabular-nums">
                                  {entryRating && entryRating.count > 0 ? (
                                    <div className="flex items-center gap-1 text-neutral-800 dark:text-neutral-200">
                                      <span className="font-semibold">{entryRating.average.toFixed(1)}</span>
                                      <Star size={11} className="fill-amber-400 text-amber-400" />
                                      <span className="text-neutral-400">({entryRating.count})</span>
                                    </div>
                                  ) : (
                                    <span>{entry.year}</span>
                                  )}
                                  {entry.benchmarks && entry.benchmarks !== "N/A" && (
                                    <span className="hidden md:inline-block max-w-[170px] truncate text-[10px] px-2 py-0.5 rounded-md bg-neutral-50 dark:bg-[#191919] text-neutral-600 dark:text-neutral-300 border border-neutral-200 dark:border-white/10">
                                      {entry.benchmarks.split(",")[0]}
                                    </span>
                                  )}
                                </div>

                                <div className="flex items-center gap-1.5">
                                  <button
                                    type="button"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      onToggleBookmark(entry.name);
                                    }}
                                    className={`p-1.5 rounded-md border transition-colors cursor-pointer ${
                                      isBookmarked
                                        ? "border-amber-500/35 bg-amber-500/10 text-amber-600 dark:text-amber-400"
                                        : "border-transparent text-neutral-400 hover:text-neutral-950 dark:hover:text-white hover:bg-neutral-100 dark:hover:bg-white/[0.08]"
                                    }`}
                                    aria-label={isBookmarked ? "Remove bookmark" : "Bookmark"}
                                  >
                                    <Bookmark size={13} className={isBookmarked ? "fill-current" : ""} />
                                  </button>

                                  <div className="flex items-center gap-1 text-xs font-medium text-neutral-900 dark:text-white">
                                    <span>View</span>
                                    <ArrowRight size={12} className="group-hover:translate-x-0.5 transition-transform" />
                                  </div>
                                </div>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                )}
              </section>
            );
          })}
        </div>
      )}
    </div>
  );
};

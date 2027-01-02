import { safeHttpUrl } from '../../shared/lib/safeHttpUrl';
import { EntryLogo } from "../../shared/ui/EcosystemLogo";
import React from "react";
import {
  ChevronLeft,
  ChevronRight,
  Download,
  Edit,
  ExternalLink,
  Eye,
  LayoutGrid,
  List,
  Search,
  Star,
  Trash2,
} from "lucide-react";
import type { Entry } from "../../types";
import { typeBadge, useTokens } from "../../shared/lib/theme";
import type { CatalogSortBy } from "./types";

interface AdminDirectorySectionProps {
  approvedEntries: Entry[];
  filteredApproved: Entry[];
  paginatedApproved: Entry[];
  typeCounts: Record<string, number>;
  taskCounts: [string, number][];
  featuredCount: number;
  catalogViewMode: "table" | "grid";
  onViewModeChange: (mode: "table" | "grid") => void;
  directorySearch: string;
  onSearchChange: (val: string) => void;
  directoryTypeFilter: string;
  onTypeFilterChange: (val: string) => void;
  directoryTaskFilter: string;
  onTaskFilterChange: (val: string) => void;
  directoryFeaturedOnly: boolean;
  onToggleFeaturedOnly: () => void;
  directorySortBy: CatalogSortBy;
  onSortByChange: (sort: CatalogSortBy) => void;
  directoryPage: number;
  directoryPageSize: number;
  totalPages: number;
  onPageChange: (page: number) => void;
  onPageSizeChange: (size: number) => void;
  actioningId: string | null;
  onViewEntry?: (entry: Entry) => void;
  onTogglePopular: (entry: Entry) => void;
  onEditEntry: (entry: Entry) => void;
  onDeleteEntry: (name: string) => void;
  onExportCatalog: () => void;
}

export const AdminDirectorySection: React.FC<AdminDirectorySectionProps> = ({
  approvedEntries,
  filteredApproved,
  paginatedApproved,
  typeCounts,
  taskCounts,
  featuredCount,
  catalogViewMode,
  onViewModeChange,
  directorySearch,
  onSearchChange,
  directoryTypeFilter,
  onTypeFilterChange,
  directoryTaskFilter,
  onTaskFilterChange,
  directoryFeaturedOnly,
  onToggleFeaturedOnly,
  directorySortBy,
  onSortByChange,
  directoryPage,
  directoryPageSize,
  totalPages,
  onPageChange,
  onPageSizeChange,
  actioningId,
  onViewEntry,
  onTogglePopular,
  onEditEntry,
  onDeleteEntry,
  onExportCatalog,
}) => {
  const t = useTokens();

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold tracking-[-0.02em] text-neutral-950 dark:text-white">
            Catalog directory
          </h2>
          <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-0.5">
            All {approvedEntries.length} verified models, frameworks, datasets, platforms, and AI apps in the live registry.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <div className="flex items-center border border-neutral-200 dark:border-white/10 rounded-md p-0.5 bg-neutral-100 dark:bg-[#191919]">
            <button
              type="button"
              onClick={() => onViewModeChange("table")}
              className={`px-2.5 py-1 rounded-[5px] text-xs font-medium inline-flex items-center gap-1 cursor-pointer transition-colors ${
                catalogViewMode === "table"
                  ? "bg-white dark:bg-[#121212] text-neutral-950 dark:text-white border border-neutral-200/80 dark:border-white/10 font-semibold"
                  : "text-neutral-500 dark:text-neutral-400 hover:text-neutral-950 dark:hover:text-white border border-transparent"
              }`}
            >
              <List size={13} />
              <span className="hidden sm:inline">Table</span>
            </button>
            <button
              type="button"
              onClick={() => onViewModeChange("grid")}
              className={`px-2.5 py-1 rounded-[5px] text-xs font-medium inline-flex items-center gap-1 cursor-pointer transition-colors ${
                catalogViewMode === "grid"
                  ? "bg-white dark:bg-[#121212] text-neutral-950 dark:text-white border border-neutral-200/80 dark:border-white/10 font-semibold"
                  : "text-neutral-500 dark:text-neutral-400 hover:text-neutral-950 dark:hover:text-white border border-transparent"
              }`}
            >
              <LayoutGrid size={13} />
              <span className="hidden sm:inline">Grid</span>
            </button>
          </div>
          <button
            type="button"
            onClick={onExportCatalog}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium border border-neutral-300 dark:border-white/15 bg-white dark:bg-[#121212] hover:bg-neutral-50 dark:hover:bg-white/[0.06] hover:border-neutral-400 dark:hover:border-white/25 text-neutral-800 dark:text-neutral-200 cursor-pointer transition-colors"
          >
            <Download size={13} />
            Export catalog
          </button>
        </div>
      </div>

      {/* Filters Bar */}
      <div className="p-3.5 rounded-lg border border-neutral-200 dark:border-white/10 bg-white dark:bg-[#121212] space-y-3">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="relative flex-1 max-w-md w-full">
            <Search
              size={14}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-neutral-400 dark:text-neutral-500"
            />
            <input
              type="text"
              value={directorySearch}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="Search active catalog by name, org, or task..."
              className="w-full pl-9 pr-3 py-1.5 rounded-md border border-neutral-300 dark:border-white/15 bg-white dark:bg-[#121212] text-xs text-neutral-950 dark:text-white placeholder:text-neutral-400 dark:placeholder:text-neutral-500 outline-none focus:border-neutral-500 focus:ring-2 focus:ring-neutral-500/15"
            />
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <select
              value={directoryTaskFilter}
              onChange={(e) => onTaskFilterChange(e.target.value)}
              className="px-3 py-1.5 rounded-md border border-neutral-300 dark:border-white/15 bg-white dark:bg-[#191919] text-xs font-medium text-neutral-800 dark:text-neutral-200 outline-none focus:border-neutral-500 cursor-pointer hover:border-neutral-400 dark:hover:border-white/25 transition-colors"
            >
              <option value="All Tasks">All tasks</option>
              {taskCounts.map(([taskName]) => (
                <option key={taskName} value={taskName}>
                  {taskName}
                </option>
              ))}
            </select>

            <select
              value={directorySortBy}
              onChange={(e) => onSortByChange(e.target.value as CatalogSortBy)}
              className="px-3 py-1.5 rounded-md border border-neutral-300 dark:border-white/15 bg-white dark:bg-[#191919] text-xs font-medium text-neutral-800 dark:text-neutral-200 outline-none focus:border-neutral-500 cursor-pointer hover:border-neutral-400 dark:hover:border-white/25 transition-colors"
            >
              <option value="recent">Sort: Default</option>
              <option value="name">Sort: Name A–Z</option>
              <option value="year">Sort: Release year</option>
            </select>

            <button
              type="button"
              onClick={onToggleFeaturedOnly}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium border transition-colors cursor-pointer ${
                directoryFeaturedOnly
                  ? "bg-neutral-950 text-white border-neutral-950 dark:bg-white dark:text-neutral-950 dark:border-white font-semibold"
                  : "border-neutral-300 dark:border-white/15 bg-white dark:bg-[#121212] text-neutral-700 dark:text-neutral-300 hover:bg-neutral-50 dark:hover:bg-white/[0.06]"
              }`}
            >
              <Star
                size={12}
                className={directoryFeaturedOnly ? "fill-amber-400 text-amber-400" : ""}
              />
              Featured ({featuredCount})
            </button>
          </div>
        </div>

        {/* Category Pills */}
        <div className="flex flex-wrap items-center gap-1.5 pt-2.5 border-t border-neutral-100 dark:border-white/[0.08]">
          <span className="text-[11px] font-medium text-neutral-500 dark:text-neutral-400 mr-1">Category</span>
          {(["All", "Model", "Framework", "Dataset", "Platform", "AI"] as const).map(
            (type) => {
              const isSelected = directoryTypeFilter === type;
              return (
                <button
                  key={type}
                  type="button"
                  onClick={() => onTypeFilterChange(type)}
                  className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] font-medium transition-colors cursor-pointer border ${
                    isSelected
                      ? "bg-neutral-950 text-white border-neutral-950 dark:bg-white dark:text-neutral-950 dark:border-white font-semibold"
                      : "bg-transparent text-neutral-600 dark:text-neutral-400 border-neutral-200 dark:border-white/10 hover:border-neutral-400 dark:hover:border-white/25 hover:text-neutral-950 dark:hover:text-white"
                  }`}
                >
                  <span>{type === "All" ? "All types" : type}</span>
                  {type !== "All" && (
                    <span
                      className={`text-[10px] font-mono tabular-nums ${
                        isSelected ? "text-neutral-300 dark:text-neutral-600" : "text-neutral-400 dark:text-neutral-500"
                      }`}
                    >
                      {typeCounts[type] || 0}
                    </span>
                  )}
                </button>
              );
            },
          )}
          <div className="ml-auto text-[11px] text-neutral-500 dark:text-neutral-400 tabular-nums">
            Showing{" "}
            <strong className="font-mono text-neutral-950 dark:text-white">
              {filteredApproved.length}
            </strong>{" "}
            of {approvedEntries.length}
          </div>
        </div>
      </div>

      {/* Grid or Table */}
      {catalogViewMode === "grid" ? (
        <div className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3.5">
            {paginatedApproved.map((entry) => (
              <div
                key={entry.name}
                className="p-4 rounded-lg border border-neutral-200 dark:border-white/10 bg-white dark:bg-[#121212] hover:border-neutral-400 dark:hover:border-white/25 hover:bg-neutral-50/40 dark:hover:bg-[#171717] transition-colors flex flex-col justify-between space-y-3"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span
                        className={`text-[10px] font-medium px-2 py-0.5 rounded-md border ${typeBadge(
                          entry.type,
                          t,
                        )}`}
                      >
                        {entry.type}
                      </span>
                      <span className="text-[11px] text-neutral-500 dark:text-neutral-400 truncate max-w-[140px]">
                        {entry.org || "Independent"}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => onTogglePopular(entry)}
                      className="p-1 rounded-md hover:bg-neutral-100 dark:hover:bg-white/[0.06] transition-colors cursor-pointer"
                      title={entry.popular ? "Featured (click to unfeature)" : "Feature"}
                    >
                      <Star
                        size={14}
                        className={
                          entry.popular
                            ? "fill-amber-400 text-amber-400"
                            : "text-neutral-400"
                        }
                      />
                    </button>
                  </div>
                  <button
                    type="button"
                    onClick={() => onViewEntry?.(entry)}
                    className="mt-2.5 inline-flex items-center gap-2 font-semibold text-sm text-neutral-950 dark:text-white hover:underline underline-offset-2 cursor-pointer text-left max-w-full"
                  >
                    <EntryLogo entry={entry} size={20} />
                    <span className="truncate">{entry.name}</span>
                  </button>
                  <p className="mt-1.5 text-xs text-neutral-500 dark:text-neutral-400 line-clamp-2 leading-relaxed">
                    {entry.summary || "No summary description provided."}
                  </p>
                </div>

                <div className="pt-2.5 border-t border-neutral-100 dark:border-white/[0.08] flex items-center justify-between text-[11px] text-neutral-500 dark:text-neutral-400">
                  <div className="flex items-center gap-2 truncate">
                    <span>{entry.task}</span>
                    <span>·</span>
                    <span className="truncate">{entry.license || "Open"}</span>
                  </div>
                  <div className="flex items-center gap-0.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => onViewEntry?.(entry)}
                      className="p-1.5 rounded-md hover:bg-neutral-100 dark:hover:bg-white/[0.06] text-neutral-500 hover:text-neutral-950 dark:hover:text-white cursor-pointer transition-colors"
                      title="View resource details"
                    >
                      <Eye size={13} />
                    </button>
                    {entry.url && (
                      <a
                        href={safeHttpUrl(entry.url) || undefined}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="p-1.5 rounded-md hover:bg-neutral-100 dark:hover:bg-white/[0.06] text-neutral-500 hover:text-neutral-950 dark:hover:text-white transition-colors"
                        title="Open documentation"
                      >
                        <ExternalLink size={13} />
                      </a>
                    )}
                    <button
                      type="button"
                      onClick={() => onEditEntry(entry)}
                      className="p-1.5 rounded-md hover:bg-neutral-100 dark:hover:bg-white/[0.06] text-neutral-500 hover:text-neutral-950 dark:hover:text-white cursor-pointer transition-colors"
                      title="Edit specs"
                    >
                      <Edit size={13} />
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteEntry(entry.name)}
                      className="p-1.5 rounded-md hover:bg-rose-50 dark:hover:bg-rose-500/10 text-rose-600 dark:text-rose-400 cursor-pointer transition-colors"
                      title="Delete from catalog"
                    >
                      <Trash2 size={13} />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>

          <PaginationFooter
            directoryPage={directoryPage}
            directoryPageSize={directoryPageSize}
            totalCount={filteredApproved.length}
            totalPages={totalPages}
            onPageChange={onPageChange}
            onPageSizeChange={onPageSizeChange}
            label="Cards per page"
          />
        </div>
      ) : (
        <div className="rounded-lg border border-neutral-200 dark:border-white/10 bg-white dark:bg-[#121212] overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-neutral-200 dark:border-white/10 bg-neutral-50/80 dark:bg-[#0e0e0e] text-[11px] font-medium text-neutral-500 dark:text-neutral-400">
                  <th className="px-4 py-2.5">Resource</th>
                  <th className="px-3 py-2.5">Organization</th>
                  <th className="px-3 py-2.5">Category</th>
                  <th className="px-3 py-2.5">Task</th>
                  <th className="px-3 py-2.5">License</th>
                  <th className="px-3 py-2.5">Year</th>
                  <th className="px-3 py-2.5 text-center">Featured</th>
                  <th className="px-4 py-2.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-100 dark:divide-white/[0.06] text-xs">
                {paginatedApproved.map((entry) => (
                  <tr
                    key={entry.name}
                    className="hover:bg-neutral-50/80 dark:hover:bg-white/[0.03] transition-colors"
                  >
                    <td className="px-4 py-3 font-semibold">
                      <button
                        type="button"
                        onClick={() => onViewEntry?.(entry)}
                        className="inline-flex items-center gap-2 text-neutral-950 dark:text-white hover:underline underline-offset-2 cursor-pointer text-left"
                      >
                        <EntryLogo entry={entry} size={20} />
                        <span>{entry.name}</span>
                      </button>
                    </td>
                    <td className="px-3 py-3 text-neutral-500 dark:text-neutral-400">
                      {entry.org || "—"}
                    </td>
                    <td className="px-3 py-3">
                      <span
                        className={`text-[10px] font-medium px-2 py-0.5 rounded-md border ${typeBadge(
                          entry.type,
                          t,
                        )}`}
                      >
                        {entry.type}
                      </span>
                    </td>
                    <td className="px-3 py-3 text-neutral-600 dark:text-neutral-300">
                      {entry.task}
                    </td>
                    <td className="px-3 py-3 text-neutral-500 dark:text-neutral-400">
                      {entry.license || "—"}
                    </td>
                    <td className="px-3 py-3 text-neutral-500 dark:text-neutral-400 font-mono tabular-nums">
                      {entry.year}
                    </td>
                    <td className="px-3 py-3 text-center">
                      <button
                        type="button"
                        onClick={() => onTogglePopular(entry)}
                        disabled={actioningId === entry.name}
                        className="p-1 rounded-md hover:bg-neutral-100 dark:hover:bg-white/[0.06] transition-colors cursor-pointer"
                        title={entry.popular ? "Featured (click to unfeature)" : "Feature"}
                      >
                        <Star
                          size={14}
                          className={
                            entry.popular
                              ? "fill-amber-400 text-amber-400"
                              : "text-neutral-400"
                          }
                        />
                      </button>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="flex items-center justify-end gap-1">
                        <button
                          type="button"
                          onClick={() => onEditEntry(entry)}
                          className="p-1.5 rounded-md hover:bg-neutral-100 dark:hover:bg-white/[0.06] text-neutral-600 dark:text-neutral-300 hover:text-neutral-950 dark:hover:text-white transition-colors cursor-pointer"
                          title="Edit specs"
                        >
                          <Edit size={13} />
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeleteEntry(entry.name)}
                          disabled={actioningId === entry.name}
                          className="p-1.5 rounded-md hover:bg-rose-50 dark:hover:bg-rose-500/10 text-rose-600 dark:text-rose-400 transition-colors cursor-pointer disabled:opacity-50"
                          title="Delete resource"
                        >
                          <Trash2 size={13} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <PaginationFooter
            directoryPage={directoryPage}
            directoryPageSize={directoryPageSize}
            totalCount={filteredApproved.length}
            totalPages={totalPages}
            onPageChange={onPageChange}
            onPageSizeChange={onPageSizeChange}
            label="Rows per page"
            embedded
          />
        </div>
      )}
    </div>
  );
};

interface PaginationFooterProps {
  directoryPage: number;
  directoryPageSize: number;
  totalCount: number;
  totalPages: number;
  onPageChange: (p: number) => void;
  onPageSizeChange: (s: number) => void;
  label: string;
  embedded?: boolean;
}

const PaginationFooter: React.FC<PaginationFooterProps> = ({
  directoryPage,
  directoryPageSize,
  totalCount,
  totalPages,
  onPageChange,
  onPageSizeChange,
  label,
  embedded,
}) => (
  <div
    className={`flex flex-col sm:flex-row items-center justify-between gap-3 px-4 py-2.5 text-xs text-neutral-500 dark:text-neutral-400 ${
      embedded
        ? "border-t border-neutral-200 dark:border-white/10 bg-neutral-50/70 dark:bg-[#0e0e0e]"
        : "rounded-lg border border-neutral-200 dark:border-white/10 bg-white dark:bg-[#121212]"
    }`}
  >
    <div className="flex items-center gap-2">
      <span>{label}</span>
      <select
        value={directoryPageSize}
        onChange={(e) => onPageSizeChange(Number(e.target.value))}
        className="px-2 py-1 rounded-md border border-neutral-300 dark:border-white/15 bg-white dark:bg-[#191919] text-xs font-mono text-neutral-950 dark:text-white outline-none cursor-pointer"
      >
        <option value={15}>15</option>
        <option value={20}>20</option>
        <option value={50}>50</option>
      </select>
    </div>

    <div className="flex items-center gap-3 font-mono tabular-nums">
      <span>
        {totalCount === 0 ? 0 : (directoryPage - 1) * directoryPageSize + 1}–
        {Math.min(directoryPage * directoryPageSize, totalCount)} of {totalCount}
      </span>
      <div className="flex items-center gap-1">
        <button
          type="button"
          onClick={() => onPageChange(Math.max(1, directoryPage - 1))}
          disabled={directoryPage === 1}
          aria-label="Previous page"
          className="p-1.5 rounded-md border border-transparent hover:border-neutral-200 dark:hover:border-white/10 hover:bg-neutral-100 dark:hover:bg-white/[0.06] disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer"
        >
          <ChevronLeft size={15} />
        </button>
        <button
          type="button"
          onClick={() => onPageChange(Math.min(totalPages, directoryPage + 1))}
          disabled={directoryPage >= totalPages}
          aria-label="Next page"
          className="p-1.5 rounded-md border border-transparent hover:border-neutral-200 dark:hover:border-white/10 hover:bg-neutral-100 dark:hover:bg-white/[0.06] disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer"
        >
          <ChevronRight size={15} />
        </button>
      </div>
    </div>
  </div>
);

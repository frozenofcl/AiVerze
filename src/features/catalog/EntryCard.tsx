import { EntryLogo } from "../../shared/ui/EcosystemLogo";
import { memo } from "react";
import { Star, ArrowRight, Bookmark, ArrowLeftRight } from "lucide-react";
import { decodeHtmlEntities } from "../dashboard/dashboard";
import type { Entry, EntryRatingSummary } from "../../types";

interface EntryCardProps {
  entry: Entry;
  entryName: string;
  onSelect: (name: string) => void;
  index: number;
  ratingSummary?: EntryRatingSummary;
  isBookmarked?: boolean;
  onToggleBookmark?: (name: string) => void;
  onViewEcosystem?: (orgName: string) => void;
  isCompared?: boolean;
  onToggleCompare?: (entry: Entry) => void;
}

export const EntryCard = memo(function EntryCard({
  entry,
  entryName,
  onSelect,
  index,
  ratingSummary,
  isBookmarked,
  onToggleBookmark,
  onViewEcosystem,
  isCompared,
  onToggleCompare,
}: EntryCardProps) {
  const animate = index < 8;

  return (
    <article
      onClick={() => onSelect(entryName)}
      style={animate ? { animationDelay: `${index * 25}ms` } : undefined}
      className={`group flex flex-col rounded-lg p-4 sm:p-5 cursor-pointer transition-colors duration-150 border text-left bg-white dark:bg-[#121212] ${
        isCompared
          ? "border-neutral-950 dark:border-white ring-1 ring-neutral-950/15 dark:ring-white/20"
          : "border-neutral-200 dark:border-white/10 hover:border-neutral-400 dark:hover:border-white/25 hover:bg-neutral-50/50 dark:hover:bg-[#171717]"
      } [content-visibility:auto] ${animate ? "animate-fade-in-up" : ""}`}
    >
      {/* Top row: Logo, org, and quick actions */}
      <div className="flex items-start justify-between gap-2 mb-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <EntryLogo entry={entry} size={28} />
          <div className="flex flex-col min-w-0">
            {onViewEcosystem && entry.org ? (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onViewEcosystem(entry.org);
                }}
                className="text-xs font-medium text-neutral-900 dark:text-neutral-100 truncate leading-tight hover:underline underline-offset-2 cursor-pointer text-left"
                title={`View ${entry.org} resources`}
              >
                {entry.org}
              </button>
            ) : (
              <span className="text-xs font-medium text-neutral-900 dark:text-neutral-100 truncate leading-tight">
                {entry.org || "AiVerze Resource"}
              </span>
            )}
            <span className="text-[11px] text-neutral-500 dark:text-neutral-400 truncate leading-tight mt-0.5">
              {entry.type} · {entry.task}
            </span>
          </div>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          {entry.popular && (
            <span
              className="inline-flex items-center gap-1 text-[10px] font-medium px-1.5 py-0.5 rounded-md border border-neutral-200 dark:border-white/10 bg-neutral-50 dark:bg-[#191919] text-neutral-700 dark:text-neutral-300"
              title="Featured resource"
            >
              <Star size={9} className="fill-amber-400 text-amber-400" />
              <span className="hidden sm:inline">Featured</span>
            </span>
          )}

          {onToggleCompare && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onToggleCompare(entry);
              }}
              title={isCompared ? "Remove from compare" : "Add to compare"}
              aria-label={isCompared ? "Remove from compare" : "Add to compare"}
              aria-pressed={isCompared}
              className={`p-1.5 rounded-md border transition-colors cursor-pointer ${
                isCompared
                  ? "bg-neutral-950 border-neutral-950 text-white dark:bg-white dark:border-white dark:text-neutral-950"
                  : "border-transparent text-neutral-400 hover:text-neutral-950 dark:hover:text-white hover:bg-neutral-100 dark:hover:bg-white/[0.06]"
              }`}
            >
              <ArrowLeftRight size={12} />
            </button>
          )}

          {onToggleBookmark && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onToggleBookmark(entryName);
              }}
              className={`p-1.5 rounded-md border transition-colors cursor-pointer ${
                isBookmarked
                  ? "border-amber-500/35 bg-amber-500/10 text-amber-600 dark:text-amber-400"
                  : "border-transparent text-neutral-400 hover:text-neutral-950 dark:hover:text-white hover:bg-neutral-100 dark:hover:bg-white/[0.06]"
              }`}
              aria-label={isBookmarked ? "Remove bookmark" : "Bookmark"}
            >
              <Bookmark size={13} className={isBookmarked ? "fill-current" : ""} />
            </button>
          )}
        </div>
      </div>

      {/* Title */}
      <h3 className="text-base font-semibold tracking-[-0.02em] text-neutral-950 dark:text-white group-hover:underline underline-offset-4 decoration-neutral-400 dark:decoration-neutral-500 leading-snug mb-1.5">
        <button
          type="button"
          className="rounded text-left cursor-pointer"
          onClick={(event) => {
            event.stopPropagation();
            onSelect(entryName);
          }}
        >
          {entry.name}
        </button>
      </h3>

      {/* Description */}
      <p className="text-xs sm:text-[13px] leading-relaxed text-neutral-600 dark:text-neutral-400 line-clamp-2 sm:line-clamp-3 mb-4 flex-1">
        {decodeHtmlEntities(entry.description || entry.summary)}
      </p>

      {/* Metadata pills */}
      <div className="flex flex-wrap items-center gap-1.5 mb-3.5">
        <span className="text-[11px] font-medium px-2 py-0.5 rounded-md border border-neutral-200 dark:border-white/10 bg-neutral-50 dark:bg-[#191919] text-neutral-700 dark:text-neutral-300">
          {entry.task}
        </span>
        {entry.size && entry.size !== "N/A" && entry.size !== "Unknown" && entry.size.trim() !== "" && (
          <span className="text-[11px] font-mono px-2 py-0.5 rounded-md border border-neutral-200 dark:border-white/10 bg-white dark:bg-transparent text-neutral-600 dark:text-neutral-400">
            {entry.size}
          </span>
        )}
      </div>

      {/* Footer row */}
      <div className="flex items-center justify-between pt-3 border-t border-neutral-100 dark:border-white/[0.08] text-xs text-neutral-500 dark:text-neutral-400">
        <div className="flex items-center gap-2 min-w-0">
          {ratingSummary && ratingSummary.count > 0 ? (
            <div className="flex items-center gap-1 tabular-nums">
              <span className="font-semibold text-neutral-900 dark:text-neutral-100">
                {ratingSummary.average.toFixed(1)}
              </span>
              <Star size={11} className="fill-amber-400 text-amber-400" />
              <span>({ratingSummary.count})</span>
            </div>
          ) : (
            <span className="truncate font-mono text-[11px]">{entry.license}</span>
          )}
          <span aria-hidden="true">·</span>
          <span className="tabular-nums shrink-0">{entry.year}</span>
        </div>

        <div className="flex items-center gap-1 text-neutral-900 dark:text-white font-medium text-xs opacity-70 group-hover:opacity-100 transition-opacity shrink-0">
          <span>View</span>
          <ArrowRight size={12} className="group-hover:translate-x-0.5 transition-transform" />
        </div>
      </div>
    </article>
  );
});

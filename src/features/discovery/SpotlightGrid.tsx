import { EntryLogo } from "../../shared/ui/EcosystemLogo";
import React from "react";
import { ArrowRight } from "lucide-react";
import type { Entry } from "../../types";

interface SpotlightGridProps {
  entries: Entry[];
  setSelected: (entry: Entry | null) => void;
  setBrowseAll: (b: boolean) => void;
  setActiveView: (v: "landing" | "catalog") => void;
}

export const SpotlightGrid: React.FC<SpotlightGridProps> = ({
  entries,
  setSelected,
  setBrowseAll,
  setActiveView,
}) => {
  const spotlights = entries.filter((e) => e.popular).slice(0, 6);

  return (
    <section id="spotlights" className="flex flex-col scroll-mt-24 text-left gap-5">
      <div className="flex items-end justify-between gap-3 pb-3 border-b border-neutral-200 dark:border-white/10">
        <div>
          <h2 className="text-lg sm:text-xl font-semibold tracking-[-0.02em] text-neutral-950 dark:text-white">
            Featured spotlights
          </h2>
          <p className="text-sm text-neutral-600 dark:text-neutral-400 mt-1">
            Notable models, tools, and frameworks selected from the catalog.
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            setBrowseAll(true);
            setActiveView("catalog");
            window.scrollTo({ top: 0, behavior: "smooth" });
          }}
          className="text-xs font-medium text-neutral-700 dark:text-neutral-300 hover:text-neutral-950 dark:hover:text-white hover:underline underline-offset-4 flex items-center gap-1 cursor-pointer shrink-0 pb-0.5"
        >
          <span>View all</span>
          <ArrowRight size={12} />
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {spotlights.map((entry) => (
          <article
            key={entry.name}
            className="group flex flex-col p-5 rounded-lg border border-neutral-200 dark:border-white/10 bg-white dark:bg-[#121212] hover:border-neutral-400 dark:hover:border-white/25 transition-colors"
          >
            <div className="flex items-start justify-between gap-3 mb-3">
              <div className="flex items-center gap-2.5 min-w-0">
                <EntryLogo entry={entry} size={26} />
                <div className="min-w-0">
                  <h3 className="text-sm font-semibold text-neutral-950 dark:text-white truncate">
                    {entry.name}
                  </h3>
                  <p className="text-xs text-neutral-500 dark:text-neutral-400 truncate">
                    {entry.org}
                  </p>
                </div>
              </div>
              <span className="text-[11px] font-medium px-2 py-0.5 rounded-md bg-neutral-100 dark:bg-[#191919] text-neutral-600 dark:text-neutral-300 border border-neutral-200 dark:border-white/10 shrink-0">
                {entry.type}
              </span>
            </div>

            <p className="text-xs leading-relaxed mb-5 line-clamp-2 text-neutral-600 dark:text-neutral-400">
              {entry.description || entry.summary}
            </p>

            <div className="mt-auto pt-3 border-t border-neutral-100 dark:border-white/[0.08] flex items-center justify-between gap-2">
              <span className="text-xs text-neutral-500 dark:text-neutral-400 truncate">
                {entry.task}
              </span>
              <button
                type="button"
                onClick={() => setSelected(entry)}
                className="inline-flex items-center gap-1 text-xs font-medium text-neutral-900 dark:text-white hover:underline underline-offset-4 cursor-pointer shrink-0"
              >
                <span>View details</span>
                <ArrowRight size={12} />
              </button>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
};

import { EntryLogo, EcosystemLogo } from "../../shared/ui/EcosystemLogo";
import React from "react";
import { ArrowRight, ExternalLink, Box, Layers, Database, Server, Bot } from "lucide-react";
import type { Entry } from "../../types";
import type { EcosystemGroup } from "./ecosystems";

interface EcosystemCardProps {
  ecosystem: EcosystemGroup;
  onExplore: (eco: EcosystemGroup) => void;
  onSelectEntry: (entry: Entry) => void;
}

export const EcosystemCard: React.FC<EcosystemCardProps> = ({
  ecosystem,
  onExplore,
  onSelectEntry,
}) => {
  return (
    <article className="group flex flex-col justify-between p-5 rounded-lg border border-neutral-200 dark:border-white/10 bg-white dark:bg-[#121212] hover:border-neutral-400 dark:hover:border-white/25 transition-colors text-left">
      <div>
        {/* Top bar */}
        <div className="flex items-start justify-between gap-3 mb-3">
          <div className="flex items-center gap-3 min-w-0">
            <EcosystemLogo
              name={ecosystem.name}
              website={ecosystem.website}
              size={38}
            />
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <h3 className="font-semibold text-base text-neutral-950 dark:text-white tracking-[-0.02em] truncate">
                  {ecosystem.name}
                </h3>
                {ecosystem.website && (
                  <a
                    href={ecosystem.website}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={(e) => e.stopPropagation()}
                    className="text-neutral-400 hover:text-neutral-950 dark:hover:text-white transition-colors shrink-0"
                    title={`Visit ${ecosystem.name}`}
                    aria-label={`Visit ${ecosystem.name}`}
                  >
                    <ExternalLink size={12} />
                  </a>
                )}
              </div>
              <p className="text-[11px] text-neutral-500 dark:text-neutral-400 truncate">
                {ecosystem.domain}
              </p>
            </div>
          </div>

          <span className="px-2 py-0.5 rounded-md text-[11px] font-mono border border-neutral-200 dark:border-white/10 bg-neutral-50 dark:bg-[#191919] text-neutral-600 dark:text-neutral-300 tabular-nums shrink-0">
            {ecosystem.totalCount}
          </span>
        </div>

        {/* Description */}
        <p className="text-xs leading-relaxed text-neutral-600 dark:text-neutral-400 mb-4 line-clamp-2">
          {ecosystem.description}
        </p>

        {/* Flagship preview */}
        {ecosystem.flagships.length > 0 && (
          <div className="mb-4">
            <p className="text-[11px] font-medium text-neutral-500 dark:text-neutral-400 mb-2">
              Flagship
            </p>
            <div className="flex flex-wrap gap-1.5">
              {ecosystem.flagships.map((entry) => (
                <button
                  key={entry.name}
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onSelectEntry(entry);
                  }}
                  className="px-2 py-1 rounded-md text-[11px] font-medium border border-neutral-200 dark:border-white/10 bg-neutral-50 dark:bg-[#191919] text-neutral-800 dark:text-neutral-200 hover:border-neutral-400 dark:hover:border-white/25 transition-colors cursor-pointer inline-flex items-center gap-1.5"
                  title={`View ${entry.name}`}
                >
                  <EntryLogo entry={entry} size={16} />
                  <span>{entry.name}</span>
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Footer */}
      <div className="pt-3 border-t border-neutral-100 dark:border-white/[0.08] flex items-center justify-between gap-2 mt-2">
        <div className="flex items-center gap-2.5 text-[11px] font-mono text-neutral-500 dark:text-neutral-400 tabular-nums">
          {ecosystem.modelsCount > 0 && (
            <span className="inline-flex items-center gap-1" title="Models">
              <Box size={11} /> {ecosystem.modelsCount}
            </span>
          )}
          {ecosystem.frameworksCount > 0 && (
            <span className="inline-flex items-center gap-1" title="Frameworks">
              <Layers size={11} /> {ecosystem.frameworksCount}
            </span>
          )}
          {ecosystem.datasetsCount > 0 && (
            <span className="inline-flex items-center gap-1" title="Datasets">
              <Database size={11} /> {ecosystem.datasetsCount}
            </span>
          )}
          {ecosystem.platformsCount > 0 && (
            <span className="inline-flex items-center gap-1" title="Platforms">
              <Server size={11} /> {ecosystem.platformsCount}
            </span>
          )}
          {ecosystem.appsCount > 0 && (
            <span className="inline-flex items-center gap-1" title="AI applications">
              <Bot size={11} /> {ecosystem.appsCount}
            </span>
          )}
        </div>

        <button
          type="button"
          onClick={() => onExplore(ecosystem)}
          className="text-xs font-medium text-neutral-900 dark:text-white hover:underline underline-offset-4 inline-flex items-center gap-1 cursor-pointer shrink-0"
        >
          <span>View lab</span>
          <ArrowRight size={12} />
        </button>
      </div>
    </article>
  );
};

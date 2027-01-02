import React from "react";
import { ArrowLeft } from "lucide-react";

interface FeatureHeaderProps {
  onBackToHome: () => void;
}

export const FeatureHeader: React.FC<FeatureHeaderProps> = ({ onBackToHome }) => {
  return (
    <header className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
      <div className="flex flex-col gap-2 text-left min-w-0">
        <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-xs text-neutral-500 dark:text-neutral-400">
          <button
            type="button"
            onClick={onBackToHome}
            className="hover:text-neutral-950 dark:hover:text-white hover:underline underline-offset-2 cursor-pointer transition-colors"
          >
            Home
          </button>
          <span aria-hidden="true" className="text-neutral-300 dark:text-neutral-700">/</span>
          <span className="text-neutral-900 dark:text-neutral-200 font-medium">AI tools</span>
        </nav>

        <div>
          <h1 className="text-3xl sm:text-4xl font-semibold tracking-[-0.04em] text-neutral-950 dark:text-white">
            AI tools
          </h1>
          <p className="mt-1.5 text-sm sm:text-base text-neutral-600 dark:text-neutral-400 max-w-2xl">
            Find matching resources, compare specifications side by side, and test prompts across models.
          </p>
        </div>
      </div>

      <button
        type="button"
        onClick={onBackToHome}
        className="shrink-0 inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md text-xs font-medium border border-neutral-300 dark:border-white/15 bg-white dark:bg-[#121212] text-neutral-800 dark:text-neutral-200 hover:bg-neutral-50 dark:hover:bg-white/[0.06] transition-colors cursor-pointer w-fit"
      >
        <ArrowLeft size={13} />
        <span>Back to home</span>
      </button>
    </header>
  );
};

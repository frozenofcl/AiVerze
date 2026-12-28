import React from "react";
import { ArrowRight, Sparkles, Cpu, Database, Layers, Laptop, Star } from "lucide-react";
import type { Entry } from "../../types";

interface CategoryDashboardProps {
  entries: Entry[];
  typeCounts: {
    AI: number;
    Model: number;
    Dataset: number;
    Framework: number;
    Platform: number;
    Popular: number;
  };
  setTypeFilter: (f: string) => void;
  setSearchInput: (s: string) => void;
  setBrowseAll: (b: boolean) => void;
  setActiveView: (v: "landing" | "catalog") => void;
  setSavedOnly: (s: boolean) => void;
  setPopularOnly: (p: boolean) => void;
}

export const CategoryDashboard: React.FC<CategoryDashboardProps> = ({
  entries,
  typeCounts,
  setTypeFilter,
  setSearchInput,
  setBrowseAll,
  setActiveView,
  setSavedOnly,
  setPopularOnly,
}) => {
  const categories = [
    {
      title: "AI Assistants",
      desc: "Agents, chat applications, and coding copilots.",
      count: typeCounts.AI,
      icon: Sparkles,
      action: () => { setPopularOnly(false); setSavedOnly(false); setTypeFilter("AI"); },
    },
    {
      title: "Neural Models",
      desc: "Language models, vision engines, and open weights.",
      count: typeCounts.Model,
      icon: Cpu,
      action: () => { setPopularOnly(false); setSavedOnly(false); setTypeFilter("Model"); },
    },
    {
      title: "Curated Datasets",
      desc: "Training corpora, fine-tuning sets, and benchmarks.",
      count: typeCounts.Dataset,
      icon: Database,
      action: () => { setPopularOnly(false); setSavedOnly(false); setTypeFilter("Dataset"); },
    },
    {
      title: "Dev Frameworks",
      desc: "Libraries, SDKs, CLI tools, and agent runtimes.",
      count: typeCounts.Framework,
      icon: Layers,
      action: () => { setPopularOnly(false); setSavedOnly(false); setTypeFilter("Framework"); },
    },
    {
      title: "AI Platforms",
      desc: "Inference hosting, API providers, and GPU clouds.",
      count: typeCounts.Platform,
      icon: Laptop,
      action: () => { setPopularOnly(false); setSavedOnly(false); setTypeFilter("Platform"); },
    },
    {
      title: "Popular Selections",
      desc: "Top-rated and frequently bookmarked resources.",
      count: typeCounts.Popular,
      icon: Star,
      action: () => { setSavedOnly(false); setPopularOnly(true); setTypeFilter("All"); },
    },
  ];

  const navigateCatalog = () => {
    setBrowseAll(true);
    setActiveView("catalog");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  return (
    <section id="categories" className="scroll-mt-24 flex flex-col gap-5">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 pb-3 border-b border-neutral-200 dark:border-white/10">
        <div>
          <h2 className="text-lg sm:text-xl font-semibold tracking-[-0.02em] text-neutral-950 dark:text-white">
            Browse by category
          </h2>
          <p className="text-sm text-neutral-600 dark:text-neutral-400 mt-1">
            Explore models, frameworks, datasets, and platforms indexed in the directory.
          </p>
        </div>

        <button
          type="button"
          onClick={navigateCatalog}
          className="inline-flex items-center gap-2 px-3.5 py-2 rounded-md text-xs font-semibold bg-neutral-950 hover:bg-neutral-800 text-white dark:bg-white dark:hover:bg-neutral-200 dark:text-neutral-950 transition-colors cursor-pointer shrink-0 w-fit"
        >
          <span>Browse all {entries.length}</span>
          <ArrowRight size={13} />
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 border border-neutral-200 dark:border-white/10 rounded-lg overflow-hidden bg-neutral-200 dark:bg-white/10 gap-px">
        {categories.map((cat) => {
          const Icon = cat.icon;
          return (
            <button
              key={cat.title}
              type="button"
              onClick={() => {
                cat.action();
                setSearchInput("");
                setBrowseAll(true);
                setActiveView("catalog");
                window.scrollTo({ top: 0, behavior: "smooth" });
              }}
              className="group flex flex-col justify-between p-5 bg-white dark:bg-[#121212] hover:bg-neutral-50 dark:hover:bg-[#191919] transition-colors cursor-pointer text-left"
            >
              <div>
                <div className="flex items-center justify-between gap-3 mb-4">
                  <div className="w-8 h-8 rounded-md border border-neutral-200 dark:border-white/10 bg-neutral-50 dark:bg-[#191919] text-neutral-700 dark:text-neutral-300 flex items-center justify-center shrink-0">
                    <Icon size={15} />
                  </div>
                  <span className="text-xs font-mono text-neutral-500 dark:text-neutral-400 tabular-nums">
                    {cat.count}
                  </span>
                </div>
                <h3 className="text-sm font-semibold text-neutral-950 dark:text-white group-hover:underline underline-offset-4">
                  {cat.title}
                </h3>
                <p className="text-xs leading-relaxed text-neutral-600 dark:text-neutral-400 mt-1">
                  {cat.desc}
                </p>
              </div>
              <div className="mt-4 flex items-center gap-1 text-xs font-medium text-neutral-500 dark:text-neutral-400 group-hover:text-neutral-950 dark:group-hover:text-white transition-colors">
                <span>View category</span>
                <ArrowRight size={12} className="group-hover:translate-x-0.5 transition-transform" />
              </div>
            </button>
          );
        })}
      </div>
    </section>
  );
};

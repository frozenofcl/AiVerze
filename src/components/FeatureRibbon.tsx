import React from "react";
import { ArrowRight, Bot, Cpu, Layers, Sparkles } from "lucide-react";

interface FeatureRibbonProps {
  user?: unknown;
  onOpenAuth?: (mode: "signin" | "signup") => void;
  onOpenWizard: () => void;
  onOpenArena: () => void;
  onOpenPlayground: () => void;
  onOpenSuite: () => void;
}

export const FeatureRibbon: React.FC<FeatureRibbonProps> = ({
  onOpenWizard,
  onOpenArena,
  onOpenPlayground,
  onOpenSuite,
}) => {
  const features = [
    {
      title: "Tool finder",
      desc: "Answer three questions to find tools for your project.",
      icon: Sparkles,
      meta: "Advisor",
      onClick: onOpenWizard,
    },
    {
      title: "Compare models",
      desc: "Compare model features, benchmarks, and licenses side by side.",
      icon: Cpu,
      meta: "Compare",
      onClick: onOpenArena,
    },
    {
      title: "Model Playground",
      desc: "Send one prompt to multiple models and compare replies.",
      icon: Bot,
      meta: "Sandbox",
      onClick: onOpenPlayground,
    },
    {
      title: "All features",
      desc: "Browse AI resources by category and flagship picks.",
      icon: Layers,
      meta: "Overview",
      onClick: onOpenSuite,
    },
  ];

  return (
    <section
      aria-label="AI Tools"
      className="flex flex-col gap-4 text-left"
    >
      <div className="flex items-end justify-between gap-3 pb-3 border-b border-neutral-200 dark:border-white/10">
        <div>
          <h3 className="text-lg sm:text-xl font-semibold tracking-[-0.02em] text-neutral-950 dark:text-white">
            AI tools
          </h3>
          <p className="text-xs sm:text-sm text-neutral-600 dark:text-neutral-400 mt-0.5">
            Four integrated workflows for evaluating and testing AI resources.
          </p>
        </div>
        <button
          type="button"
          onClick={onOpenSuite}
          className="text-xs font-medium text-neutral-700 dark:text-neutral-300 hover:text-neutral-950 dark:hover:text-white hover:underline underline-offset-4 inline-flex items-center gap-1 cursor-pointer shrink-0 pb-0.5"
        >
          <span>Open suite</span>
          <ArrowRight size={12} />
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 border border-neutral-200 dark:border-white/10 rounded-lg overflow-hidden bg-neutral-200 dark:bg-white/10 gap-px">
        {features.map((f) => {
          const Icon = f.icon;
          return (
            <button
              key={f.title}
              type="button"
              onClick={f.onClick}
              className="group flex flex-col justify-between p-5 bg-white dark:bg-[#121212] hover:bg-neutral-50 dark:hover:bg-[#191919] text-left transition-colors cursor-pointer"
            >
              <div>
                <div className="flex items-center justify-between gap-2 mb-4">
                  <div className="w-8 h-8 rounded-md flex items-center justify-center border border-neutral-200 dark:border-white/10 bg-neutral-50 dark:bg-[#191919] text-neutral-800 dark:text-neutral-200 shrink-0">
                    <Icon size={15} />
                  </div>
                  <span className="text-[11px] font-mono text-neutral-500 dark:text-neutral-400">
                    {f.meta}
                  </span>
                </div>

                <h4 className="text-sm font-semibold text-neutral-950 dark:text-white group-hover:underline underline-offset-4">
                  {f.title}
                </h4>
                <p className="text-xs text-neutral-600 dark:text-neutral-400 mt-1.5 leading-relaxed">
                  {f.desc}
                </p>
              </div>

              <div className="mt-5 flex items-center justify-between text-xs font-medium text-neutral-500 dark:text-neutral-400 group-hover:text-neutral-950 dark:group-hover:text-white transition-colors">
                <span>Open</span>
                <ArrowRight size={13} className="group-hover:translate-x-0.5 transition-transform" />
              </div>
            </button>
          );
        })}
      </div>
    </section>
  );
};

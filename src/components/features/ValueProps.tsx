import React from "react";
import { Sparkles, Cpu, Layers } from "lucide-react";

export const ValueProps: React.FC = () => {
  const props = [
    {
      title: "Model details",
      desc: "Check how models work, which licenses they use, and where the information comes from.",
      icon: Sparkles,
    },
    {
      title: "Ask Vox",
      desc: "Ask Vox to compare models, explain scores, or help with code.",
      icon: Cpu,
    },
    {
      title: "Community contributions",
      desc: "Rate models, save bookmarks, and suggest new resources.",
      icon: Layers,
    },
  ];

  return (
    <section className="rounded-lg border border-neutral-200 dark:border-white/10 bg-white dark:bg-[#121212] overflow-hidden text-left">
      <div className="px-5 py-3.5 border-b border-neutral-200 dark:border-white/10 flex items-center justify-between">
        <h3 className="text-xs font-semibold text-neutral-950 dark:text-white">
          Platform standards
        </h3>
        <span className="text-xs text-neutral-500 dark:text-neutral-400">
          Open AI Standards
        </span>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 bg-neutral-200 dark:bg-white/10 gap-px">
        {props.map((prop) => {
          const Icon = prop.icon;
          return (
            <div
              key={prop.title}
              className="p-5 bg-white dark:bg-[#121212] flex items-start gap-3.5"
            >
              <div className="w-8 h-8 rounded-md flex items-center justify-center border border-neutral-200 dark:border-white/10 bg-neutral-50 dark:bg-[#191919] text-neutral-700 dark:text-neutral-300 shrink-0 mt-0.5">
                <Icon size={15} />
              </div>
              <div>
                <h4 className="text-sm font-semibold text-neutral-950 dark:text-white leading-tight">
                  {prop.title}
                </h4>
                <p className="text-xs text-neutral-600 dark:text-neutral-400 leading-relaxed mt-1">
                  {prop.desc}
                </p>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
};

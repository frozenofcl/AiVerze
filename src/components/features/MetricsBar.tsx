import React from "react";
import { Database, Cpu, Layers, Star } from "lucide-react";
import type { Entry } from "../../types";

interface MetricsBarProps {
  entries: Entry[];
  typeCounts: {
    Model: number;
    Framework: number;
    Popular: number;
  };
}

export const MetricsBar: React.FC<MetricsBarProps> = ({ entries, typeCounts }) => {
  const stats = [
    {
      val: entries.length,
      label: "Registered entries",
      desc: "Total indexed resources",
      icon: Database,
    },
    {
      val: typeCounts.Model,
      label: "Models & weights",
      desc: "Open and proprietary",
      icon: Cpu,
    },
    {
      val: typeCounts.Framework,
      label: "Frameworks",
      desc: "Toolchains and runtimes",
      icon: Layers,
    },
    {
      val: typeCounts.Popular,
      label: "Featured picks",
      desc: "Community verified",
      icon: Star,
    },
  ];

  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 border border-neutral-200 dark:border-white/10 rounded-lg overflow-hidden bg-neutral-200 dark:bg-white/10 gap-px">
      {stats.map((stat) => {
        const Icon = stat.icon;
        return (
          <div
            key={stat.label}
            className="p-4 sm:p-5 bg-white dark:bg-[#121212] flex items-start justify-between gap-3 text-left"
          >
            <div className="flex flex-col min-w-0">
              <span className="text-2xl sm:text-3xl font-semibold tracking-[-0.03em] text-neutral-950 dark:text-white tabular-nums leading-none">
                {stat.val}
              </span>
              <span className="text-xs font-medium text-neutral-800 dark:text-neutral-200 mt-2 truncate">
                {stat.label}
              </span>
              <span className="text-[11px] text-neutral-500 dark:text-neutral-400 truncate mt-0.5">
                {stat.desc}
              </span>
            </div>
            <Icon size={16} className="text-neutral-400 dark:text-neutral-500 shrink-0 mt-0.5" />
          </div>
        );
      })}
    </div>
  );
};

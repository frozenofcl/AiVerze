import React from "react";
import {
  Activity,
  ArrowUpRight,
  Clock,
  Layers,
  ShieldAlert,
  Users,
} from "lucide-react";
import type { NavSectionId } from "./types";

interface AdminPulseStripProps {
  activeNav: NavSectionId;
  totalUsers: number;
  suspendedUsers: number;
  pendingCount: number;
  approvedCount: number;
  featuredCount: number;
  deletionCount: number;
  pipelineCount: number;
  onSelectSection: (sec: NavSectionId) => void;
}

export const AdminPulseStrip: React.FC<AdminPulseStripProps> = ({
  activeNav,
  totalUsers,
  suspendedUsers,
  pendingCount,
  approvedCount,
  featuredCount,
  deletionCount,
  pipelineCount,
  onSelectSection,
}) => {
  const cards = [
    {
      id: "submissions" as NavSectionId,
      label: "Review queue",
      value: pendingCount,
      hint: pendingCount > 0 ? "Awaiting approval" : "Up to date",
      icon: <Clock size={14} />,
      statusDot: pendingCount > 0 ? "bg-amber-500" : "bg-emerald-500",
      statusText: pendingCount > 0 ? "Action needed" : undefined,
      statusColor: "text-amber-700 dark:text-amber-400",
    },
    {
      id: "directory" as NavSectionId,
      label: "Live catalog",
      value: approvedCount,
      hint: `${featuredCount} featured spotlights`,
      icon: <Layers size={14} />,
    },
    {
      id: "users" as NavSectionId,
      label: "Registered builders",
      value: totalUsers,
      hint: suspendedUsers > 0 ? `${suspendedUsers} suspended` : "All accounts active",
      icon: <Users size={14} />,
    },
    {
      id: (deletionCount > 0 ? "deletion_requests" : "audit") as NavSectionId,
      label: deletionCount > 0 ? "Deletion alerts" : "Pipeline events",
      value: deletionCount > 0 ? deletionCount : pipelineCount,
      hint: deletionCount > 0 ? "Requires admin review" : "AI Radar & sync logs",
      icon: deletionCount > 0 ? <ShieldAlert size={14} /> : <Activity size={14} />,
      statusDot: deletionCount > 0 ? "bg-rose-500" : undefined,
      statusText: deletionCount > 0 ? "Review" : undefined,
      statusColor: "text-rose-700 dark:text-rose-400",
    },
  ];

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-px bg-neutral-200 dark:bg-white/10 border border-neutral-200 dark:border-white/10 rounded-lg overflow-hidden">
      {cards.map((card) => {
        const isCurrent = activeNav === card.id;
        return (
          <button
            key={card.id}
            type="button"
            onClick={() => onSelectSection(card.id)}
            className={`group relative p-4 sm:p-5 text-left transition-colors cursor-pointer ${
              isCurrent
                ? "bg-neutral-50 dark:bg-[#191919]"
                : "bg-white dark:bg-[#121212] hover:bg-neutral-50/80 dark:hover:bg-[#171717]"
            }`}
          >
            {isCurrent && (
              <span
                aria-hidden="true"
                className="absolute inset-x-0 bottom-0 h-0.5 bg-neutral-950 dark:bg-white"
              />
            )}

            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 text-xs font-medium text-neutral-500 dark:text-neutral-400">
                {card.statusDot && (
                  <span className={`w-1.5 h-1.5 rounded-full ${card.statusDot}`} />
                )}
                {card.label}
              </span>
              <span
                className={`transition-colors ${
                  isCurrent
                    ? "text-neutral-950 dark:text-white"
                    : "text-neutral-400 dark:text-neutral-500 group-hover:text-neutral-700 dark:group-hover:text-neutral-300"
                }`}
              >
                {card.icon}
              </span>
            </div>

            <div className="mt-2.5 flex items-baseline gap-2">
              <span className="text-2xl font-semibold tracking-[-0.03em] tabular-nums text-neutral-950 dark:text-white">
                {card.value.toLocaleString()}
              </span>
              {card.statusText && (
                <span className={`text-[11px] font-medium ${card.statusColor}`}>
                  {card.statusText}
                </span>
              )}
            </div>

            <div className="mt-2 flex items-center justify-between text-[11px] text-neutral-500 dark:text-neutral-400">
              <span>{card.hint}</span>
              <ArrowUpRight
                size={13}
                className={`transition-all ${
                  isCurrent
                    ? "opacity-70 text-neutral-950 dark:text-white"
                    : "opacity-0 -translate-x-1 group-hover:opacity-70 group-hover:translate-x-0 text-neutral-700 dark:text-neutral-300"
                }`}
              />
            </div>
          </button>
        );
      })}
    </div>
  );
};

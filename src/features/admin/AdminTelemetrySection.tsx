import React, { useState } from "react";
import {
  Activity,
  Database,
  FileJson,
  Server,
  Star,
  Users,
} from "lucide-react";
import type { Entry } from "../../types";
import type { SiteAnnouncement } from "../dashboard/announcements";
import { useTheme } from "../../shared/lib/theme";
import type { UserProfile } from "./types";

interface AdminTelemetrySectionProps {
  approvedEntries: Entry[];
  pendingEntries: Entry[];
  users: UserProfile[];
  featuredCount: number;
  typeCounts: Record<string, number>;
  taskCounts: [string, number][];
  announcement: SiteAnnouncement;
  onExportJson: (data: unknown, filename: string) => void;
  onJumpToInfrastructure: () => void;
}

const CATEGORY_SERIES = [
  { type: "Model", label: "Models & LLMs" },
  { type: "Platform", label: "Platforms & Compute" },
  { type: "Dataset", label: "Datasets & Corpora" },
  { type: "AI", label: "AI Applications" },
  { type: "Framework", label: "Frameworks & Libraries" },
] as const;

export const AdminTelemetrySection: React.FC<AdminTelemetrySectionProps> = ({
  approvedEntries,
  pendingEntries,
  users,
  featuredCount,
  typeCounts,
  taskCounts,
  announcement,
  onExportJson,
  onJumpToInfrastructure,
}) => {
  const { resolvedTheme } = useTheme();
  const isAmoled = resolvedTheme === "amoled";
  const [hoveredType, setHoveredType] = useState<string | null>(null);

  const chartColors = isAmoled
    ? ["#f5f5f5", "#c4c4c4", "#939393", "#6b6b6b", "#454545"]
    : ["#171717", "#484848", "#737373", "#999999", "#c4c4c4"];

  const total = approvedEntries.length;
  const radius = 58;
  const circumference = 2 * Math.PI * radius;

  const segments = CATEGORY_SERIES.reduce<
    Array<{
      type: string;
      label: string;
      color: string;
      count: number;
      pct: number;
      dashLength: number;
      dashOffset: number;
    }>
  >((acc, cat, idx) => {
    const count = typeCounts[cat.type] || 0;
    const pct = total > 0 ? Math.round((count / total) * 100) : 0;
    const dashLength = total > 0 ? (count / total) * circumference : 0;
    const prevSum = acc.reduce((sum, s) => sum + s.dashLength, 0);
    acc.push({
      ...cat,
      color: chartColors[idx % chartColors.length],
      count,
      pct,
      dashLength,
      dashOffset: -prevSum,
    });
    return acc;
  }, []);

  const activeSegment = hoveredType
    ? segments.find((s) => s.type === hoveredType)
    : null;

  const topTasks = taskCounts.slice(0, 8);
  const maxTaskCount = topTasks.length > 0 ? topTasks[0][1] : 1;
  const suspendedCount = users.filter((u) => u.isBlocked).length;

  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-lg font-semibold tracking-[-0.02em] text-neutral-950 dark:text-white">
          Cloud telemetry & analytics
        </h2>
        <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-0.5">
          Real-time catalog taxonomy distribution, task domain coverage, and cold-storage backup snapshots.
        </p>
      </div>

      {/* Hairline-Divided KPI Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-px bg-neutral-200 dark:bg-white/10 border border-neutral-200 dark:border-white/10 rounded-lg overflow-hidden">
        {[
          {
            label: "Active catalog",
            value: approvedEntries.length,
            sub: "Verified live assets",
            valueClass: "text-neutral-950 dark:text-white",
          },
          {
            label: "Review queue",
            value: pendingEntries.length,
            sub: "Awaiting audit",
            valueClass: pendingEntries.length > 0 ? "text-amber-700 dark:text-amber-400" : "text-neutral-950 dark:text-white",
          },
          {
            label: "Builders",
            value: users.length,
            sub: "Registered accounts",
            valueClass: "text-neutral-950 dark:text-white",
          },
          {
            label: "Featured",
            value: featuredCount,
            sub: "Spotlighted on home",
            valueClass: "text-neutral-950 dark:text-white",
            icon: <Star size={11} className="inline fill-amber-400 text-amber-400 mr-1 -mt-0.5" />,
          },
          {
            label: "Suspended",
            value: suspendedCount,
            sub: "Access restricted",
            valueClass: suspendedCount > 0 ? "text-rose-700 dark:text-rose-400" : "text-neutral-950 dark:text-white",
          },
        ].map((item) => (
          <div
            key={item.label}
            className="p-4 bg-white dark:bg-[#121212] flex flex-col justify-between"
          >
            <p className="text-[11px] font-medium text-neutral-500 dark:text-neutral-400">
              {item.label}
            </p>
            <div className="my-2">
              <span className={`text-2xl font-semibold tracking-[-0.03em] tabular-nums ${item.valueClass}`}>
                {item.value.toLocaleString()}
              </span>
            </div>
            <p className="text-[11px] text-neutral-500 dark:text-neutral-400">
              {item.icon}
              {item.sub}
            </p>
          </div>
        ))}
      </div>

      {/* Bento Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Interactive Donut Chart: Category Distribution */}
        <div className="lg:col-span-5 p-5 rounded-lg border border-neutral-200 dark:border-white/10 bg-white dark:bg-[#121212] space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-neutral-100 dark:border-white/[0.08]">
            <div>
              <h3 className="text-sm font-semibold text-neutral-950 dark:text-white">
                Catalog mix
              </h3>
              <p className="text-[11px] text-neutral-500 dark:text-neutral-400">
                Hover a ring slice or category to inspect
              </p>
            </div>
            <span className="text-xs font-mono tabular-nums text-neutral-500 dark:text-neutral-400">
              {total} total
            </span>
          </div>

          <div className="flex flex-col sm:flex-row items-center gap-6 pt-1">
            {/* SVG Donut */}
            <div className="relative w-40 h-40 shrink-0 flex items-center justify-center">
              <svg viewBox="0 0 150 150" className="w-full h-full -rotate-90" aria-hidden="true">
                <circle
                  cx="75"
                  cy="75"
                  r={radius}
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="16"
                  className="text-neutral-100 dark:text-white/[0.06]"
                />
                {segments.map((seg) => {
                  const isHovered = hoveredType === seg.type;
                  const dimmed = hoveredType !== null && !isHovered;
                  return (
                    <circle
                      key={seg.type}
                      cx="75"
                      cy="75"
                      r={radius}
                      fill="none"
                      stroke={seg.color}
                      strokeWidth={isHovered ? 20 : 16}
                      strokeDasharray={`${seg.dashLength} ${circumference}`}
                      strokeDashoffset={seg.dashOffset}
                      strokeLinecap="butt"
                      onMouseEnter={() => setHoveredType(seg.type)}
                      onMouseLeave={() => setHoveredType(null)}
                      className="transition-all duration-200 cursor-pointer"
                      style={{ opacity: dimmed ? 0.3 : 1 }}
                    />
                  );
                })}
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center text-center pointer-events-none px-3">
                <span className="text-2xl font-semibold tracking-[-0.03em] tabular-nums text-neutral-950 dark:text-white">
                  {activeSegment ? activeSegment.count : total}
                </span>
                <span className="text-[10px] font-medium text-neutral-500 dark:text-neutral-400 truncate max-w-[92px]">
                  {activeSegment ? `${activeSegment.type} (${activeSegment.pct}%)` : "Live assets"}
                </span>
              </div>
            </div>

            {/* Interactive Legend */}
            <div className="flex-1 w-full space-y-1">
              {segments.map((seg) => {
                const isHovered = hoveredType === seg.type;
                return (
                  <div
                    key={seg.type}
                    onMouseEnter={() => setHoveredType(seg.type)}
                    onMouseLeave={() => setHoveredType(null)}
                    className={`flex items-center justify-between px-2.5 py-1.5 rounded-md text-xs transition-colors cursor-pointer ${
                      isHovered
                        ? "bg-neutral-100 dark:bg-white/[0.08]"
                        : "hover:bg-neutral-50 dark:hover:bg-white/[0.04]"
                    }`}
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <span
                        className="size-2.5 rounded-full shrink-0"
                        style={{ backgroundColor: seg.color }}
                      />
                      <span className="font-medium text-neutral-800 dark:text-neutral-200 truncate">
                        {seg.label}
                      </span>
                    </div>
                    <span className="font-mono text-[11px] text-neutral-500 dark:text-neutral-400 tabular-nums shrink-0 ml-2">
                      {seg.count} ({seg.pct}%)
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Top Tasks Bar Chart */}
        <div className="lg:col-span-7 p-5 rounded-lg border border-neutral-200 dark:border-white/10 bg-white dark:bg-[#121212] space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-neutral-100 dark:border-white/[0.08]">
            <div>
              <h3 className="text-sm font-semibold text-neutral-950 dark:text-white">
                Top tasks
              </h3>
              <p className="text-[11px] text-neutral-500 dark:text-neutral-400">
                Leading functional specialties across verified catalog entries
              </p>
            </div>
            <span className="text-xs font-mono tabular-nums text-neutral-500 dark:text-neutral-400">
              {taskCounts.length} domains
            </span>
          </div>

          <div className="space-y-2.5 pt-1">
            {topTasks.map(([taskName, count]) => {
              const barPct = Math.max(4, Math.round((count / maxTaskCount) * 100));
              const sharePct = total > 0 ? Math.round((count / total) * 100) : 0;
              return (
                <div key={taskName} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-neutral-800 dark:text-neutral-200">
                      {taskName}
                    </span>
                    <span className="font-mono text-[11px] text-neutral-500 dark:text-neutral-400 tabular-nums">
                      {count} ({sharePct}%)
                    </span>
                  </div>
                  <div className="w-full h-2 rounded-full bg-neutral-100 dark:bg-white/[0.06] overflow-hidden">
                    <div
                      className="h-full rounded-full bg-neutral-800 dark:bg-neutral-300 transition-all duration-300"
                      style={{ width: `${barPct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Cold Storage Snapshot Vault */}
      <div className="p-5 rounded-lg border border-neutral-200 dark:border-white/10 bg-white dark:bg-[#121212] space-y-4">
        <div>
          <h3 className="text-sm font-semibold text-neutral-950 dark:text-white">
            Database snapshots & cold storage
          </h3>
          <p className="text-[11px] text-neutral-500 dark:text-neutral-400 mt-0.5">
            Download point-in-time JSON backups or jump into the live Supabase table explorer.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          <button
            type="button"
            onClick={() => onExportJson(approvedEntries, "aiverse_catalog_approved")}
            className="p-3.5 rounded-lg border border-neutral-200 dark:border-white/10 hover:border-neutral-400 dark:hover:border-white/25 bg-neutral-50/70 dark:bg-[#191919] text-left cursor-pointer transition-colors"
          >
            <FileJson size={16} className="text-neutral-700 dark:text-neutral-300 mb-2" />
            <p className="text-xs font-semibold text-neutral-950 dark:text-white">
              Catalog assets
            </p>
            <p className="text-[11px] text-neutral-500 dark:text-neutral-400 mt-0.5">
              {approvedEntries.length} verified tools
            </p>
          </button>

          <button
            type="button"
            onClick={() => onExportJson(users, "aiverse_builders_directory")}
            className="p-3.5 rounded-lg border border-neutral-200 dark:border-white/10 hover:border-neutral-400 dark:hover:border-white/25 bg-neutral-50/70 dark:bg-[#191919] text-left cursor-pointer transition-colors"
          >
            <Users size={16} className="text-neutral-700 dark:text-neutral-300 mb-2" />
            <p className="text-xs font-semibold text-neutral-950 dark:text-white">
              Builder directory
            </p>
            <p className="text-[11px] text-neutral-500 dark:text-neutral-400 mt-0.5">
              {users.length} accounts
            </p>
          </button>

          <button
            type="button"
            onClick={() => onExportJson(pendingEntries, "aiverse_pending_queue")}
            className="p-3.5 rounded-lg border border-neutral-200 dark:border-white/10 hover:border-neutral-400 dark:hover:border-white/25 bg-neutral-50/70 dark:bg-[#191919] text-left cursor-pointer transition-colors"
          >
            <Server size={16} className="text-neutral-700 dark:text-neutral-300 mb-2" />
            <p className="text-xs font-semibold text-neutral-950 dark:text-white">
              Review queue
            </p>
            <p className="text-[11px] text-neutral-500 dark:text-neutral-400 mt-0.5">
              {pendingEntries.length} pending items
            </p>
          </button>

          <button
            type="button"
            onClick={() =>
              onExportJson(
                {
                  catalog: approvedEntries,
                  users,
                  pending: pendingEntries,
                  announcement,
                  exportedAt: new Date().toISOString(),
                },
                "aiverse_complete_system_backup",
              )
            }
            className="p-3.5 rounded-lg border border-neutral-200 dark:border-white/10 hover:border-neutral-400 dark:hover:border-white/25 bg-neutral-50/70 dark:bg-[#191919] text-left cursor-pointer transition-colors"
          >
            <Database size={16} className="text-neutral-700 dark:text-neutral-300 mb-2" />
            <p className="text-xs font-semibold text-neutral-950 dark:text-white">
              Full cloud snapshot
            </p>
            <p className="text-[11px] text-neutral-500 dark:text-neutral-400 mt-0.5">
              Complete JSON bundle
            </p>
          </button>

          <button
            type="button"
            onClick={onJumpToInfrastructure}
            className="p-3.5 rounded-lg border border-neutral-950 dark:border-white bg-neutral-950 text-white hover:bg-neutral-800 dark:bg-white dark:text-neutral-950 dark:hover:bg-neutral-200 text-left cursor-pointer transition-colors"
          >
            <Activity size={16} className="mb-2" />
            <p className="text-xs font-semibold">
              Supabase console
            </p>
            <p className="text-[11px] text-neutral-300 dark:text-neutral-600 mt-0.5">
              Live DB & storage explorer
            </p>
          </button>
        </div>
      </div>
    </div>
  );
};

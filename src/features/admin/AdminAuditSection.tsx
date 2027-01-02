import React from "react";
import {
  Bot,
  CheckCircle2,
  Code,
  Download,
  History,
  Radio,
  Search,
  ShieldCheck,
  X,
  XCircle,
  Zap,
} from "lucide-react";
import type { AuditFilterType, AuditLogItem, PipelineLogCounts } from "./types";

interface AdminAuditSectionProps {
  auditLogs: AuditLogItem[];
  filteredAuditLogs: AuditLogItem[];
  auditFilter: AuditFilterType;
  onAuditFilterChange: (filter: AuditFilterType) => void;
  auditSearchQuery: string;
  onAuditSearchQueryChange: (val: string) => void;
  latestAiRadarRun?: AuditLogItem;
  latestLeaderboardRun?: AuditLogItem;
  pipelineLogCounts: PipelineLogCounts;
  onExportLogs: () => void;
  onClearLocalLogs: () => void;
  onInspectLog: (log: AuditLogItem) => void;
}

export const AdminAuditSection: React.FC<AdminAuditSectionProps> = ({
  auditLogs,
  filteredAuditLogs,
  auditFilter,
  onAuditFilterChange,
  auditSearchQuery,
  onAuditSearchQueryChange,
  latestAiRadarRun,
  latestLeaderboardRun,
  pipelineLogCounts,
  onExportLogs,
  onClearLocalLogs,
  onInspectLog,
}) => {
  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold tracking-[-0.02em] text-neutral-950 dark:text-white flex items-center gap-2">
            <History size={17} className="text-neutral-700 dark:text-neutral-300" />
            <span>Audit & pipeline logs</span>
          </h2>
          <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-0.5">
            Immutable governance events combined with GitHub Actions telemetry for AI Radar and Leaderboard Sync.
          </p>
        </div>

        {auditLogs.length > 0 && (
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onExportLogs}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium border border-neutral-300 dark:border-white/15 bg-white dark:bg-[#121212] text-neutral-800 dark:text-neutral-200 hover:bg-neutral-50 dark:hover:bg-white/[0.06] transition-colors cursor-pointer"
            >
              <Download size={13} />
              Export logs
            </button>
            <button
              type="button"
              onClick={onClearLocalLogs}
              className="px-3 py-1.5 rounded-md text-xs font-medium text-rose-600 dark:text-rose-400 border border-rose-500/30 hover:bg-rose-50 dark:hover:bg-rose-500/10 transition-colors cursor-pointer"
            >
              Clear local view
            </button>
          </div>
        )}
      </div>

      {/* Pipeline Health Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
        <PipelineCard
          title="AI Radar & ecosystem discovery"
          schedule="Runs ~10x daily (every 2.4 hrs) via GitHub Actions"
          icon={<Radio size={15} />}
          selected={auditFilter === "radar"}
          runCount={pipelineLogCounts.radarCount}
          latestRun={latestAiRadarRun}
          filterLabel="Showing radar logs"
          onClick={() =>
            onAuditFilterChange(auditFilter === "radar" ? "all" : "radar")
          }
        />

        <PipelineCard
          title="Model rankings sync"
          schedule="Runs daily at 04:00 UTC via GitHub Actions"
          icon={<Zap size={15} />}
          selected={auditFilter === "leaderboard"}
          runCount={pipelineLogCounts.leaderboardCount}
          latestRun={latestLeaderboardRun}
          filterLabel="Showing leaderboard logs"
          onClick={() =>
            onAuditFilterChange(auditFilter === "leaderboard" ? "all" : "leaderboard")
          }
        />
      </div>

      {/* Filter Tabs + Search */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex items-center gap-1.5 flex-wrap">
          {(
            [
              { key: "all", label: "All logs", count: auditLogs.length },
              { key: "actions", label: "CI/CD pipelines", count: pipelineLogCounts.actionCount },
              { key: "radar", label: "AI Radar", count: pipelineLogCounts.radarCount },
              { key: "leaderboard", label: "Leaderboard sync", count: pipelineLogCounts.leaderboardCount },
              { key: "iam", label: "Admin & security", count: pipelineLogCounts.iamCount },
            ] as const
          ).map((tab) => {
            const active = auditFilter === tab.key;
            return (
              <button
                key={tab.key}
                type="button"
                onClick={() => onAuditFilterChange(tab.key)}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs font-medium transition-colors cursor-pointer border ${
                  active
                    ? "bg-neutral-950 text-white border-neutral-950 dark:bg-white dark:text-neutral-950 dark:border-white font-semibold"
                    : "bg-white dark:bg-[#121212] text-neutral-600 dark:text-neutral-400 border-neutral-200 dark:border-white/10 hover:border-neutral-400 dark:hover:border-white/25 hover:text-neutral-950 dark:hover:text-white"
                }`}
              >
                <span>{tab.label}</span>
                <span
                  className={`text-[10px] font-mono tabular-nums ${
                    active ? "text-neutral-300 dark:text-neutral-600" : "text-neutral-400 dark:text-neutral-500"
                  }`}
                >
                  {tab.count}
                </span>
              </button>
            );
          })}
        </div>

        <div className="relative min-w-[230px]">
          <Search
            size={14}
            className="absolute left-3 top-1/2 -translate-y-1/2 text-neutral-400 dark:text-neutral-500"
          />
          <input
            type="text"
            value={auditSearchQuery}
            onChange={(e) => onAuditSearchQueryChange(e.target.value)}
            placeholder="Search action, details, or actor..."
            className="w-full pl-9 pr-8 py-1.5 text-xs rounded-md border border-neutral-300 dark:border-white/15 bg-white dark:bg-[#121212] text-neutral-950 dark:text-white placeholder:text-neutral-400 dark:placeholder:text-neutral-500 outline-none focus:border-neutral-500 focus:ring-2 focus:ring-neutral-500/15"
          />
          {auditSearchQuery && (
            <button
              type="button"
              onClick={() => onAuditSearchQueryChange("")}
              aria-label="Clear audit search"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-neutral-400 hover:text-neutral-950 dark:hover:text-white cursor-pointer"
            >
              <X size={12} />
            </button>
          )}
        </div>
      </div>

      {/* Table */}
      {filteredAuditLogs.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-16 gap-3 text-center border border-dashed rounded-lg border-neutral-300 dark:border-white/15 bg-white dark:bg-[#121212]">
          <div className="w-10 h-10 rounded-lg flex items-center justify-center bg-neutral-100 dark:bg-[#191919] border border-neutral-200 dark:border-white/10 text-neutral-500">
            <History size={18} />
          </div>
          <p className="text-sm font-semibold text-neutral-950 dark:text-white">
            No matching audit records
          </p>
          <p className="text-xs text-neutral-500 dark:text-neutral-400 max-w-sm">
            {auditSearchQuery
              ? `Zero records match "${auditSearchQuery}".`
              : "Administrative events and GitHub Action execution logs will appear here."}
          </p>
          {(auditSearchQuery || auditFilter !== "all") && (
            <button
              type="button"
              onClick={() => {
                onAuditSearchQueryChange("");
                onAuditFilterChange("all");
              }}
              className="mt-1 px-3 py-1 text-xs font-semibold text-neutral-950 dark:text-white underline underline-offset-2 cursor-pointer"
            >
              Reset filters
            </button>
          )}
        </div>
      ) : (
        <div className="rounded-lg border border-neutral-200 dark:border-white/10 bg-white dark:bg-[#121212] overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-neutral-200 dark:border-white/10 bg-neutral-50/80 dark:bg-[#0e0e0e] text-[11px] font-medium text-neutral-500 dark:text-neutral-400">
                  <th className="px-4 py-2.5">Status</th>
                  <th className="px-4 py-2.5">Action / pipeline</th>
                  <th className="px-4 py-2.5">Execution summary</th>
                  <th className="px-4 py-2.5">Actor</th>
                  <th className="px-4 py-2.5 text-right">Timestamp</th>
                  <th className="px-3 py-2.5 text-center">JSON</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-100 dark:divide-white/[0.06] text-xs">
                {filteredAuditLogs.map((log) => {
                  const isActionBot = log.adminEmail.includes("github-actions");
                  const isRadar =
                    log.action === "AI_RADAR_SYNC" || log.workflow?.includes("Radar");
                  const isLeaderboard =
                    log.action === "LEADERBOARD_SYNC" ||
                    log.workflow?.includes("Leaderboard");
                  const isError = log.status === "error";

                  return (
                    <tr
                      key={log.id}
                      className="hover:bg-neutral-50/80 dark:hover:bg-white/[0.03] transition-colors"
                    >
                      <td className="px-4 py-3 align-top">
                        {isError ? (
                          <span className="inline-flex items-center gap-1 text-[10px] font-medium px-2 py-0.5 rounded-md bg-rose-500/10 text-rose-700 dark:text-rose-400 border border-rose-500/25">
                            <XCircle size={10} />
                            Failed
                          </span>
                        ) : isActionBot ? (
                          <span className="inline-flex items-center gap-1 text-[10px] font-medium px-2 py-0.5 rounded-md bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border border-emerald-500/25">
                            <CheckCircle2 size={10} />
                            Success
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-[10px] font-medium px-2 py-0.5 rounded-md bg-neutral-50 dark:bg-[#191919] text-neutral-700 dark:text-neutral-300 border border-neutral-200 dark:border-white/10">
                            <ShieldCheck size={10} />
                            Admin
                          </span>
                        )}
                      </td>

                      <td className="px-4 py-3 align-top whitespace-nowrap">
                        {isRadar ? (
                          <span className="inline-flex items-center gap-1 text-[11px] font-medium px-2 py-0.5 rounded-md bg-neutral-50 dark:bg-[#191919] text-neutral-800 dark:text-neutral-200 border border-neutral-200 dark:border-white/10">
                            <Radio size={11} className="text-neutral-500 dark:text-neutral-400" />
                            AI Radar
                          </span>
                        ) : isLeaderboard ? (
                          <span className="inline-flex items-center gap-1 text-[11px] font-medium px-2 py-0.5 rounded-md bg-neutral-50 dark:bg-[#191919] text-neutral-800 dark:text-neutral-200 border border-neutral-200 dark:border-white/10">
                            <Zap size={11} className="text-neutral-500 dark:text-neutral-400" />
                            Leaderboard
                          </span>
                        ) : (
                          <span className="inline-flex items-center px-2 py-0.5 rounded-md bg-neutral-50 dark:bg-[#191919] text-neutral-700 dark:text-neutral-300 border border-neutral-200 dark:border-white/10 font-mono text-[10px]">
                            {log.action}
                          </span>
                        )}
                      </td>

                      <td className="px-4 py-3 align-top max-w-md">
                        <div className="space-y-1">
                          {log.summary && (
                            <p className="text-xs font-semibold text-neutral-950 dark:text-white">
                              {log.summary}
                            </p>
                          )}
                          <p className="text-[11px] text-neutral-500 dark:text-neutral-400 leading-relaxed line-clamp-2">
                            {log.details}
                          </p>
                          {log.metadata && (
                            <div className="flex items-center gap-1.5 pt-0.5 flex-wrap text-[10px] text-neutral-500 dark:text-neutral-400 font-mono">
                              {log.metadata.runId &&
                                log.metadata.runId !== "local-manual-run" && (
                                  <span className="bg-neutral-50 dark:bg-[#191919] border border-neutral-200 dark:border-white/10 px-1.5 py-0.5 rounded">
                                    Run #{log.metadata.runId}
                                  </span>
                                )}
                              {log.metadata.sha && log.metadata.sha !== "local" && (
                                <span className="bg-neutral-50 dark:bg-[#191919] border border-neutral-200 dark:border-white/10 px-1.5 py-0.5 rounded">
                                  {log.metadata.sha}
                                </span>
                              )}
                              {typeof log.metadata.durationMs === "number" && (
                                <span className="bg-neutral-50 dark:bg-[#191919] border border-neutral-200 dark:border-white/10 px-1.5 py-0.5 rounded">
                                  {(log.metadata.durationMs / 1000).toFixed(1)}s
                                </span>
                              )}
                              {typeof log.metadata.totalModels === "number" && (
                                <span className="bg-neutral-50 dark:bg-[#191919] border border-neutral-200 dark:border-white/10 px-1.5 py-0.5 rounded">
                                  {log.metadata.totalModels} models
                                </span>
                              )}
                            </div>
                          )}
                        </div>
                      </td>

                      <td className="px-4 py-3 align-top whitespace-nowrap">
                        <div className="flex items-center gap-1.5 text-neutral-600 dark:text-neutral-300">
                          {isActionBot ? (
                            <>
                              <Bot size={13} className="text-neutral-500 dark:text-neutral-400" />
                              <span className="font-mono text-[11px] font-medium">
                                github-actions[bot]
                              </span>
                            </>
                          ) : (
                            <>
                              <div className="w-4 h-4 rounded-full bg-neutral-950 text-white dark:bg-white dark:text-neutral-950 flex items-center justify-center text-[9px] font-semibold">
                                {(log.adminEmail[0] || "A").toUpperCase()}
                              </div>
                              <span
                                className="font-mono text-[11px] truncate max-w-[130px]"
                                title={log.adminEmail}
                              >
                                {log.adminEmail}
                              </span>
                            </>
                          )}
                        </div>
                      </td>

                      <td className="px-4 py-3 align-top text-right font-mono text-[11px] text-neutral-500 dark:text-neutral-400 whitespace-nowrap tabular-nums">
                        <div>{new Date(log.timestamp).toLocaleTimeString()}</div>
                        <div className="text-[10px] opacity-75">
                          {new Date(log.timestamp).toLocaleDateString()}
                        </div>
                      </td>

                      <td className="px-3 py-3 align-top text-center">
                        <button
                          type="button"
                          onClick={() => onInspectLog(log)}
                          className="p-1.5 rounded-md hover:bg-neutral-100 dark:hover:bg-white/[0.06] text-neutral-500 hover:text-neutral-950 dark:hover:text-white transition-colors cursor-pointer"
                          title="Inspect JSON payload"
                        >
                          <Code size={14} />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};

interface PipelineCardProps {
  title: string;
  schedule: string;
  icon: React.ReactNode;
  selected: boolean;
  runCount: number;
  latestRun?: AuditLogItem;
  filterLabel: string;
  onClick: () => void;
}

const PipelineCard: React.FC<PipelineCardProps> = ({
  title,
  schedule,
  icon,
  selected,
  runCount,
  latestRun,
  filterLabel,
  onClick,
}) => (
  <button
    type="button"
    onClick={onClick}
    className={`w-full text-left p-4 rounded-lg border transition-colors cursor-pointer ${
      selected
        ? "border-neutral-950 dark:border-white bg-neutral-50 dark:bg-[#191919]"
        : "border-neutral-200 dark:border-white/10 bg-white dark:bg-[#121212] hover:border-neutral-400 dark:hover:border-white/25"
    }`}
  >
    <div className="flex items-start justify-between gap-2">
      <div className="flex items-center gap-2.5">
        <div
          className={`w-8 h-8 rounded-md border flex items-center justify-center shrink-0 ${
            selected
              ? "bg-neutral-950 text-white border-neutral-950 dark:bg-white dark:text-neutral-950 dark:border-white"
              : "bg-neutral-50 dark:bg-[#191919] border-neutral-200 dark:border-white/10 text-neutral-700 dark:text-neutral-300"
          }`}
        >
          {icon}
        </div>
        <div>
          <h3 className="text-xs font-semibold text-neutral-950 dark:text-white">
            {title}
          </h3>
          <p className="text-[11px] text-neutral-500 dark:text-neutral-400">
            {schedule}
          </p>
        </div>
      </div>

      {latestRun ? (
        <span
          className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md text-[10px] font-medium border ${
            latestRun.status === "error"
              ? "bg-rose-500/10 text-rose-700 dark:text-rose-400 border-rose-500/25"
              : "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border-emerald-500/25"
          }`}
        >
          <span
            className={`w-1.5 h-1.5 rounded-full ${
              latestRun.status === "error" ? "bg-rose-500" : "bg-emerald-500"
            }`}
          />
          {latestRun.status === "error" ? "Failed" : "Operational"}
        </span>
      ) : (
        <span className="text-[10px] text-neutral-500 bg-neutral-50 dark:bg-[#191919] border border-neutral-200 dark:border-white/10 px-2 py-0.5 rounded-md">
          Scheduled
        </span>
      )}
    </div>

    <div className="mt-3 pt-2.5 border-t border-neutral-100 dark:border-white/[0.08] text-xs">
      {latestRun ? (
        <div className="space-y-1">
          <p className="text-[11px] font-medium text-neutral-800 dark:text-neutral-200 truncate">
            {latestRun.summary || latestRun.details}
          </p>
          <div className="flex items-center justify-between text-[10px] text-neutral-500 dark:text-neutral-400">
            <span className="font-mono tabular-nums">
              Last run: {new Date(latestRun.timestamp).toLocaleTimeString()} (
              {new Date(latestRun.timestamp).toLocaleDateString()})
            </span>
            <span className="text-neutral-950 dark:text-white font-semibold">
              {selected ? filterLabel : `View ${runCount} runs →`}
            </span>
          </div>
        </div>
      ) : (
        <p className="text-[11px] text-neutral-500 dark:text-neutral-400">
          No execution history recorded in this session.
        </p>
      )}
    </div>
  </button>
);

import { safeHttpUrl } from '../../shared/lib/safeHttpUrl';
import { EntryLogo } from "../../shared/ui/EcosystemLogo";
import React, { useState } from "react";
import {
  Check,
  CheckCheck,
  CheckCircle2,
  CheckSquare,
  ChevronDown,
  ChevronUp,
  Copy,
  Download,
  ExternalLink,
  Info,
  Layers,
  Search,
  Sparkles,
  Square,
  Terminal,
  Trash2,
} from "lucide-react";
import type { Entry } from "../../types";
import { typeBadge, useTokens } from "../../shared/lib/theme";

interface AdminReviewQueueSectionProps {
  pendingEntries: Entry[];
  filteredSubmissions: Entry[];
  approvedCount: number;
  selectedSubmissions: Set<string>;
  submissionsSearch: string;
  onSubmissionsSearchChange: (val: string) => void;
  submissionsTypeFilter: string;
  onSubmissionsTypeFilterChange: (val: string) => void;
  actioningId: string | null;
  onToggleSelectAll: () => void;
  onToggleSelectOne: (name: string) => void;
  onClearSelection: () => void;
  onApproveOne: (entry: Entry) => void;
  onRejectOne: (name: string) => void;
  onBatchApprove: (names?: string[]) => void;
  onBatchReject: (names?: string[]) => void;
  onConfirmBatchApproveAll: () => void;
  onConfirmBatchRejectAll: () => void;
  onInspectSpecs: (entry: Entry) => void;
  onOpenSyncCenter: () => void;
  onExportQueue: (items: Entry[], filename: string) => void;
  onBrowseCatalog: () => void;
}

function isNewSubmission(createdAt?: string): boolean {
  if (!createdAt) return false;
  const created = new Date(createdAt);
  const diffMs = Date.now() - created.getTime();
  return diffMs / (1000 * 60 * 60 * 24) <= 2;
}

export const AdminReviewQueueSection: React.FC<AdminReviewQueueSectionProps> = ({
  pendingEntries,
  filteredSubmissions,
  approvedCount,
  selectedSubmissions,
  submissionsSearch,
  onSubmissionsSearchChange,
  submissionsTypeFilter,
  onSubmissionsTypeFilterChange,
  actioningId,
  onToggleSelectAll,
  onToggleSelectOne,
  onClearSelection,
  onApproveOne,
  onRejectOne,
  onBatchApprove,
  onBatchReject,
  onConfirmBatchApproveAll,
  onConfirmBatchRejectAll,
  onInspectSpecs,
  onOpenSyncCenter,
  onExportQueue,
  onBrowseCatalog,
}) => {
  const t = useTokens();
  const [expandedName, setExpandedName] = useState<string | null>(null);
  const [copiedCodeKey, setCopiedCodeKey] = useState<string | null>(null);

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-lg font-semibold tracking-[-0.02em] text-neutral-950 dark:text-white">
              Review queue
            </h2>
            {pendingEntries.length > 0 ? (
              <span className="px-2 py-0.5 rounded-md text-[11px] font-medium bg-amber-500/10 text-amber-800 dark:text-amber-300 border border-amber-500/30">
                {pendingEntries.length} awaiting audit
              </span>
            ) : (
              <span className="px-2 py-0.5 rounded-md text-[11px] font-medium bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border border-emerald-500/25">
                Up to date
              </span>
            )}
          </div>
          <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-0.5">
            Audit community submissions and Daily Pulse discoveries with optimistic publishing and rollback safety.
          </p>
        </div>

        {pendingEntries.length > 0 && (
          <div className="flex items-center gap-2 flex-wrap">
            <button
              type="button"
              onClick={onOpenSyncCenter}
              className="px-3 py-1.5 rounded-md text-xs font-medium border border-neutral-300 dark:border-white/15 bg-white dark:bg-[#121212] hover:bg-neutral-50 dark:hover:bg-white/[0.06] text-neutral-800 dark:text-neutral-200 cursor-pointer transition-colors inline-flex items-center gap-1.5"
            >
              <Terminal size={13} className="text-neutral-500 dark:text-neutral-400" />
              Sync center
            </button>
            <button
              type="button"
              onClick={() => onExportQueue(pendingEntries, "aiverse_pending_queue")}
              className="px-3 py-1.5 rounded-md text-xs font-medium border border-neutral-300 dark:border-white/15 bg-white dark:bg-[#121212] hover:bg-neutral-50 dark:hover:bg-white/[0.06] text-neutral-700 dark:text-neutral-300 cursor-pointer transition-colors inline-flex items-center gap-1.5"
            >
              <Download size={13} />
              Export JSON
            </button>
            <button
              type="button"
              onClick={() => {
                if (selectedSubmissions.size > 0) {
                  onBatchApprove(Array.from(selectedSubmissions));
                } else {
                  onConfirmBatchApproveAll();
                }
              }}
              className="px-3.5 py-1.5 rounded-md text-xs font-semibold bg-neutral-950 text-white hover:bg-neutral-800 dark:bg-white dark:text-neutral-950 dark:hover:bg-neutral-200 cursor-pointer transition-colors inline-flex items-center gap-1.5"
            >
              <CheckCheck size={14} />
              {selectedSubmissions.size > 0
                ? `Approve selected (${selectedSubmissions.size})`
                : `Approve all (${pendingEntries.length})`}
            </button>
            <button
              type="button"
              onClick={() => {
                if (selectedSubmissions.size > 0) {
                  onBatchReject(Array.from(selectedSubmissions));
                } else {
                  onConfirmBatchRejectAll();
                }
              }}
              className="px-3 py-1.5 rounded-md text-xs font-medium text-rose-600 dark:text-rose-400 border border-rose-500/30 hover:bg-rose-50 dark:hover:bg-rose-500/10 cursor-pointer transition-colors"
            >
              {selectedSubmissions.size > 0
                ? `Purge selected (${selectedSubmissions.size})`
                : "Purge all"}
            </button>
          </div>
        )}
      </div>

      {/* Optimistic Info Strip */}
      {pendingEntries.length > 0 && (
        <div className="p-3.5 rounded-lg border border-neutral-200 dark:border-white/10 bg-neutral-50/80 dark:bg-[#121212] text-xs text-neutral-700 dark:text-neutral-300 flex items-start justify-between gap-3">
          <div className="flex items-start gap-2.5">
            <Info size={15} className="shrink-0 mt-0.5 text-neutral-500 dark:text-neutral-400" />
            <p className="leading-relaxed">
              <strong className="text-neutral-950 dark:text-white">Optimistic publishing active:</strong> Approvals update existing database rows first and only insert missing pulse discoveries, with instant Undo and automatic rollback on error. Run{" "}
              <code className="font-mono text-[11px] px-1 py-0.5 rounded bg-neutral-100 dark:bg-[#191919] border border-neutral-200 dark:border-white/10">npm run approve:pending</code> to sync static files.
            </p>
          </div>
          <button
            type="button"
            onClick={onOpenSyncCenter}
            className="shrink-0 px-2.5 py-1 rounded-md border border-neutral-300 dark:border-white/15 bg-white dark:bg-[#191919] hover:bg-neutral-100 dark:hover:bg-white/[0.08] text-[11px] font-medium text-neutral-900 dark:text-white transition-colors cursor-pointer"
          >
            Details →
          </button>
        </div>
      )}

      {/* Search & Category Chips */}
      {pendingEntries.length > 0 && (
        <div className="p-3.5 rounded-lg border border-neutral-200 dark:border-white/10 bg-white dark:bg-[#121212] flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="relative flex-1 max-w-sm w-full">
            <Search
              size={14}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-neutral-400 dark:text-neutral-500"
            />
            <input
              type="text"
              value={submissionsSearch}
              onChange={(e) => onSubmissionsSearchChange(e.target.value)}
              placeholder="Search by resource, organization or task..."
              className="w-full pl-9 pr-3 py-1.5 rounded-md border border-neutral-300 dark:border-white/15 bg-white dark:bg-[#121212] text-xs text-neutral-950 dark:text-white placeholder:text-neutral-400 dark:placeholder:text-neutral-500 outline-none focus:border-neutral-500 focus:ring-2 focus:ring-neutral-500/15"
            />
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {(["All", "Model", "Framework", "Dataset", "Platform", "AI"] as const).map(
              (cat) => {
                const active = submissionsTypeFilter === cat;
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => onSubmissionsTypeFilterChange(cat)}
                    className={`px-2.5 py-1 rounded-md text-[11px] font-medium transition-colors cursor-pointer border ${
                      active
                        ? "bg-neutral-950 text-white border-neutral-950 dark:bg-white dark:text-neutral-950 dark:border-white font-semibold"
                        : "text-neutral-600 dark:text-neutral-400 border-neutral-200 dark:border-white/10 hover:border-neutral-400 dark:hover:border-white/25 hover:text-neutral-950 dark:hover:text-white"
                    }`}
                  >
                    {cat === "All" ? `All (${pendingEntries.length})` : cat}
                  </button>
                );
              },
            )}
          </div>
        </div>
      )}

      {/* Empty State or Table */}
      {filteredSubmissions.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-16 px-4 gap-4 text-center border border-dashed rounded-lg border-neutral-300 dark:border-white/15 bg-white dark:bg-[#121212]">
          <div className="w-12 h-12 rounded-lg flex items-center justify-center bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border border-emerald-500/25">
            <Sparkles size={20} />
          </div>
          <div className="space-y-1.5">
            <div className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md text-[10px] font-medium bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border border-emerald-500/25">
              <CheckCircle2 size={11} /> 100% up to date
            </div>
            <h3 className="text-base font-semibold tracking-[-0.02em] text-neutral-950 dark:text-white">
              Review queue is pristine
            </h3>
            <p className="text-xs max-w-md text-neutral-500 dark:text-neutral-400 leading-relaxed">
              All community submissions and Daily Pulse discoveries have been audited and deployed to the live catalog.
            </p>
          </div>
          <div className="flex items-center gap-2 pt-1 flex-wrap justify-center">
            <button
              type="button"
              onClick={onBrowseCatalog}
              className="px-4 py-2 rounded-md text-xs font-semibold bg-neutral-950 text-white hover:bg-neutral-800 dark:bg-white dark:text-neutral-950 dark:hover:bg-neutral-200 transition-colors cursor-pointer inline-flex items-center gap-1.5"
            >
              <Layers size={14} />
              Browse catalog ({approvedCount})
            </button>
            <button
              type="button"
              onClick={onOpenSyncCenter}
              className="px-4 py-2 rounded-md text-xs font-medium border border-neutral-300 dark:border-white/15 bg-white dark:bg-[#121212] hover:bg-neutral-50 dark:hover:bg-white/[0.06] text-neutral-800 dark:text-neutral-200 transition-colors cursor-pointer inline-flex items-center gap-1.5"
            >
              <Terminal size={14} className="text-neutral-500 dark:text-neutral-400" />
              Codebase sync
            </button>
          </div>
        </div>
      ) : (
        <div className="rounded-lg border border-neutral-200 dark:border-white/10 bg-white dark:bg-[#121212] overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-neutral-200 dark:border-white/10 bg-neutral-50/80 dark:bg-[#0e0e0e] text-[11px] font-medium text-neutral-500 dark:text-neutral-400">
                  <th className="w-10 px-3 py-2.5 text-center">
                    <button
                      type="button"
                      onClick={onToggleSelectAll}
                      title={
                        selectedSubmissions.size === filteredSubmissions.length
                          ? "Deselect all"
                          : "Select all"
                      }
                      aria-label={
                        selectedSubmissions.size === filteredSubmissions.length
                          ? "Deselect all submissions"
                          : "Select all submissions"
                      }
                      className="text-neutral-500 hover:text-neutral-950 dark:hover:text-white cursor-pointer"
                    >
                      {selectedSubmissions.size > 0 &&
                      selectedSubmissions.size === filteredSubmissions.length ? (
                        <CheckSquare size={15} className="text-neutral-950 dark:text-white" />
                      ) : selectedSubmissions.size > 0 ? (
                        <div className="w-3.5 h-3.5 rounded-xs border-2 border-neutral-950 dark:border-white flex items-center justify-center mx-auto">
                          <div className="w-2 h-0.5 bg-neutral-950 dark:bg-white" />
                        </div>
                      ) : (
                        <Square size={15} />
                      )}
                    </button>
                  </th>
                  <th className="px-3 py-2.5">Resource</th>
                  <th className="px-3 py-2.5">Organization</th>
                  <th className="px-3 py-2.5">Category</th>
                  <th className="px-3 py-2.5">Task</th>
                  <th className="px-3 py-2.5">Submitter</th>
                  <th className="px-3 py-2.5">License & size</th>
                  <th className="px-4 py-2.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-100 dark:divide-white/[0.06] text-xs">
                {filteredSubmissions.map((entry) => {
                  const isNew = isNewSubmission(entry.created_at);
                  const isSelected = selectedSubmissions.has(entry.name);
                  const isExpanded = expandedName === entry.name;

                  return (
                    <React.Fragment key={entry.name}>
                      <tr
                        className={`transition-colors ${
                          isSelected
                            ? "bg-neutral-100/80 dark:bg-white/[0.06]"
                            : "hover:bg-neutral-50/80 dark:hover:bg-white/[0.03]"
                        }`}
                      >
                        <td className="w-10 px-3 py-3 text-center">
                          <button
                            type="button"
                            onClick={() => onToggleSelectOne(entry.name)}
                            aria-label={`Select ${entry.name}`}
                            className="text-neutral-400 hover:text-neutral-950 dark:hover:text-white cursor-pointer"
                          >
                            {isSelected ? (
                              <CheckSquare size={15} className="text-neutral-950 dark:text-white" />
                            ) : (
                              <Square size={15} />
                            )}
                          </button>
                        </td>
                        <td className="px-3 py-3">
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => setExpandedName(isExpanded ? null : entry.name)}
                              className="p-1 rounded-md hover:bg-neutral-200/70 dark:hover:bg-white/10 text-neutral-500 hover:text-neutral-950 dark:hover:text-white cursor-pointer transition-colors"
                              title={isExpanded ? "Collapse specs" : "Expand inline specs"}
                              aria-label={isExpanded ? `Collapse ${entry.name}` : `Expand ${entry.name}`}
                            >
                              {isExpanded ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
                            </button>
                            <button
                              type="button"
                              onClick={() => onInspectSpecs(entry)}
                              className="inline-flex items-center gap-2 font-semibold text-neutral-950 dark:text-white hover:underline underline-offset-2 cursor-pointer text-left"
                            >
                              <EntryLogo entry={entry} size={20} />
                              <span>{entry.name}</span>
                            </button>
                            {isNew && (
                              <span className="px-1.5 py-0.5 rounded text-[9px] font-mono font-semibold bg-neutral-950 text-white dark:bg-white dark:text-neutral-950">
                                NEW
                              </span>
                            )}
                          </div>
                        </td>
                        <td className="px-3 py-3 text-neutral-600 dark:text-neutral-300">
                          {entry.org || "Independent"}
                        </td>
                        <td className="px-3 py-3">
                          <span
                            className={`text-[10px] font-medium px-2 py-0.5 rounded-md border ${typeBadge(
                              entry.type,
                              t,
                            )}`}
                          >
                            {entry.type}
                          </span>
                        </td>
                        <td className="px-3 py-3 text-neutral-600 dark:text-neutral-300">
                          {entry.task}
                        </td>
                        <td className="px-3 py-3">
                          {entry.submitted_by === "daily-pulse-bot" ? (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-medium bg-neutral-50 dark:bg-[#191919] text-neutral-700 dark:text-neutral-300 border border-neutral-200 dark:border-white/10">
                              <Sparkles size={10} />
                              Daily Pulse Bot
                            </span>
                          ) : (
                            <span className="text-neutral-600 dark:text-neutral-300">
                              Community member
                            </span>
                          )}
                        </td>
                        <td className="px-3 py-3 text-neutral-500 dark:text-neutral-400">
                          {entry.license || "Open"} · {entry.size || "—"}
                        </td>
                        <td className="px-4 py-3 text-right">
                          <div className="flex items-center justify-end gap-1.5">
                            <button
                              type="button"
                              onClick={() => onInspectSpecs(entry)}
                              className="px-2.5 py-1 rounded-md text-[11px] font-medium border border-neutral-300 dark:border-white/15 bg-white dark:bg-[#121212] text-neutral-800 dark:text-neutral-200 hover:bg-neutral-50 dark:hover:bg-white/[0.06] transition-colors cursor-pointer"
                            >
                              Inspect
                            </button>
                            <button
                              type="button"
                              onClick={() => onApproveOne(entry)}
                              disabled={actioningId === entry.name}
                              className="px-2.5 py-1 rounded-md text-[11px] font-semibold bg-neutral-950 text-white hover:bg-neutral-800 dark:bg-white dark:text-neutral-950 dark:hover:bg-neutral-200 transition-colors cursor-pointer disabled:opacity-50"
                            >
                              {actioningId === entry.name ? "..." : "Approve"}
                            </button>
                            <button
                              type="button"
                              onClick={() => onRejectOne(entry.name)}
                              disabled={actioningId === entry.name}
                              className="p-1.5 rounded-md text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-500/10 transition-colors cursor-pointer disabled:opacity-50"
                              title="Reject submission"
                            >
                              <Trash2 size={13} />
                            </button>
                          </div>
                        </td>
                      </tr>

                      {isExpanded && (
                        <tr className="bg-neutral-50/70 dark:bg-[#0e0e0e]">
                          <td
                            colSpan={8}
                            className="px-6 py-4 border-b border-neutral-200 dark:border-white/10"
                          >
                            <div className="space-y-3 max-w-4xl">
                              <div>
                                <span className="text-[11px] font-medium text-neutral-500 dark:text-neutral-400">
                                  Summary
                                </span>
                                <p className="mt-1 text-xs text-neutral-800 dark:text-neutral-200 leading-relaxed">
                                  {entry.summary || "No summary description provided."}
                                </p>
                              </div>

                              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-xs">
                                <div className="p-2.5 rounded-md bg-white dark:bg-[#121212] border border-neutral-200 dark:border-white/10">
                                  <span className="text-[10px] text-neutral-500 dark:text-neutral-400 block">
                                    Architecture
                                  </span>
                                  <span className="font-semibold text-neutral-900 dark:text-neutral-100">
                                    {entry.architecture || "Standard"}
                                  </span>
                                </div>
                                <div className="p-2.5 rounded-md bg-white dark:bg-[#121212] border border-neutral-200 dark:border-white/10">
                                  <span className="text-[10px] text-neutral-500 dark:text-neutral-400 block">
                                    Benchmarks
                                  </span>
                                  <span className="font-semibold text-neutral-900 dark:text-neutral-100">
                                    {entry.benchmarks || "N/A"}
                                  </span>
                                </div>
                                <div className="p-2.5 rounded-md bg-white dark:bg-[#121212] border border-neutral-200 dark:border-white/10">
                                  <span className="text-[10px] text-neutral-500 dark:text-neutral-400 block">
                                    Size / scale
                                  </span>
                                  <span className="font-semibold text-neutral-900 dark:text-neutral-100">
                                    {entry.size || "Unknown"}
                                  </span>
                                </div>
                                <div className="p-2.5 rounded-md bg-white dark:bg-[#121212] border border-neutral-200 dark:border-white/10">
                                  <span className="text-[10px] text-neutral-500 dark:text-neutral-400 block">
                                    Documentation
                                  </span>
                                  {entry.url ? (
                                    <a
                                      href={safeHttpUrl(entry.url) || undefined}
                                      target="_blank"
                                      rel="noopener noreferrer"
                                      className="font-semibold text-neutral-950 dark:text-white underline underline-offset-2 inline-flex items-center gap-1"
                                    >
                                      Open URL <ExternalLink size={11} />
                                    </a>
                                  ) : (
                                    <span className="text-neutral-400">None</span>
                                  )}
                                </div>
                              </div>

                              {entry.usage && (
                                <div>
                                  <div className="flex items-center justify-between mb-1">
                                    <span className="text-[11px] font-medium text-neutral-500 dark:text-neutral-400">
                                      Quickstart snippet
                                    </span>
                                    <button
                                      type="button"
                                      onClick={() => {
                                        navigator.clipboard.writeText(entry.usage || "");
                                        setCopiedCodeKey(entry.name);
                                        setTimeout(() => setCopiedCodeKey(null), 2000);
                                      }}
                                      className="inline-flex items-center gap-1 text-[11px] text-neutral-700 dark:text-neutral-300 hover:text-neutral-950 dark:hover:text-white hover:underline underline-offset-2 cursor-pointer"
                                    >
                                      {copiedCodeKey === entry.name ? (
                                        <>
                                          <Check size={12} className="text-emerald-500" />
                                          Copied
                                        </>
                                      ) : (
                                        <>
                                          <Copy size={12} />
                                          Copy
                                        </>
                                      )}
                                    </button>
                                  </div>
                                  <pre className="p-3 rounded-md bg-neutral-950 text-neutral-200 font-mono text-[11px] leading-relaxed overflow-x-auto max-h-36 border border-white/10">
                                    {entry.usage}
                                  </pre>
                                </div>
                              )}

                              <div className="flex items-center justify-end gap-2 pt-1">
                                <button
                                  type="button"
                                  onClick={() => onRejectOne(entry.name)}
                                  className="px-3 py-1.5 rounded-md text-xs font-medium text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-500/10 transition-colors cursor-pointer"
                                >
                                  Reject submission
                                </button>
                                <button
                                  type="button"
                                  onClick={() => onApproveOne(entry)}
                                  className="px-4 py-1.5 rounded-md text-xs font-semibold bg-neutral-950 text-white hover:bg-neutral-800 dark:bg-white dark:text-neutral-950 dark:hover:bg-neutral-200 transition-colors cursor-pointer inline-flex items-center gap-1.5"
                                >
                                  <Check size={13} />
                                  Approve immediately
                                </button>
                              </div>
                            </div>
                          </td>
                        </tr>
                      )}
                    </React.Fragment>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Floating Batch Action Dock */}
      {selectedSubmissions.size > 0 && (
        <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-40 bg-neutral-950 dark:bg-white text-white dark:text-neutral-950 px-4 py-2.5 rounded-lg shadow-2xl border border-white/15 dark:border-neutral-200 flex items-center gap-3 animate-[fadeInUp_0.2s_ease-out] max-w-[calc(100vw-2rem)] overflow-x-auto">
          <div className="flex items-center gap-2 font-semibold text-xs shrink-0">
            <span className="w-5 h-5 rounded-md bg-white text-neutral-950 dark:bg-neutral-950 dark:text-white flex items-center justify-center text-[10px] font-mono font-bold">
              {selectedSubmissions.size}
            </span>
            <span>selected</span>
          </div>
          <div className="h-4 w-px bg-white/20 dark:bg-black/15 shrink-0" />
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => onBatchApprove(Array.from(selectedSubmissions))}
              disabled={actioningId === "batch_approve"}
              className="px-3 py-1.5 rounded-md text-xs font-semibold bg-white text-neutral-950 hover:bg-neutral-200 dark:bg-neutral-950 dark:text-white dark:hover:bg-neutral-800 transition-colors cursor-pointer inline-flex items-center gap-1.5"
            >
              <CheckCheck size={13} />
              Approve
            </button>
            <button
              type="button"
              onClick={() => onBatchReject(Array.from(selectedSubmissions))}
              disabled={actioningId === "batch_reject"}
              className="px-3 py-1.5 rounded-md text-xs font-semibold bg-rose-600 hover:bg-rose-500 text-white transition-colors cursor-pointer inline-flex items-center gap-1.5"
            >
              <Trash2 size={13} />
              Reject
            </button>
            <button
              type="button"
              onClick={() => {
                const selectedEntries = pendingEntries.filter((e) =>
                  selectedSubmissions.has(e.name),
                );
                onExportQueue(
                  selectedEntries,
                  `aiverse_selected_submissions_${selectedSubmissions.size}`,
                );
              }}
              className="px-2.5 py-1.5 rounded-md text-xs font-medium border border-white/20 dark:border-black/15 hover:bg-white/10 dark:hover:bg-black/5 transition-colors cursor-pointer inline-flex items-center gap-1"
            >
              <Download size={13} />
              Export
            </button>
            <button
              type="button"
              onClick={onClearSelection}
              className="px-2 py-1 text-xs opacity-70 hover:opacity-100 cursor-pointer"
            >
              Clear
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

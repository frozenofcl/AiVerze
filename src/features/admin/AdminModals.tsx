import { safeHttpUrl } from '../../shared/lib/safeHttpUrl';
import { EntryLogo } from "../../shared/ui/EcosystemLogo";
import React, { useState } from "react";
import {
  AlertTriangle,
  Check,
  CheckCheck,
  CheckCircle2,
  Code,
  Copy,
  Download,
  Edit,
  ExternalLink,
  Info,
  MessageSquare,
  MessageSquareX,
  RefreshCw,
  Sparkles,
  Star,
  Terminal,
  Trash2,
  UserCog,
  X,
} from "lucide-react";
import type { Entry } from "../../types";
import type { ChatSession } from "../chat/chats";
import { taskBadge, typeBadge, useTokens } from "../../shared/lib/theme";
import type { AuditLogItem, EditingEntryState, UserProfile } from "./types";

interface AdminModalsProps {
  actioningId: string | null;
  approvedCount: number;
  staticBundleCount: number;
  pendingCount: number;
  // User Inspect
  inspectingUser: UserProfile | null;
  onCloseInspectUser: () => void;
  onOpenRoleFromInspect: (profile: UserProfile) => void;
  onOpenChatsFromInspect: (profile: UserProfile) => void;
  onOpenDeleteFromInspect: (profile: UserProfile) => void;
  // Role Manager
  roleManagingUser: UserProfile | null;
  selectedNewRole: string;
  onSelectNewRole: (role: string) => void;
  onCloseRoleManager: () => void;
  onSaveUserRole: (profile: UserProfile, newRole: string) => void;
  // Review Submission
  reviewingEntry: Entry | null;
  onCloseReviewingEntry: () => void;
  onApproveEntry: (entry: Entry) => void;
  onRequestDeleteEntry: (name: string) => void;
  // Edit / Create Asset
  editingEntry: EditingEntryState | null;
  onChangeEditingEntry: (next: EditingEntryState) => void;
  onCloseEditingEntry: () => void;
  onSubmitEditingEntry: (e: React.FormEvent) => void;
  // Delete Asset Confirm
  deleteConfirmEntry: string | null;
  onCloseDeleteConfirmEntry: () => void;
  onConfirmDeleteEntry: (name: string) => void;
  // Suspend User
  blockingUser: UserProfile | null;
  onCloseBlockingUser: () => void;
  onExecuteBlock: (profile: UserProfile, isBlocked: boolean, durationMs: number) => void;
  // Purge User Confirm
  deleteConfirmUser: UserProfile | null;
  onCloseDeleteConfirmUser: () => void;
  onConfirmDeleteUser: (profile: UserProfile) => Promise<void>;
  // Direct Delete user by ID
  directDeleteModalOpen: boolean;
  directDeleteUidInput: string;
  onChangeDirectDeleteUid: (val: string) => void;
  onCloseDirectDelete: () => void;
  onConfirmDirectDelete: (uid: string) => Promise<void>;
  // Batch Confirm
  batchConfirm: "approve" | "reject" | null;
  onCloseBatchConfirm: () => void;
  onConfirmBatchApproveAll: () => void;
  onConfirmBatchRejectAll: () => void;
  // User Chats
  chatManagingUser: UserProfile | null;
  userChatsList: ChatSession[];
  loadingUserChats: boolean;
  onCloseChatManager: () => void;
  onDeleteSingleChat: (profile: UserProfile, sessionId: string) => void;
  onRequestClearAllChats: (profile: UserProfile) => void;
  // Confirm Clear Chats
  clearChatsConfirmUser: UserProfile | null;
  onCloseClearChatsConfirm: () => void;
  onConfirmClearAllChats: (profile: UserProfile) => void;
  // Inspect Log
  inspectingLog: AuditLogItem | null;
  onCloseInspectLog: () => void;
  // Codebase Sync Center
  codebaseSyncModalOpen: boolean;
  onCloseCodebaseSync: () => void;
  onExportFullCatalog: () => void;
}

const MODAL_OVERLAY =
  "fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 dark:bg-black/75 backdrop-blur-sm animate-[fadeIn_0.15s_ease-out]";
const MODAL_CARD =
  "relative w-full rounded-xl border border-neutral-200 dark:border-white/10 bg-white dark:bg-[#121212] text-neutral-950 dark:text-neutral-50 shadow-2xl";
const INPUT_CLS =
  "w-full p-2.5 rounded-md border border-neutral-300 dark:border-white/15 bg-white dark:bg-[#121212] text-xs text-neutral-950 dark:text-white placeholder:text-neutral-400 dark:placeholder:text-neutral-500 outline-none focus:border-neutral-500 focus:ring-2 focus:ring-neutral-500/15 disabled:opacity-60";
const SELECT_CLS =
  "w-full p-2.5 rounded-md border border-neutral-300 dark:border-white/15 bg-white dark:bg-[#191919] text-xs text-neutral-950 dark:text-white outline-none focus:border-neutral-500 cursor-pointer";
const LABEL_CLS =
  "block text-[11px] font-medium text-neutral-600 dark:text-neutral-400 mb-1";
const CLOSE_BTN_CLS =
  "absolute top-4 right-4 p-1.5 rounded-md hover:bg-neutral-100 dark:hover:bg-white/[0.06] text-neutral-500 hover:text-neutral-950 dark:hover:text-white transition-colors cursor-pointer";
const BTN_PRIMARY =
  "px-4 py-2 rounded-md text-xs font-semibold bg-neutral-950 text-white hover:bg-neutral-800 dark:bg-white dark:text-neutral-950 dark:hover:bg-neutral-200 transition-colors cursor-pointer disabled:opacity-50";
const BTN_SECONDARY =
  "px-3.5 py-2 rounded-md text-xs font-medium border border-neutral-300 dark:border-white/15 bg-white dark:bg-[#121212] text-neutral-700 dark:text-neutral-300 hover:bg-neutral-50 dark:hover:bg-white/[0.06] transition-colors cursor-pointer disabled:opacity-50";
const BTN_GHOST =
  "px-4 py-2 rounded-md text-xs font-medium text-neutral-600 dark:text-neutral-400 hover:text-neutral-950 dark:hover:text-white hover:bg-neutral-100 dark:hover:bg-white/[0.06] transition-colors cursor-pointer disabled:opacity-50";
const BTN_DANGER =
  "px-4 py-2 rounded-md text-xs font-semibold bg-rose-600 hover:bg-rose-500 text-white transition-colors cursor-pointer disabled:opacity-50";
const SUBTLE_BOX =
  "rounded-lg bg-neutral-50 dark:bg-[#191919] border border-neutral-200 dark:border-white/10";

export const AdminModals: React.FC<AdminModalsProps> = ({
  actioningId,
  approvedCount,
  staticBundleCount,
  pendingCount,
  inspectingUser,
  onCloseInspectUser,
  onOpenRoleFromInspect,
  onOpenChatsFromInspect,
  onOpenDeleteFromInspect,
  roleManagingUser,
  selectedNewRole,
  onSelectNewRole,
  onCloseRoleManager,
  onSaveUserRole,
  reviewingEntry,
  onCloseReviewingEntry,
  onApproveEntry,
  onRequestDeleteEntry,
  editingEntry,
  onChangeEditingEntry,
  onCloseEditingEntry,
  onSubmitEditingEntry,
  deleteConfirmEntry,
  onCloseDeleteConfirmEntry,
  onConfirmDeleteEntry,
  blockingUser,
  onCloseBlockingUser,
  onExecuteBlock,
  deleteConfirmUser,
  onCloseDeleteConfirmUser,
  onConfirmDeleteUser,
  directDeleteModalOpen,
  directDeleteUidInput,
  onChangeDirectDeleteUid,
  onCloseDirectDelete,
  onConfirmDirectDelete,
  batchConfirm,
  onCloseBatchConfirm,
  onConfirmBatchApproveAll,
  onConfirmBatchRejectAll,
  chatManagingUser,
  userChatsList,
  loadingUserChats,
  onCloseChatManager,
  onDeleteSingleChat,
  onRequestClearAllChats,
  clearChatsConfirmUser,
  onCloseClearChatsConfirm,
  onConfirmClearAllChats,
  inspectingLog,
  onCloseInspectLog,
  codebaseSyncModalOpen,
  onCloseCodebaseSync,
  onExportFullCatalog,
}) => {
  const t = useTokens();
  const [copiedLogJson, setCopiedLogJson] = useState(false);
  const [copiedSyncCmd, setCopiedSyncCmd] = useState(false);

  return (
    <>
      {/* 1. Read-Only User Account Overview */}
      {inspectingUser && (
        <div className={MODAL_OVERLAY} onClick={onCloseInspectUser}>
          <div
            className={`${MODAL_CARD} max-w-lg p-6 space-y-4`}
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={onCloseInspectUser}
              className={CLOSE_BTN_CLS}
            >
              <X size={16} />
            </button>

            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-full overflow-hidden bg-neutral-100 dark:bg-[#191919] border border-neutral-200 dark:border-white/10 flex items-center justify-center font-semibold text-base text-neutral-950 dark:text-white shrink-0">
                {inspectingUser.avatarUrl ? (
                  <img
                    src={inspectingUser.avatarUrl}
                    alt=""
                    className="w-full h-full object-cover"
                  />
                ) : (
                  inspectingUser.displayName[0]?.toUpperCase() || "U"
                )}
              </div>
              <div className="min-w-0">
                <h3 className="text-base font-semibold tracking-[-0.02em] text-neutral-950 dark:text-white truncate">
                  {inspectingUser.displayName}
                </h3>
                <p className="text-xs font-mono text-neutral-500 dark:text-neutral-400 truncate">
                  {inspectingUser.username}
                </p>
              </div>
            </div>

            <div className={`p-3.5 ${SUBTLE_BOX} space-y-2 text-xs`}>
              <div className="flex justify-between gap-2">
                <span className="text-neutral-500 dark:text-neutral-400">User key / UID</span>
                <span className="font-mono text-neutral-950 dark:text-white truncate max-w-[260px]">
                  {inspectingUser.userKey}
                </span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-neutral-500 dark:text-neutral-400">Role</span>
                <span className="capitalize font-semibold text-neutral-950 dark:text-white">
                  {inspectingUser.role}
                </span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-neutral-500 dark:text-neutral-400">Access status</span>
                <span>
                  {inspectingUser.deletionRequested ? (
                    <span className="text-rose-600 dark:text-rose-400 font-semibold">Deletion requested</span>
                  ) : inspectingUser.isBlocked ? (
                    <span className="text-amber-700 dark:text-amber-400 font-semibold">Suspended</span>
                  ) : (
                    <span className="text-emerald-700 dark:text-emerald-400 font-semibold">Active</span>
                  )}
                </span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-neutral-500 dark:text-neutral-400">Last updated</span>
                <span className="font-mono text-neutral-950 dark:text-white">
                  {new Date(inspectingUser.updatedAt).toLocaleString()}
                </span>
              </div>
            </div>

            {inspectingUser.interests.length > 0 && (
              <div className="space-y-1.5">
                <span className="text-[11px] font-medium text-neutral-500 dark:text-neutral-400">
                  Focus areas
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {inspectingUser.interests.map((interest) => (
                    <span
                      key={interest}
                      className="px-2 py-0.5 rounded-md text-[11px] bg-neutral-50 dark:bg-[#191919] text-neutral-700 dark:text-neutral-300 border border-neutral-200 dark:border-white/10"
                    >
                      {interest}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {inspectingUser.description && (
              <div className="space-y-1 text-xs">
                <span className="text-[11px] font-medium text-neutral-500 dark:text-neutral-400">
                  Bio & note (read-only)
                </span>
                <p className={`p-3 ${SUBTLE_BOX} text-neutral-700 dark:text-neutral-300 leading-relaxed`}>
                  {inspectingUser.description}
                </p>
              </div>
            )}

            {inspectingUser.deletionRequested && (
              <div className="p-3 rounded-lg border border-amber-500/30 bg-amber-500/10 text-xs space-y-1 text-amber-800 dark:text-amber-200">
                <div className="font-semibold flex items-center gap-1.5">
                  <AlertTriangle size={13} />
                  Pending deletion request
                </div>
                <p className="italic">
                  &ldquo;{inspectingUser.deletionReason || "No specific reason provided."}&rdquo;
                </p>
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-neutral-200 dark:border-white/[0.08]">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => onOpenRoleFromInspect(inspectingUser)}
                  className={BTN_SECONDARY}
                >
                  Change role
                </button>
                <button
                  type="button"
                  onClick={() => onOpenChatsFromInspect(inspectingUser)}
                  className={`${BTN_SECONDARY} inline-flex items-center gap-1.5`}
                >
                  <MessageSquare size={13} />
                  User chats
                </button>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={onCloseInspectUser}
                  className={BTN_GHOST}
                >
                  Close
                </button>
                <button
                  type="button"
                  onClick={() => onOpenDeleteFromInspect(inspectingUser)}
                  className={BTN_DANGER}
                >
                  Delete user
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 2. Change Enterprise Role */}
      {roleManagingUser && (
        <div className={MODAL_OVERLAY} onClick={onCloseRoleManager}>
          <div
            className={`${MODAL_CARD} max-w-md p-6 space-y-4`}
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={onCloseRoleManager}
              className={CLOSE_BTN_CLS}
            >
              <X size={16} />
            </button>

            <div className="flex items-center gap-3">
              <div className={`p-2 rounded-md border border-neutral-200 dark:border-white/10 bg-neutral-50 dark:bg-[#191919] text-neutral-900 dark:text-white`}>
                <UserCog size={18} />
              </div>
              <div>
                <h3 className="text-base font-semibold tracking-[-0.02em] text-neutral-950 dark:text-white">
                  Assign IAM role
                </h3>
                <p className="text-xs text-neutral-500 dark:text-neutral-400">
                  Configure permissions for{" "}
                  <strong className="text-neutral-950 dark:text-white">
                    {roleManagingUser.displayName}
                  </strong>
                </p>
              </div>
            </div>

            <div className="space-y-1.5 pt-1 text-xs max-h-[50vh] overflow-y-auto pr-1">
              {[
                { id: "developer", label: "Developer", desc: "Can submit tools, write reviews, and compare models" },
                { id: "researcher", label: "AI Researcher", desc: "Benchmark verification and evaluation permissions" },
                { id: "designer", label: "UI/UX Designer", desc: "Design evaluation and ecosystem review" },
                { id: "pm", label: "Product Manager", desc: "Roadmap and product lifecycle evaluation" },
                { id: "founder", label: "Founder / Executive", desc: "Venture and strategic project access" },
                { id: "creator", label: "Content Creator", desc: "Media and tutorial contribution permissions" },
                { id: "other", label: "General Member", desc: "Standard community access" },
              ].map((r) => (
                <label
                  key={r.id}
                  className={`p-3 rounded-lg border flex items-start gap-2.5 cursor-pointer transition-colors ${
                    selectedNewRole === r.id
                      ? "border-neutral-950 dark:border-white bg-neutral-50 dark:bg-[#191919]"
                      : "border-neutral-200 dark:border-white/10 hover:bg-neutral-50 dark:hover:bg-white/[0.03]"
                  }`}
                >
                  <input
                    type="radio"
                    name="role-select"
                    checked={selectedNewRole === r.id}
                    onChange={() => onSelectNewRole(r.id)}
                    className="mt-0.5 accent-neutral-950 dark:accent-white"
                  />
                  <div>
                    <span className="font-semibold text-neutral-950 dark:text-white">
                      {r.label}
                    </span>
                    <p className="text-[11px] text-neutral-500 dark:text-neutral-400 mt-0.5">
                      {r.desc}
                    </p>
                  </div>
                </label>
              ))}
            </div>

            <div className="flex justify-end gap-2 pt-3 border-t border-neutral-200 dark:border-white/[0.08]">
              <button
                type="button"
                onClick={onCloseRoleManager}
                className={BTN_GHOST}
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={actioningId === roleManagingUser.userKey}
                onClick={() => onSaveUserRole(roleManagingUser, selectedNewRole)}
                className={BTN_PRIMARY}
              >
                {actioningId === roleManagingUser.userKey ? "Saving..." : "Save role"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 3. Inspect Pending Submission */}
      {reviewingEntry && (
        <div className={MODAL_OVERLAY} onClick={onCloseReviewingEntry}>
          <div
            className={`${MODAL_CARD} max-w-2xl p-6 space-y-4 max-h-[85vh] overflow-y-auto`}
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={onCloseReviewingEntry}
              className={CLOSE_BTN_CLS}
            >
              <X size={16} />
            </button>

            <div className="flex items-center gap-3">
              <EntryLogo entry={reviewingEntry} size={40} />
              <div>
                <h3 className="text-lg font-semibold tracking-[-0.02em] text-neutral-950 dark:text-white">
                  {reviewingEntry.name}
                </h3>
                <p className="text-xs text-neutral-500 dark:text-neutral-400">
                  {reviewingEntry.org || "Independent organization"} · Released{" "}
                  {reviewingEntry.year}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap gap-1.5">
              <span
                className={`text-[10px] font-medium px-2 py-0.5 rounded-md border ${typeBadge(
                  reviewingEntry.type,
                  t,
                )}`}
              >
                {reviewingEntry.type}
              </span>
              <span
                className={`text-[10px] font-medium px-2 py-0.5 rounded-md border ${taskBadge(
                  reviewingEntry.task,
                  t,
                )}`}
              >
                {reviewingEntry.task}
              </span>
              <span className="text-[10px] px-2 py-0.5 rounded-md border border-neutral-200 dark:border-white/10 bg-neutral-50 dark:bg-[#191919] text-neutral-600 dark:text-neutral-300">
                License: {reviewingEntry.license || "Open"}
              </span>
              <span className="text-[10px] px-2 py-0.5 rounded-md border border-neutral-200 dark:border-white/10 bg-neutral-50 dark:bg-[#191919] text-neutral-600 dark:text-neutral-300">
                Size: {reviewingEntry.size || "—"}
              </span>
            </div>

            <div className="space-y-3 text-xs text-neutral-700 dark:text-neutral-300">
              <div>
                <label className={LABEL_CLS}>Summary</label>
                <p className={`p-3 ${SUBTLE_BOX} leading-relaxed`}>
                  {reviewingEntry.summary}
                </p>
              </div>

              {reviewingEntry.architecture && (
                <div>
                  <label className={LABEL_CLS}>Architecture</label>
                  <p className={`p-2.5 ${SUBTLE_BOX}`}>
                    {reviewingEntry.architecture}
                  </p>
                </div>
              )}

              {reviewingEntry.benchmarks && (
                <div>
                  <label className={LABEL_CLS}>Benchmarks</label>
                  <p className={`p-2.5 ${SUBTLE_BOX} font-mono text-[11px]`}>
                    {reviewingEntry.benchmarks}
                  </p>
                </div>
              )}

              {reviewingEntry.limitations && (
                <div>
                  <label className={LABEL_CLS}>Known limitations</label>
                  <p className="p-2.5 rounded-lg bg-amber-500/10 border border-amber-500/25 text-amber-800 dark:text-amber-200">
                    {reviewingEntry.limitations}
                  </p>
                </div>
              )}

              {reviewingEntry.usage && (
                <div>
                  <label className={LABEL_CLS}>Code usage</label>
                  <pre className="p-3 rounded-lg bg-neutral-950 text-neutral-200 border border-white/10 font-mono text-[11px] overflow-x-auto">
                    {reviewingEntry.usage}
                  </pre>
                </div>
              )}

              {reviewingEntry.url && (
                <div>
                  <label className={LABEL_CLS}>Official repository URL</label>
                  <a
                    href={safeHttpUrl(reviewingEntry.url) || undefined}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-neutral-950 dark:text-white underline underline-offset-2 inline-flex items-center gap-1"
                  >
                    <span>{reviewingEntry.url}</span>
                    <ExternalLink size={12} />
                  </a>
                </div>
              )}
            </div>

            <div className="flex justify-end gap-2 pt-3 border-t border-neutral-200 dark:border-white/[0.08]">
              <button
                type="button"
                onClick={onCloseReviewingEntry}
                className={BTN_GHOST}
              >
                Close
              </button>
              <button
                type="button"
                onClick={() => onRequestDeleteEntry(reviewingEntry.name)}
                className="px-3.5 py-2 rounded-md text-xs font-medium text-rose-600 dark:text-rose-400 border border-rose-500/30 hover:bg-rose-50 dark:hover:bg-rose-500/10 cursor-pointer transition-colors"
              >
                Reject
              </button>
              <button
                type="button"
                onClick={() => onApproveEntry(reviewingEntry)}
                disabled={actioningId === reviewingEntry.name}
                className={BTN_PRIMARY}
              >
                {actioningId === reviewingEntry.name ? "Approving..." : "Approve & publish"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 4. Create / Edit Catalog Asset */}
      {editingEntry && (
        <div className={MODAL_OVERLAY} onClick={onCloseEditingEntry}>
          <div
            className={`${MODAL_CARD} max-w-2xl p-6 space-y-4 max-h-[90vh] overflow-y-auto`}
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={onCloseEditingEntry}
              className={CLOSE_BTN_CLS}
            >
              <X size={16} />
            </button>

            <div className="flex items-center gap-3">
              <div className="p-2 rounded-md border border-neutral-200 dark:border-white/10 bg-neutral-50 dark:bg-[#191919] text-neutral-900 dark:text-white">
                <Edit size={16} />
              </div>
              <div>
                <h3 className="text-base font-semibold tracking-[-0.02em] text-neutral-950 dark:text-white">
                  {editingEntry.isNew
                    ? "Add a resource"
                    : `Edit specifications: ${editingEntry.name}`}
                </h3>
                <p className="text-xs text-neutral-500 dark:text-neutral-400">
                  {editingEntry.isNew
                    ? "Publish a resource in the directory"
                    : "Update technical specifications, usage snippet, and benchmarks"}
                </p>
              </div>
            </div>

            <form onSubmit={onSubmitEditingEntry} className="space-y-3.5 text-left">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className={LABEL_CLS}>Resource name</label>
                  <input
                    type="text"
                    required
                    disabled={!editingEntry.isNew}
                    value={editingEntry.name}
                    onChange={(e) =>
                      onChangeEditingEntry({ ...editingEntry, name: e.target.value })
                    }
                    placeholder="e.g. DeepSeek-V3"
                    className={INPUT_CLS}
                  />
                </div>
                <div>
                  <label className={LABEL_CLS}>Organization</label>
                  <input
                    type="text"
                    required
                    value={editingEntry.org}
                    onChange={(e) =>
                      onChangeEditingEntry({ ...editingEntry, org: e.target.value })
                    }
                    placeholder="e.g. DeepSeek / Meta / Google"
                    className={INPUT_CLS}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className={LABEL_CLS}>Category</label>
                  <select
                    value={editingEntry.type}
                    onChange={(e) =>
                      onChangeEditingEntry({
                        ...editingEntry,
                        type: e.target.value as Entry["type"],
                      })
                    }
                    className={SELECT_CLS}
                  >
                    <option value="Model">Model</option>
                    <option value="Framework">Framework</option>
                    <option value="Dataset">Dataset</option>
                    <option value="Platform">Platform</option>
                    <option value="AI">AI Application</option>
                  </select>
                </div>
                <div>
                  <label className={LABEL_CLS}>Task</label>
                  <input
                    type="text"
                    required
                    value={editingEntry.task}
                    onChange={(e) =>
                      onChangeEditingEntry({ ...editingEntry, task: e.target.value })
                    }
                    placeholder="e.g. NLP / Multimodal"
                    className={INPUT_CLS}
                  />
                </div>
                <div>
                  <label className={LABEL_CLS}>License</label>
                  <input
                    type="text"
                    required
                    value={editingEntry.license}
                    onChange={(e) =>
                      onChangeEditingEntry({ ...editingEntry, license: e.target.value })
                    }
                    placeholder="e.g. MIT / Apache 2.0"
                    className={INPUT_CLS}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className={LABEL_CLS}>Release year</label>
                  <input
                    type="number"
                    required
                    value={editingEntry.year}
                    onChange={(e) =>
                      onChangeEditingEntry({
                        ...editingEntry,
                        year: Number(e.target.value),
                      })
                    }
                    className={INPUT_CLS}
                  />
                </div>
                <div>
                  <label className={LABEL_CLS}>Parameter / size</label>
                  <input
                    type="text"
                    required
                    value={editingEntry.size}
                    onChange={(e) =>
                      onChangeEditingEntry({ ...editingEntry, size: e.target.value })
                    }
                    placeholder="e.g. 671B / 10M Samples"
                    className={INPUT_CLS}
                  />
                </div>
              </div>

              <div>
                <label className={LABEL_CLS}>Summary</label>
                <textarea
                  required
                  value={editingEntry.summary}
                  onChange={(e) =>
                    onChangeEditingEntry({ ...editingEntry, summary: e.target.value })
                  }
                  rows={2}
                  className={`${INPUT_CLS} resize-none`}
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className={LABEL_CLS}>Architecture</label>
                  <input
                    type="text"
                    value={editingEntry.architecture}
                    onChange={(e) =>
                      onChangeEditingEntry({
                        ...editingEntry,
                        architecture: e.target.value,
                      })
                    }
                    placeholder="e.g. Transformer Decoder, MLA"
                    className={INPUT_CLS}
                  />
                </div>
                <div>
                  <label className={LABEL_CLS}>Benchmarks</label>
                  <input
                    type="text"
                    value={editingEntry.benchmarks}
                    onChange={(e) =>
                      onChangeEditingEntry({
                        ...editingEntry,
                        benchmarks: e.target.value,
                      })
                    }
                    placeholder="e.g. MMLU: 88.5%"
                    className={INPUT_CLS}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className={LABEL_CLS}>Quickstart / usage code</label>
                  <textarea
                    value={editingEntry.usage}
                    onChange={(e) =>
                      onChangeEditingEntry({ ...editingEntry, usage: e.target.value })
                    }
                    rows={2}
                    placeholder="pip install ..."
                    className={`${INPUT_CLS} font-mono resize-none`}
                  />
                </div>
                <div>
                  <label className={LABEL_CLS}>Known limitations</label>
                  <textarea
                    value={editingEntry.limitations}
                    onChange={(e) =>
                      onChangeEditingEntry({
                        ...editingEntry,
                        limitations: e.target.value,
                      })
                    }
                    rows={2}
                    placeholder="Requires high VRAM or API key..."
                    className={`${INPUT_CLS} resize-none`}
                  />
                </div>
              </div>

              <div>
                <label className={LABEL_CLS}>Official repository URL</label>
                <input
                  type="url"
                  value={editingEntry.url}
                  onChange={(e) =>
                    onChangeEditingEntry({ ...editingEntry, url: e.target.value })
                  }
                  placeholder="https://github.com/..."
                  className={`${INPUT_CLS} font-mono`}
                />
              </div>

              <label className="flex items-center gap-2 pt-1 text-xs font-medium text-neutral-800 dark:text-neutral-200 cursor-pointer">
                <input
                  type="checkbox"
                  checked={editingEntry.popular}
                  onChange={(e) =>
                    onChangeEditingEntry({ ...editingEntry, popular: e.target.checked })
                  }
                  className="rounded border-neutral-300 accent-neutral-950 dark:accent-white cursor-pointer"
                />
                <Star size={12} className="fill-amber-400 text-amber-400" />
                Feature on the homepage
              </label>

              <div className="flex justify-end gap-2 pt-3 border-t border-neutral-200 dark:border-white/[0.08]">
                <button
                  type="button"
                  onClick={onCloseEditingEntry}
                  className={BTN_GHOST}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={actioningId === editingEntry.name}
                  className={BTN_PRIMARY}
                >
                  {actioningId === editingEntry.name
                    ? "Saving..."
                    : editingEntry.isNew
                    ? "Publish resource"
                    : "Save changes"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 5. Delete Asset Confirm */}
      {deleteConfirmEntry && (
        <div className={MODAL_OVERLAY} onClick={onCloseDeleteConfirmEntry}>
          <div
            className={`${MODAL_CARD} max-w-md p-6 space-y-4`}
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={onCloseDeleteConfirmEntry}
              className={CLOSE_BTN_CLS}
            >
              <X size={16} />
            </button>
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-md bg-rose-500/10 text-rose-600 dark:text-rose-400 border border-rose-500/25">
                <Trash2 size={18} />
              </div>
              <h3 className="text-base font-semibold tracking-[-0.02em] text-neutral-950 dark:text-white">
                Delete resource
              </h3>
            </div>
            <p className="text-xs text-neutral-500 dark:text-neutral-400 leading-relaxed">
              Remove <strong className="text-neutral-950 dark:text-white">&ldquo;{deleteConfirmEntry}&rdquo;</strong> from the live catalog and all comparison views?
            </p>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={onCloseDeleteConfirmEntry}
                className={BTN_GHOST}
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => onConfirmDeleteEntry(deleteConfirmEntry)}
                className={BTN_DANGER}
              >
                Delete asset
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 6. Suspend Account */}
      {blockingUser && (
        <div className={MODAL_OVERLAY} onClick={onCloseBlockingUser}>
          <div
            className={`${MODAL_CARD} max-w-md p-6 space-y-4`}
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={onCloseBlockingUser}
              className={CLOSE_BTN_CLS}
            >
              <X size={16} />
            </button>
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-md bg-amber-500/10 text-amber-700 dark:text-amber-400 border border-amber-500/25">
                <AlertTriangle size={18} />
              </div>
              <h3 className="text-base font-semibold tracking-[-0.02em] text-neutral-950 dark:text-white">
                {blockingUser.isBlocked ? "Lift account suspension" : "Suspend account access"}
              </h3>
            </div>
            <p className="text-xs text-neutral-500 dark:text-neutral-400 leading-relaxed">
              {blockingUser.isBlocked ? (
                <>
                  Restore active access for{" "}
                  <strong className="text-neutral-950 dark:text-white">
                    {blockingUser.displayName}
                  </strong>
                  ?
                </>
              ) : (
                <>
                  Select suspension duration for{" "}
                  <strong className="text-neutral-950 dark:text-white">
                    {blockingUser.displayName}
                  </strong>
                  .
                </>
              )}
            </p>
            <div className="flex flex-col gap-2 pt-1">
              {blockingUser.isBlocked ? (
                <button
                  type="button"
                  onClick={() => onExecuteBlock(blockingUser, false, 0)}
                  className="w-full py-2.5 rounded-md font-semibold text-xs bg-emerald-600 hover:bg-emerald-500 text-white cursor-pointer transition-colors"
                >
                  Lift suspension
                </button>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={() => onExecuteBlock(blockingUser, true, 24 * 60 * 60 * 1000)}
                    className="w-full py-2.5 rounded-md font-medium text-xs border border-neutral-300 dark:border-white/15 bg-white dark:bg-[#121212] hover:bg-neutral-50 dark:hover:bg-white/[0.06] text-neutral-950 dark:text-white cursor-pointer transition-colors"
                  >
                    Suspend for 24 hours
                  </button>
                  <button
                    type="button"
                    onClick={() => onExecuteBlock(blockingUser, true, 7 * 24 * 60 * 60 * 1000)}
                    className="w-full py-2.5 rounded-md font-medium text-xs border border-neutral-300 dark:border-white/15 bg-white dark:bg-[#121212] hover:bg-neutral-50 dark:hover:bg-white/[0.06] text-neutral-950 dark:text-white cursor-pointer transition-colors"
                  >
                    Suspend for 7 days
                  </button>
                  <button
                    type="button"
                    onClick={() => onExecuteBlock(blockingUser, true, -1)}
                    className="w-full py-2.5 rounded-md font-semibold text-xs bg-rose-600 hover:bg-rose-500 text-white cursor-pointer transition-colors"
                  >
                    Suspend indefinitely
                  </button>
                </>
              )}
              <button
                type="button"
                onClick={onCloseBlockingUser}
                className={`w-full ${BTN_GHOST}`}
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 7. Permanently Purge User */}
      {deleteConfirmUser && (
        <div className={MODAL_OVERLAY} onClick={onCloseDeleteConfirmUser}>
          <div
            className={`${MODAL_CARD} max-w-md p-6 space-y-4`}
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={onCloseDeleteConfirmUser}
              className={CLOSE_BTN_CLS}
            >
              <X size={16} />
            </button>
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-md bg-rose-500/10 text-rose-600 dark:text-rose-400 border border-rose-500/25">
                <Trash2 size={18} />
              </div>
              <h3 className="text-base font-semibold tracking-[-0.02em] text-neutral-950 dark:text-white">
                {deleteConfirmUser.deletionRequested
                  ? "Approve deletion request"
                  : "Permanently purge account"}
              </h3>
            </div>

            {deleteConfirmUser.deletionRequested && (
              <div className="p-3 rounded-lg border border-amber-500/30 bg-amber-500/10 text-xs space-y-1 text-amber-800 dark:text-amber-200">
                <div className="font-semibold flex items-center gap-1">
                  <AlertTriangle size={12} />
                  User deletion reason
                </div>
                <p className="italic">
                  &ldquo;{deleteConfirmUser.deletionReason || "No specific reason provided."}&rdquo;
                </p>
              </div>
            )}

            <p className="text-xs text-neutral-500 dark:text-neutral-400 leading-relaxed">
              Permanently purge{" "}
              <strong className="text-neutral-950 dark:text-white">
                {deleteConfirmUser.displayName} ({deleteConfirmUser.username})
              </strong>
              ? This executes the admin RPC to remove credentials from{" "}
              <strong className="text-rose-600 dark:text-rose-400">auth.users</strong> and delete all user bookmarks, ratings, chats, and comments.
            </p>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={onCloseDeleteConfirmUser}
                className={BTN_GHOST}
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => void onConfirmDeleteUser(deleteConfirmUser)}
                className={BTN_DANGER}
              >
                {deleteConfirmUser.deletionRequested
                  ? "Approve & purge"
                  : "Delete everywhere"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 8. Direct Purge by Auth UID */}
      {directDeleteModalOpen && (
        <div className={MODAL_OVERLAY} onClick={onCloseDirectDelete}>
          <div
            className={`${MODAL_CARD} max-w-md p-6 space-y-4`}
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={onCloseDirectDelete}
              className={CLOSE_BTN_CLS}
            >
              <X size={16} />
            </button>
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-md bg-rose-500/10 text-rose-600 dark:text-rose-400 border border-rose-500/25">
                <Trash2 size={18} />
              </div>
              <h3 className="text-base font-semibold tracking-[-0.02em] text-neutral-950 dark:text-white">
                Purge user by Auth UID
              </h3>
            </div>
            <p className="text-xs text-neutral-500 dark:text-neutral-400 leading-relaxed">
              Enter any Supabase User UID to purge their credentials from{" "}
              <strong className="text-rose-600 dark:text-rose-400">auth.users</strong> and all application tables:
            </p>
            <input
              type="text"
              placeholder="e.g. afa9a070-6961-4419-a7b1-291628f94a48"
              value={directDeleteUidInput}
              onChange={(e) => onChangeDirectDeleteUid(e.target.value)}
              className={`${INPUT_CLS} font-mono focus:border-rose-500 focus:ring-rose-500/15`}
            />
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={onCloseDirectDelete}
                className={BTN_GHOST}
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={!directDeleteUidInput.trim()}
                onClick={() => void onConfirmDirectDelete(directDeleteUidInput)}
                className={BTN_DANGER}
              >
                Purge account
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 9. Batch Confirm */}
      {batchConfirm && (
        <div className={MODAL_OVERLAY} onClick={onCloseBatchConfirm}>
          <div
            className={`${MODAL_CARD} max-w-md p-6 space-y-4`}
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={onCloseBatchConfirm}
              className={CLOSE_BTN_CLS}
            >
              <X size={16} />
            </button>
            <div
              className={`p-2 rounded-md w-fit border ${
                batchConfirm === "approve"
                  ? "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border-emerald-500/25"
                  : "bg-rose-500/10 text-rose-600 dark:text-rose-400 border-rose-500/25"
              }`}
            >
              {batchConfirm === "approve" ? (
                <CheckCheck size={20} />
              ) : (
                <AlertTriangle size={20} />
              )}
            </div>
            <h3 className="text-base font-semibold tracking-[-0.02em] text-neutral-950 dark:text-white">
              {batchConfirm === "approve"
                ? `Approve all ${pendingCount} submissions?`
                : `Purge all ${pendingCount} submissions?`}
            </h3>
            <p className="text-xs text-neutral-500 dark:text-neutral-400 leading-relaxed">
              {batchConfirm === "approve"
                ? "This will batch-publish all pending submissions to the live public catalog immediately."
                : "This will permanently discard all submissions currently in the review queue."}
            </p>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={onCloseBatchConfirm}
                className={BTN_GHOST}
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={
                  batchConfirm === "approve"
                    ? onConfirmBatchApproveAll
                    : onConfirmBatchRejectAll
                }
                className={batchConfirm === "approve" ? BTN_PRIMARY : BTN_DANGER}
              >
                {batchConfirm === "approve"
                  ? `Approve all (${pendingCount})`
                  : "Purge submissions"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 10. Manage & Clear User Chats */}
      {chatManagingUser && (
        <div className={MODAL_OVERLAY} onClick={onCloseChatManager}>
          <div
            className={`${MODAL_CARD} max-w-2xl p-6 space-y-4 max-h-[85vh] flex flex-col overflow-hidden`}
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={onCloseChatManager}
              className={CLOSE_BTN_CLS}
            >
              <X size={16} />
            </button>

            <div className="flex items-center justify-between pr-8 shrink-0 gap-3 flex-wrap">
              <div className="flex items-center gap-3 min-w-0">
                <div className="p-2 rounded-md border border-neutral-200 dark:border-white/10 bg-neutral-50 dark:bg-[#191919] text-neutral-900 dark:text-white shrink-0">
                  <MessageSquare size={18} />
                </div>
                <div className="min-w-0">
                  <h3 className="text-base font-semibold tracking-[-0.02em] text-neutral-950 dark:text-white truncate">
                    User conversations · {chatManagingUser.displayName}
                  </h3>
                  <p className="text-xs text-neutral-500 dark:text-neutral-400 font-mono truncate">
                    {chatManagingUser.username} · {chatManagingUser.userKey}
                  </p>
                </div>
              </div>

              {userChatsList.length > 0 && (
                <button
                  type="button"
                  onClick={() => onRequestClearAllChats(chatManagingUser)}
                  className={`${BTN_DANGER} py-1.5 px-3 inline-flex items-center gap-1.5 shrink-0`}
                >
                  <Trash2 size={13} />
                  Clear all chats
                </button>
              )}
            </div>

            <div className="flex-1 overflow-y-auto space-y-2.5 pr-1 py-1 text-xs">
              {loadingUserChats ? (
                <div className="flex items-center justify-center py-12 gap-2 text-neutral-500 dark:text-neutral-400">
                  <RefreshCw size={15} className="animate-spin" />
                  <span>Querying database for user chat sessions...</span>
                </div>
              ) : userChatsList.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-12 gap-2 text-center border border-dashed rounded-lg border-neutral-300 dark:border-white/15 bg-neutral-50/50 dark:bg-[#191919]">
                  <MessageSquare size={18} className="text-neutral-400" />
                  <p className="font-semibold text-sm text-neutral-950 dark:text-white">
                    No chat records found
                  </p>
                  <p className="text-xs text-neutral-500 dark:text-neutral-400 max-w-xs">
                    This user currently has zero stored chat sessions.
                  </p>
                </div>
              ) : (
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between text-[11px] text-neutral-500 dark:text-neutral-400 px-1">
                    <span>
                      {userChatsList.length} conversation session
                      {userChatsList.length > 1 ? "s" : ""}
                    </span>
                    <span>Most recent first</span>
                  </div>
                  {userChatsList.map((chat) => (
                    <div
                      key={chat.id}
                      className={`p-3.5 ${SUBTLE_BOX} space-y-2`}
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <h4 className="font-semibold text-xs text-neutral-950 dark:text-white truncate">
                            {chat.title}
                          </h4>
                          <div className="flex items-center gap-2 mt-0.5 text-[11px] text-neutral-500 dark:text-neutral-400 font-mono flex-wrap">
                            <span className="capitalize">Mode: {chat.mode}</span>
                            <span>·</span>
                            <span>{chat.messages.length} messages</span>
                            <span>·</span>
                            <span>
                              {new Date(chat.updatedAt || chat.createdAt).toLocaleString()}
                            </span>
                          </div>
                        </div>
                        <button
                          type="button"
                          disabled={actioningId === chat.id}
                          onClick={() => onDeleteSingleChat(chatManagingUser, chat.id)}
                          className="p-1.5 rounded-md text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-500/10 transition-colors cursor-pointer shrink-0 disabled:opacity-50"
                          title="Delete session"
                        >
                          <Trash2 size={13} />
                        </button>
                      </div>
                      {chat.messages.length > 0 && (
                        <div className="p-2.5 rounded-md bg-white dark:bg-[#121212] border border-neutral-200 dark:border-white/[0.08] text-[11px] text-neutral-500 dark:text-neutral-400 line-clamp-2">
                          <strong className="text-neutral-950 dark:text-white">
                            {chat.messages[chat.messages.length - 1].role}:
                          </strong>{" "}
                          {chat.messages[chat.messages.length - 1].content.slice(0, 140)}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="flex items-center justify-between pt-3 border-t border-neutral-200 dark:border-white/[0.08] shrink-0">
              <span className="text-[11px] text-neutral-500 dark:text-neutral-400">
                Permanent database clears
              </span>
              <button
                type="button"
                onClick={onCloseChatManager}
                className={BTN_GHOST}
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 11. Confirm Clear Chats */}
      {clearChatsConfirmUser && (
        <div className={MODAL_OVERLAY} onClick={onCloseClearChatsConfirm}>
          <div
            className={`${MODAL_CARD} max-w-md p-6 space-y-4`}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-md bg-rose-500/10 text-rose-600 dark:text-rose-400 border border-rose-500/25 shrink-0">
                <MessageSquareX size={18} />
              </div>
              <div>
                <h3 className="text-base font-semibold tracking-[-0.02em] text-neutral-950 dark:text-white">
                  Clear user chat history?
                </h3>
                <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-0.5">
                  Permanent removal from database
                </p>
              </div>
            </div>

            <p className="text-xs text-neutral-600 dark:text-neutral-300 leading-relaxed">
              Permanently clear all chat history for{" "}
              <strong className="text-neutral-950 dark:text-white">
                {clearChatsConfirmUser.displayName}
              </strong>{" "}
              (
              <code className="font-mono text-[11px] px-1 py-0.5 rounded bg-neutral-100 dark:bg-[#191919] border border-neutral-200 dark:border-white/10">
                {clearChatsConfirmUser.username}
              </code>
              )? This action cannot be undone.
            </p>

            <div className="flex justify-end gap-2 pt-3 border-t border-neutral-200 dark:border-white/[0.08]">
              <button
                type="button"
                disabled={actioningId === clearChatsConfirmUser.userKey}
                onClick={onCloseClearChatsConfirm}
                className={BTN_GHOST}
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={actioningId === clearChatsConfirmUser.userKey}
                onClick={() => onConfirmClearAllChats(clearChatsConfirmUser)}
                className={BTN_DANGER}
              >
                {actioningId === clearChatsConfirmUser.userKey
                  ? "Clearing..."
                  : "Clear chats"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 12. Execution Log JSON Payload */}
      {inspectingLog && (
        <div className={MODAL_OVERLAY} onClick={onCloseInspectLog}>
          <div
            className={`${MODAL_CARD} max-w-2xl max-h-[85vh] flex flex-col overflow-hidden`}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 py-4 border-b border-neutral-200 dark:border-white/[0.08] flex items-center justify-between shrink-0">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-md bg-neutral-50 dark:bg-[#191919] border border-neutral-200 dark:border-white/10 text-neutral-900 dark:text-white flex items-center justify-center">
                  <Code size={15} />
                </div>
                <div>
                  <h3 className="text-sm font-semibold text-neutral-950 dark:text-white">
                    {inspectingLog.workflow || inspectingLog.action}
                  </h3>
                  <p className="text-[11px] font-mono text-neutral-500 dark:text-neutral-400">
                    ID: {inspectingLog.id} ·{" "}
                    {new Date(inspectingLog.timestamp).toLocaleString()}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={onCloseInspectLog}
                className="p-1.5 rounded-md hover:bg-neutral-100 dark:hover:bg-white/[0.06] text-neutral-500 hover:text-neutral-950 dark:hover:text-white cursor-pointer"
              >
                <X size={16} />
              </button>
            </div>

            <div className="p-5 flex-1 overflow-y-auto space-y-4 text-xs">
              <div className={`p-3.5 ${SUBTLE_BOX} space-y-1`}>
                <p className="font-semibold text-neutral-950 dark:text-white">
                  {inspectingLog.summary || inspectingLog.action}
                </p>
                <p className="text-[11px] text-neutral-500 dark:text-neutral-400 leading-relaxed">
                  {inspectingLog.details}
                </p>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <span className="text-[11px] font-medium text-neutral-500 dark:text-neutral-400">
                    Full log metadata
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      navigator.clipboard.writeText(
                        JSON.stringify(inspectingLog, null, 2),
                      );
                      setCopiedLogJson(true);
                      setTimeout(() => setCopiedLogJson(false), 2000);
                    }}
                    className="inline-flex items-center gap-1 text-[11px] font-medium text-neutral-700 dark:text-neutral-300 hover:text-neutral-950 dark:hover:text-white hover:underline underline-offset-2 cursor-pointer"
                  >
                    {copiedLogJson ? (
                      <>
                        <Check size={12} className="text-emerald-500" />
                        Copied
                      </>
                    ) : (
                      <>
                        <Copy size={12} />
                        Copy JSON
                      </>
                    )}
                  </button>
                </div>
                <pre className="p-3.5 rounded-lg border border-white/10 bg-neutral-950 text-neutral-200 font-mono text-[11px] leading-relaxed overflow-x-auto max-h-[45vh]">
                  {JSON.stringify(inspectingLog, null, 2)}
                </pre>
              </div>
            </div>

            <div className="px-5 py-3 border-t border-neutral-200 dark:border-white/[0.08] bg-neutral-50/70 dark:bg-[#0e0e0e] flex items-center justify-between shrink-0 text-xs">
              <span className="text-neutral-500 dark:text-neutral-400 font-mono text-[11px]">
                Actor: {inspectingLog.adminEmail}
              </span>
              <button
                type="button"
                onClick={onCloseInspectLog}
                className={BTN_PRIMARY}
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 13. Codebase & Supabase Sync Center */}
      {codebaseSyncModalOpen && (
        <div className={MODAL_OVERLAY} onClick={onCloseCodebaseSync}>
          <div
            className={`${MODAL_CARD} max-w-2xl p-6 space-y-5 max-h-[90vh] overflow-y-auto`}
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={onCloseCodebaseSync}
              className={CLOSE_BTN_CLS}
            >
              <X size={16} />
            </button>

            <div className="flex items-center gap-3">
              <div className="p-2 rounded-md border border-neutral-200 dark:border-white/10 bg-neutral-50 dark:bg-[#191919] text-neutral-900 dark:text-white">
                <Terminal size={18} />
              </div>
              <div>
                <h3 className="text-base font-semibold tracking-[-0.02em] text-neutral-950 dark:text-white">
                  Codebase & Supabase sync center
                </h3>
                <p className="text-xs text-neutral-500 dark:text-neutral-400">
                  Synchronize live Supabase catalog rows with static repository files and RLS policies.
                </p>
              </div>
            </div>

            <div className={`p-3.5 ${SUBTLE_BOX} text-xs text-neutral-700 dark:text-neutral-300 space-y-1.5`}>
              <div className="flex items-center gap-1.5 font-semibold text-neutral-950 dark:text-white">
                <Info size={14} />
                <span>How resources load</span>
              </div>
              <p className="leading-relaxed">
                AiVerze bundles verified entries statically in{" "}
                <code className="font-mono text-[11px]">src/data.ts</code> for instant first paint, while live submissions and admin approvals persist directly in Supabase{" "}
                <code className="font-mono text-[11px]">public.entries</code>.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-px bg-neutral-200 dark:bg-white/10 border border-neutral-200 dark:border-white/10 rounded-lg overflow-hidden text-xs">
              <div className="p-3.5 bg-white dark:bg-[#121212] space-y-1">
                <span className="text-[11px] font-medium text-neutral-500 dark:text-neutral-400">
                  Live directory
                </span>
                <p className="text-lg font-semibold tracking-[-0.02em] text-neutral-950 dark:text-white tabular-nums">
                  {approvedCount}
                </p>
                <p className="text-[11px] text-emerald-700 dark:text-emerald-400 flex items-center gap-1">
                  <CheckCircle2 size={12} /> RLS protected
                </p>
              </div>

              <div className="p-3.5 bg-white dark:bg-[#121212] space-y-1">
                <span className="text-[11px] font-medium text-neutral-500 dark:text-neutral-400">
                  Static bundle
                </span>
                <p className="text-lg font-semibold tracking-[-0.02em] text-neutral-950 dark:text-white tabular-nums">
                  {staticBundleCount}
                </p>
                <p className="text-[11px] text-neutral-500 dark:text-neutral-400 flex items-center gap-1">
                  <Sparkles size={12} /> Pre-compiled
                </p>
              </div>

              <div className="p-3.5 bg-white dark:bg-[#121212] space-y-1">
                <span className="text-[11px] font-medium text-neutral-500 dark:text-neutral-400">
                  Pending queue
                </span>
                <p className="text-lg font-semibold tracking-[-0.02em] text-neutral-950 dark:text-white tabular-nums">
                  {pendingCount}
                </p>
                <p className="text-[11px] text-neutral-500 dark:text-neutral-400">Awaiting review</p>
              </div>
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-neutral-950 dark:text-white">
                  1. Sync pending queue into static codebase
                </span>
                <span className="text-[11px] font-mono text-neutral-500 dark:text-neutral-400">Terminal</span>
              </div>
              <div className="flex items-center justify-between p-3 rounded-lg border border-white/10 bg-neutral-950 text-white font-mono text-xs">
                <span>npm run approve:pending</span>
                <button
                  type="button"
                  onClick={() => {
                    navigator.clipboard.writeText("npm run approve:pending");
                    setCopiedSyncCmd(true);
                    setTimeout(() => setCopiedSyncCmd(false), 2000);
                  }}
                  className="px-2.5 py-1 rounded-md bg-white/10 hover:bg-white/20 transition-colors flex items-center gap-1 cursor-pointer text-xs"
                >
                  {copiedSyncCmd ? (
                    <Check size={12} className="text-emerald-400" />
                  ) : (
                    <Copy size={12} />
                  )}
                  <span>{copiedSyncCmd ? "Copied" : "Copy"}</span>
                </button>
              </div>
            </div>

            <div className="p-3.5 rounded-lg border border-amber-500/30 bg-amber-500/10 text-xs text-amber-800 dark:text-amber-200 space-y-1.5">
              <div className="flex items-center gap-1.5 font-semibold">
                <AlertTriangle size={14} className="shrink-0" />
                <span>Supabase SQL editor guidance</span>
              </div>
              <p className="leading-relaxed">
                Ensure <code className="font-mono text-[11px]">supabase/all.sql</code> has been executed in Supabase Dashboard → SQL Editor so admin approvals pass RLS. For large seed imports over 1 MB, run <code className="font-mono text-[11px]">seed_part1.sql</code> and <code className="font-mono text-[11px]">seed_part2.sql</code> separately.
              </p>
            </div>

            <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-3 border-t border-neutral-200 dark:border-white/[0.08]">
              <button
                type="button"
                onClick={onExportFullCatalog}
                className={`w-full sm:w-auto ${BTN_SECONDARY} inline-flex items-center justify-center gap-1.5`}
              >
                <Download size={13} />
                Export full catalog JSON
              </button>
              <button
                type="button"
                onClick={onCloseCodebaseSync}
                className={`w-full sm:w-auto ${BTN_PRIMARY}`}
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};

import React from "react";
import { Check, ShieldAlert, Trash2 } from "lucide-react";
import type { UserProfile } from "./types";

interface AdminDeletionsSectionProps {
  pendingDeletionUsers: UserProfile[];
  actioningId: string | null;
  onDismissRequest: (profile: UserProfile) => void;
  onApprovePurge: (profile: UserProfile) => void;
}

export const AdminDeletionsSection: React.FC<AdminDeletionsSectionProps> = ({
  pendingDeletionUsers,
  actioningId,
  onDismissRequest,
  onApprovePurge,
}) => {
  return (
    <div className="space-y-4">
      <div>
        <h2 className="text-lg font-semibold tracking-[-0.02em] text-neutral-950 dark:text-white flex items-center gap-2">
          <ShieldAlert size={17} className="text-rose-600 dark:text-rose-400" />
          <span>Account deletion approvals</span>
        </h2>
        <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-0.5">
          Users cannot self-delete accounts. Review deletion requests before permanently purging credentials from{" "}
          <code className="font-mono text-[11px]">auth.users</code>.
        </p>
      </div>

      {pendingDeletionUsers.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-20 px-4 gap-3 text-center border border-dashed rounded-lg border-neutral-300 dark:border-white/15 bg-white dark:bg-[#121212]">
          <div className="w-10 h-10 rounded-lg flex items-center justify-center bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border border-emerald-500/25">
            <Check size={18} className="stroke-[2.5px]" />
          </div>
          <p className="text-sm font-semibold text-neutral-950 dark:text-white">
            Zero pending deletion requests
          </p>
          <p className="text-xs max-w-sm text-neutral-500 dark:text-neutral-400">
            All user account deletion requests have been reviewed and resolved.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-3">
          {pendingDeletionUsers.map((profile) => (
            <div
              key={profile.userKey}
              className="p-4 rounded-lg border border-neutral-200 dark:border-white/10 bg-white dark:bg-[#121212] flex flex-col md:flex-row md:items-center justify-between gap-4"
            >
              <div className="flex items-start gap-3 min-w-0 flex-1">
                <div className="w-9 h-9 rounded-full overflow-hidden bg-neutral-100 dark:bg-[#191919] border border-neutral-200 dark:border-white/10 flex items-center justify-center font-semibold text-sm text-neutral-900 dark:text-white shrink-0">
                  {profile.avatarUrl ? (
                    <img
                      src={profile.avatarUrl}
                      alt=""
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    profile.displayName[0]?.toUpperCase() || "U"
                  )}
                </div>

                <div className="min-w-0 flex-1 space-y-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="text-sm font-semibold text-neutral-950 dark:text-white">
                      {profile.displayName}
                    </p>
                    <span className="text-[11px] font-mono text-neutral-500 dark:text-neutral-400">
                      {profile.username}
                    </span>
                    <span className="text-[10px] font-mono px-1.5 py-0.5 rounded-md border border-neutral-200 dark:border-white/10 bg-neutral-50 dark:bg-[#191919] text-neutral-500 dark:text-neutral-400">
                      {profile.deletionRequestedAt
                        ? new Date(profile.deletionRequestedAt).toLocaleString()
                        : "Pending"}
                    </span>
                  </div>

                  <div className="p-2.5 rounded-md bg-amber-500/10 border border-amber-500/25 text-amber-800 dark:text-amber-200 text-xs italic">
                    &ldquo;{profile.deletionReason || "No specific reason provided."}&rdquo;
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0 self-end md:self-center">
                <button
                  type="button"
                  onClick={() => onDismissRequest(profile)}
                  disabled={actioningId === profile.userKey}
                  className="px-3 py-1.5 rounded-md text-xs font-medium border border-neutral-300 dark:border-white/15 bg-white dark:bg-[#121212] text-neutral-700 dark:text-neutral-300 hover:bg-neutral-50 dark:hover:bg-white/[0.06] transition-colors cursor-pointer disabled:opacity-50"
                >
                  Dismiss
                </button>
                <button
                  type="button"
                  onClick={() => onApprovePurge(profile)}
                  disabled={actioningId === profile.userKey}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-md text-xs font-semibold bg-rose-600 hover:bg-rose-500 text-white cursor-pointer transition-colors disabled:opacity-50"
                >
                  <Trash2 size={13} />
                  Approve & purge
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

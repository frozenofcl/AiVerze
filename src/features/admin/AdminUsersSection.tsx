import React from "react";
import {
  AlertTriangle,
  Download,
  MessageSquare,
  Search,
  ShieldAlert,
  Trash2,
  UserCog,
  Users,
} from "lucide-react";
import type { UserProfile, UserSortBy, UserStatusFilter } from "./types";

interface AdminUsersSectionProps {
  users: UserProfile[];
  filteredUsers: UserProfile[];
  pendingDeletionCount: number;
  usersSearch: string;
  onUsersSearchChange: (val: string) => void;
  usersRoleFilter: string;
  onUsersRoleFilterChange: (val: string) => void;
  usersStatusFilter: UserStatusFilter;
  onUsersStatusFilterChange: (val: UserStatusFilter) => void;
  usersSortBy: UserSortBy;
  onUsersSortByChange: (val: UserSortBy) => void;
  onExportUsers: () => void;
  onJumpToDeletions: () => void;
  onInspectUser: (profile: UserProfile) => void;
  onViewUserChats: (profile: UserProfile) => void;
  onManageRole: (profile: UserProfile) => void;
  onBlockUser: (profile: UserProfile) => void;
  onDeleteUser: (profile: UserProfile) => void;
}

export const AdminUsersSection: React.FC<AdminUsersSectionProps> = ({
  users,
  filteredUsers,
  pendingDeletionCount,
  usersSearch,
  onUsersSearchChange,
  usersRoleFilter,
  onUsersRoleFilterChange,
  usersStatusFilter,
  onUsersStatusFilterChange,
  usersSortBy,
  onUsersSortByChange,
  onExportUsers,
  onJumpToDeletions,
  onInspectUser,
  onViewUserChats,
  onManageRole,
  onBlockUser,
  onDeleteUser,
}) => {
  const suspendedCount = users.filter((u) => u.isBlocked).length;
  const activeCount = users.filter((u) => !u.isBlocked && !u.deletionRequested).length;

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold tracking-[-0.02em] text-neutral-950 dark:text-white flex items-center gap-2">
            <span>Users and permissions</span>
            <span className="px-1.5 py-0.5 rounded-md text-[11px] font-mono tabular-nums font-medium bg-neutral-100 dark:bg-[#191919] text-neutral-600 dark:text-neutral-300 border border-neutral-200 dark:border-white/10">
              {users.length}
            </span>
          </h2>
          <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-0.5">
            Govern registered builder accounts, IAM roles, AI chat logs, and account access states.
          </p>
        </div>

        <button
          type="button"
          onClick={onExportUsers}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium border border-neutral-300 dark:border-white/15 bg-white dark:bg-[#121212] hover:bg-neutral-50 dark:hover:bg-white/[0.06] hover:border-neutral-400 dark:hover:border-white/25 text-neutral-800 dark:text-neutral-200 cursor-pointer transition-colors self-start sm:self-auto"
        >
          <Download size={13} />
          Export directory
        </button>
      </div>

      {/* Security Alert Banner if Deletion Requests Pending */}
      {pendingDeletionCount > 0 && (
        <div className="p-3.5 rounded-lg border border-rose-500/30 bg-rose-50/70 dark:bg-rose-500/10 text-rose-800 dark:text-rose-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="p-1.5 rounded-md bg-rose-500/15 text-rose-600 dark:text-rose-400 shrink-0">
              <ShieldAlert size={15} />
            </div>
            <p className="text-xs">
              <strong>
                {pendingDeletionCount} account deletion request{pendingDeletionCount > 1 ? "s" : ""}
              </strong>{" "}
              awaiting administrator approval. Self-deletion is locked by platform policy.
            </p>
          </div>
          <button
            type="button"
            onClick={onJumpToDeletions}
            className="px-3 py-1.5 rounded-md text-xs font-semibold bg-rose-600 hover:bg-rose-500 text-white cursor-pointer whitespace-nowrap self-start sm:self-auto transition-colors"
          >
            Review requests
          </button>
        </div>
      )}

      {/* Search, Status Chips, Role & Sort */}
      <div className="p-3.5 rounded-lg border border-neutral-200 dark:border-white/10 bg-white dark:bg-[#121212] space-y-3">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="relative flex-1 max-w-md w-full">
            <Search
              size={14}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-neutral-400 dark:text-neutral-500"
            />
            <input
              type="text"
              value={usersSearch}
              onChange={(e) => onUsersSearchChange(e.target.value)}
              placeholder="Search by display name, @handle, role, or email..."
              className="w-full pl-9 pr-3 py-1.5 rounded-md border border-neutral-300 dark:border-white/15 bg-white dark:bg-[#121212] text-xs text-neutral-950 dark:text-white placeholder:text-neutral-400 dark:placeholder:text-neutral-500 outline-none focus:border-neutral-500 focus:ring-2 focus:ring-neutral-500/15 transition-colors"
            />
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <select
              value={usersRoleFilter}
              onChange={(e) => onUsersRoleFilterChange(e.target.value)}
              className="px-3 py-1.5 rounded-md border border-neutral-300 dark:border-white/15 bg-white dark:bg-[#191919] text-xs font-medium text-neutral-800 dark:text-neutral-200 outline-none focus:border-neutral-500 cursor-pointer hover:border-neutral-400 dark:hover:border-white/25 transition-colors"
            >
              <option value="all">All roles ({users.length})</option>
              <option value="developer">Developers</option>
              <option value="researcher">Researchers</option>
              <option value="designer">Designers</option>
              <option value="pm">Product managers</option>
              <option value="founder">Founders</option>
              <option value="creator">Creators</option>
            </select>

            <select
              value={usersSortBy}
              onChange={(e) => onUsersSortByChange(e.target.value as UserSortBy)}
              className="px-3 py-1.5 rounded-md border border-neutral-300 dark:border-white/15 bg-white dark:bg-[#191919] text-xs font-medium text-neutral-800 dark:text-neutral-200 outline-none focus:border-neutral-500 cursor-pointer hover:border-neutral-400 dark:hover:border-white/25 transition-colors"
            >
              <option value="recent">Sort: Last active</option>
              <option value="name">Sort: Name A–Z</option>
              <option value="role">Sort: Role</option>
            </select>
          </div>
        </div>

        {/* Status Filter Pills */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-2.5 border-t border-neutral-100 dark:border-white/[0.08]">
          <div className="flex flex-wrap items-center gap-1.5">
            {(
              [
                { id: "all", label: "All accounts", count: users.length },
                { id: "active", label: "Active", count: activeCount },
                { id: "suspended", label: "Suspended", count: suspendedCount },
                { id: "deletion", label: "Deletion pending", count: pendingDeletionCount },
              ] as const
            ).map((chip) => {
              const active = usersStatusFilter === chip.id;
              return (
                <button
                  key={chip.id}
                  type="button"
                  onClick={() => onUsersStatusFilterChange(chip.id)}
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[11px] font-medium transition-colors cursor-pointer border ${
                    active
                      ? "bg-neutral-950 text-white border-neutral-950 dark:bg-white dark:text-neutral-950 dark:border-white font-semibold"
                      : "bg-transparent text-neutral-600 dark:text-neutral-400 border-neutral-200 dark:border-white/10 hover:border-neutral-400 dark:hover:border-white/25 hover:text-neutral-950 dark:hover:text-white"
                  }`}
                >
                  <span>{chip.label}</span>
                  <span
                    className={`font-mono tabular-nums text-[10px] ${
                      active ? "text-neutral-300 dark:text-neutral-600" : "text-neutral-400 dark:text-neutral-500"
                    }`}
                  >
                    {chip.count}
                  </span>
                </button>
              );
            })}
          </div>

          <span className="text-[11px] text-neutral-500 dark:text-neutral-400 tabular-nums">
            Showing <strong className="font-mono text-neutral-950 dark:text-white">{filteredUsers.length}</strong> of {users.length}
          </span>
        </div>
      </div>

      {/* Users Table */}
      <div className="rounded-lg border border-neutral-200 dark:border-white/10 bg-white dark:bg-[#121212] overflow-hidden">
        {filteredUsers.length === 0 ? (
          <div className="py-14 px-4 text-center space-y-2">
            <Users size={22} className="mx-auto text-neutral-400 dark:text-neutral-500" />
            <p className="text-sm font-medium text-neutral-950 dark:text-white">
              No builder accounts match your filters
            </p>
            <p className="text-xs text-neutral-500 dark:text-neutral-400">
              Try clearing the search query or switching status filter tabs.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-neutral-200 dark:border-white/10 bg-neutral-50/80 dark:bg-[#0e0e0e] text-[11px] font-medium text-neutral-500 dark:text-neutral-400">
                  <th className="px-4 py-2.5">Builder</th>
                  <th className="px-3 py-2.5">Role</th>
                  <th className="px-3 py-2.5">Status</th>
                  <th className="px-3 py-2.5">Last active</th>
                  <th className="px-4 py-2.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-100 dark:divide-white/[0.06] text-xs">
                {filteredUsers.map((profile) => (
                  <tr
                    key={profile.userKey}
                    className="hover:bg-neutral-50/80 dark:hover:bg-white/[0.03] transition-colors"
                  >
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-full overflow-hidden bg-neutral-100 dark:bg-[#191919] border border-neutral-200 dark:border-white/10 flex items-center justify-center font-semibold text-xs text-neutral-900 dark:text-white shrink-0">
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
                        <div className="min-w-0">
                          <button
                            type="button"
                            onClick={() => onInspectUser(profile)}
                            className="font-semibold text-neutral-950 dark:text-white hover:underline underline-offset-2 cursor-pointer truncate max-w-[190px] text-left block"
                          >
                            {profile.displayName}
                          </button>
                          <span className="text-[11px] text-neutral-500 dark:text-neutral-400 font-mono truncate max-w-[190px] block">
                            {profile.username}
                          </span>
                        </div>
                      </div>
                    </td>
                    <td className="px-3 py-3">
                      <span className="capitalize inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-medium bg-neutral-50 dark:bg-[#191919] text-neutral-700 dark:text-neutral-300 border border-neutral-200 dark:border-white/10">
                        {profile.role}
                      </span>
                    </td>
                    <td className="px-3 py-3">
                      {profile.deletionRequested ? (
                        <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md text-[10px] font-medium bg-rose-500/10 text-rose-700 dark:text-rose-400 border border-rose-500/25">
                          <AlertTriangle size={10} />
                          Deletion pending
                        </span>
                      ) : profile.isBlocked ? (
                        <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md text-[10px] font-medium bg-amber-500/10 text-amber-800 dark:text-amber-300 border border-amber-500/30">
                          <span className="w-1.5 h-1.5 rounded-full bg-amber-500" />
                          Suspended
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md text-[10px] font-medium bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border border-emerald-500/25">
                          <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                          Active
                        </span>
                      )}
                    </td>
                    <td className="px-3 py-3 text-neutral-500 dark:text-neutral-400 font-mono text-[11px] tabular-nums">
                      {new Date(profile.updatedAt).toLocaleDateString()}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="flex items-center justify-end gap-1">
                        <button
                          type="button"
                          onClick={() => onInspectUser(profile)}
                          className="px-2 py-1 rounded-md text-[11px] font-medium text-neutral-700 dark:text-neutral-300 hover:text-neutral-950 dark:hover:text-white hover:bg-neutral-100 dark:hover:bg-white/[0.06] transition-colors cursor-pointer"
                        >
                          View
                        </button>
                        <button
                          type="button"
                          onClick={() => onViewUserChats(profile)}
                          className="px-2 py-1 rounded-md text-[11px] font-medium text-neutral-700 dark:text-neutral-300 hover:text-neutral-950 dark:hover:text-white hover:bg-neutral-100 dark:hover:bg-white/[0.06] transition-colors cursor-pointer inline-flex items-center gap-1"
                          title="Inspect and clear user chat conversations"
                        >
                          <MessageSquare size={12} />
                          <span>Chats</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => onManageRole(profile)}
                          className="px-2 py-1 rounded-md text-[11px] font-medium text-neutral-700 dark:text-neutral-300 hover:text-neutral-950 dark:hover:text-white hover:bg-neutral-100 dark:hover:bg-white/[0.06] transition-colors cursor-pointer inline-flex items-center gap-1"
                          title="Assign IAM role"
                        >
                          <UserCog size={12} />
                          <span className="hidden xl:inline">Role</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => onBlockUser(profile)}
                          className={`px-2 py-1 rounded-md text-[11px] font-medium transition-colors cursor-pointer ${
                            profile.isBlocked
                              ? "text-emerald-700 dark:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-500/10"
                              : "text-amber-700 dark:text-amber-400 hover:bg-amber-50 dark:hover:bg-amber-500/10"
                          }`}
                        >
                          {profile.isBlocked ? "Unsuspend" : "Suspend"}
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeleteUser(profile)}
                          className="p-1.5 rounded-md text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-500/10 transition-colors cursor-pointer"
                          title="Purge account"
                        >
                          <Trash2 size={13} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};

import React from "react";
import { Megaphone, Sparkles } from "lucide-react";
import type { SiteAnnouncement } from "../dashboard/announcements";

interface AdminBroadcastSectionProps {
  announcement: SiteAnnouncement;
  onChange: (updater: (prev: SiteAnnouncement) => SiteAnnouncement) => void;
  onSave: (ann: SiteAnnouncement) => void;
}

const BANNER_VARIANTS: Array<{
  id: SiteAnnouncement["type"];
  label: string;
  previewClass: string;
}> = [
  {
    id: "special",
    label: "Special Gradient",
    previewClass:
      "bg-gradient-to-r from-neutral-600/20 via-fuchsia-600/20 to-amber-500/20 border-neutral-500/35 text-neutral-900 dark:text-white",
  },
  {
    id: "info",
    label: "Info Notice",
    previewClass:
      "bg-neutral-500/12 border-neutral-500/30 text-neutral-800 dark:text-neutral-200",
  },
  {
    id: "success",
    label: "Launch / Success",
    previewClass:
      "bg-emerald-500/12 border-emerald-500/30 text-emerald-800 dark:text-emerald-200",
  },
  {
    id: "warning",
    label: "Maintenance Alert",
    previewClass:
      "bg-amber-500/15 border-amber-500/35 text-amber-900 dark:text-amber-200",
  },
];

export const AdminBroadcastSection: React.FC<AdminBroadcastSectionProps> = ({
  announcement,
  onChange,
  onSave,
}) => {
  const activeStyle =
    BANNER_VARIANTS.find((v) => v.id === announcement.type)?.previewClass ||
    BANNER_VARIANTS[0].previewClass;

  return (
    <div className="space-y-4 max-w-3xl">
      <div>
        <h2 className="text-lg font-semibold tracking-[-0.02em] text-neutral-950 dark:text-white flex items-center gap-2">
          <Megaphone size={17} className="text-neutral-700 dark:text-neutral-300" />
          <span>Site announcements</span>
        </h2>
        <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-0.5">
          Configure and publish live global alert banners synced across all visitors and signed-in accounts.
        </p>
      </div>

      <div className="p-5 rounded-lg border border-neutral-200 dark:border-white/10 bg-white dark:bg-[#121212] space-y-5">
        {/* Live Preview */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-medium text-neutral-500 dark:text-neutral-400">
              Live preview
            </span>
            <span
              className={`text-[10px] font-medium px-2 py-0.5 rounded-md border ${
                announcement.enabled
                  ? "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border-emerald-500/25"
                  : "bg-neutral-50 dark:bg-[#191919] text-neutral-500 dark:text-neutral-400 border-neutral-200 dark:border-white/10"
              }`}
            >
              {announcement.enabled ? "Currently live" : "Draft (hidden)"}
            </span>
          </div>

          <div
            className={`p-3 rounded-md border text-xs font-medium flex items-center justify-between gap-3 ${activeStyle}`}
          >
            <div className="flex items-center gap-2 min-w-0">
              <Sparkles size={14} className="shrink-0" />
              <span className="truncate">
                {announcement.message || "Enter announcement message below..."}
              </span>
              {announcement.linkUrl && (
                <span className="underline underline-offset-2 ml-1 font-semibold shrink-0">
                  {announcement.linkText || "Learn more"} →
                </span>
              )}
            </div>
            <span className="text-[11px] opacity-60 shrink-0">Dismiss ✕</span>
          </div>
        </div>

        {/* Active Toggle */}
        <div className="flex items-center justify-between p-3.5 rounded-md border border-neutral-200 dark:border-white/10 bg-neutral-50/70 dark:bg-[#191919]">
          <div>
            <p className="text-xs font-semibold text-neutral-950 dark:text-white">
              Banner active state
            </p>
            <p className="text-[11px] text-neutral-500 dark:text-neutral-400">
              Toggle global banner visibility for all visitors
            </p>
          </div>
          <button
            type="button"
            onClick={() =>
              onChange((prev) => ({ ...prev, enabled: !prev.enabled }))
            }
            className={`px-3 py-1.5 rounded-md text-xs font-semibold cursor-pointer transition-colors ${
              announcement.enabled
                ? "bg-emerald-600 hover:bg-emerald-500 text-white"
                : "border border-neutral-300 dark:border-white/15 bg-white dark:bg-[#121212] text-neutral-700 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-white/[0.06]"
            }`}
          >
            {announcement.enabled ? "Active" : "Inactive"}
          </button>
        </div>

        {/* Variant Picker */}
        <div className="space-y-1.5">
          <label className="block text-[11px] font-medium text-neutral-600 dark:text-neutral-400">
            Banner style variant
          </label>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {BANNER_VARIANTS.map((variant) => {
              const selected = announcement.type === variant.id;
              return (
                <button
                  key={variant.id}
                  type="button"
                  onClick={() =>
                    onChange((prev) => ({ ...prev, type: variant.id }))
                  }
                  className={`px-3 py-2 rounded-md text-xs border text-left transition-colors cursor-pointer ${
                    selected
                      ? "bg-neutral-950 text-white border-neutral-950 dark:bg-white dark:text-neutral-950 dark:border-white font-semibold"
                      : "border-neutral-200 dark:border-white/10 text-neutral-600 dark:text-neutral-400 hover:border-neutral-400 dark:hover:border-white/25 hover:text-neutral-950 dark:hover:text-white font-medium"
                  }`}
                >
                  {variant.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Message Input */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between">
            <label className="block text-[11px] font-medium text-neutral-600 dark:text-neutral-400">
              Announcement text
            </label>
            <span className="text-[10px] font-mono tabular-nums text-neutral-400 dark:text-neutral-500">
              {announcement.message.length}/180
            </span>
          </div>
          <textarea
            value={announcement.message}
            onChange={(e) =>
              onChange((prev) => ({ ...prev, message: e.target.value }))
            }
            rows={2}
            maxLength={180}
            className="w-full p-2.5 rounded-md border border-neutral-300 dark:border-white/15 bg-white dark:bg-[#121212] text-xs text-neutral-950 dark:text-white outline-none focus:border-neutral-500 focus:ring-2 focus:ring-neutral-500/15"
          />
        </div>

        {/* Optional CTA Link */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="space-y-1.5">
            <label className="block text-[11px] font-medium text-neutral-600 dark:text-neutral-400">
              CTA link text (optional)
            </label>
            <input
              type="text"
              value={announcement.linkText || ""}
              onChange={(e) =>
                onChange((prev) => ({ ...prev, linkText: e.target.value }))
              }
              placeholder="e.g. Explore Models"
              className="w-full px-3 py-2 rounded-md border border-neutral-300 dark:border-white/15 bg-white dark:bg-[#121212] text-xs text-neutral-950 dark:text-white placeholder:text-neutral-400 dark:placeholder:text-neutral-500 outline-none focus:border-neutral-500 focus:ring-2 focus:ring-neutral-500/15"
            />
          </div>
          <div className="space-y-1.5">
            <label className="block text-[11px] font-medium text-neutral-600 dark:text-neutral-400">
              CTA link URL (optional)
            </label>
            <input
              type="text"
              value={announcement.linkUrl || ""}
              onChange={(e) =>
                onChange((prev) => ({ ...prev, linkUrl: e.target.value }))
              }
              placeholder="e.g. /entries or https://..."
              className="w-full px-3 py-2 rounded-md border border-neutral-300 dark:border-white/15 bg-white dark:bg-[#121212] text-xs font-mono text-neutral-950 dark:text-white placeholder:text-neutral-400 dark:placeholder:text-neutral-500 outline-none focus:border-neutral-500 focus:ring-2 focus:ring-neutral-500/15"
            />
          </div>
        </div>

        {/* Actions */}
        <div className="flex items-center gap-2 pt-3 border-t border-neutral-100 dark:border-white/[0.08]">
          <button
            type="button"
            onClick={() => onSave(announcement)}
            className="px-4 py-2 rounded-md text-xs font-semibold bg-neutral-950 text-white hover:bg-neutral-800 dark:bg-white dark:text-neutral-950 dark:hover:bg-neutral-200 cursor-pointer transition-colors"
          >
            Save & broadcast
          </button>
          {announcement.enabled && (
            <button
              type="button"
              onClick={() => onSave({ ...announcement, enabled: false })}
              className="px-3.5 py-2 rounded-md text-xs font-medium border border-neutral-300 dark:border-white/15 bg-white dark:bg-[#121212] text-neutral-700 dark:text-neutral-300 hover:bg-neutral-50 dark:hover:bg-white/[0.06] cursor-pointer transition-colors"
            >
              Deactivate
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

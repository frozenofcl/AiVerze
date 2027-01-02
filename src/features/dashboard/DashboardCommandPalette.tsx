import { EcosystemLogo, EntryLogo } from "../../shared/ui/EcosystemLogo";
import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowRight,
  Compass,
  LayoutGrid,
  Moon,
  Plus,
  Search,
  Sun,
  Swords,
  Terminal,
  Trophy,
  X,
  Zap,
} from "lucide-react";
import { LEADERBOARD_MODELS, type LeaderboardModel } from "../../data/leaderboardData";
import { getTopFrontierModels, loadRecentViewedNames, searchCatalogQuickMatches } from "./dashboard";
import { groupEntriesByEcosystem, type EcosystemGroup } from "../ecosystems/ecosystems";
import { useTheme } from "../../shared/lib/theme";
import type { Entry } from "../../types";
import { LabLogo } from "../../shared/ui/LabLogo";

type PaletteTab = "all" | "assets" | "labs" | "leaderboard" | "actions";

interface DashboardCommandPaletteProps {
  open: boolean;
  onClose: () => void;
  entries: Entry[];
  onSelectEntry: (entry: Entry) => void;
  onSelectEcosystem: (orgName: string) => void;
  onNavigateDirectory: (query?: string) => void;
  onNavigateLeaderboard: () => void;
  onNavigateFeatures: (subpage: "overview" | "compare" | "wizard" | "playground") => void;
  onNavigateChat: () => void;
  onAddEntry: () => void;
}

interface PaletteItem {
  id: string;
  group: "assets" | "labs" | "leaderboard" | "actions";
  title: string;
  subtitle: string;
  badge?: string;
  onTrigger: () => void;
  entry?: Entry;
  lab?: EcosystemGroup;
  model?: LeaderboardModel;
  icon?: React.ReactNode;
}

const GROUP_LABELS: Record<PaletteItem["group"], string> = {
  assets: "Catalog",
  labs: "AI Labs",
  leaderboard: "Benchmarks",
  actions: "Quick actions",
};

export const DashboardCommandPalette: React.FC<DashboardCommandPaletteProps> = ({
  open,
  onClose,
  entries,
  onSelectEntry,
  onSelectEcosystem,
  onNavigateDirectory,
  onNavigateLeaderboard,
  onNavigateFeatures,
  onNavigateChat,
  onAddEntry,
}) => {
  const { resolvedTheme, setTheme } = useTheme();
  const isDark = resolvedTheme === "amoled";
  const [query, setQuery] = useState("");
  const [tab, setTab] = useState<PaletteTab>("all");
  const [activeIdx, setActiveIdx] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const itemRefs = useRef<Array<HTMLButtonElement | null>>([]);

  useEffect(() => {
    if (!open) return;
    const timer = window.setTimeout(() => {
      inputRef.current?.focus();
    }, 30);
    return () => window.clearTimeout(timer);
  }, [open]);

  const ecosystems = useMemo(() => groupEntriesByEcosystem(entries), [entries]);
  const frontierModels = useMemo(
    () => getTopFrontierModels(LEADERBOARD_MODELS, { limit: 40 }),
    [],
  );

  const recentEntries = useMemo(() => {
    if (!open) return [];
    const names = loadRecentViewedNames();
    const map = new Map(entries.map((e) => [e.name, e]));
    return names.map((n) => map.get(n)).filter((e): e is Entry => Boolean(e)).slice(0, 4);
  }, [open, entries]);

  const actionItems = useMemo<PaletteItem[]>(() => {
    return [
      {
        id: "act-directory",
        group: "actions",
        title: "Browse Full AI Catalog",
        subtitle: `Explore all ${entries.length} verified models, frameworks, datasets & tools`,
        badge: "Directory",
        icon: <LayoutGrid size={15} />,
        onTrigger: () => {
          onClose();
          onNavigateDirectory(query.trim() || undefined);
        },
      },
      {
        id: "act-leaderboard",
        group: "actions",
        title: "Open Frontier Benchmark Leaderboard",
        subtitle: "Intelligence index, token speed (tok/s), pricing & latency",
        badge: "Rankings",
        icon: <Trophy size={15} />,
        onTrigger: () => {
          onClose();
          onNavigateLeaderboard();
        },
      },
      {
        id: "act-compare",
        group: "actions",
        title: "Launch Compare models",
        subtitle: "Head-to-head specs, licenses & architecture comparison",
        badge: "Compare",
        icon: <Swords size={15} />,
        onTrigger: () => {
          onClose();
          onNavigateFeatures("compare");
        },
      },
      {
        id: "act-wizard",
        group: "actions",
        title: "Start AI Tool finder",
        subtitle: "Get matched recommendations for your stack, goal & license",
        badge: "Advisor",
        icon: <Compass size={15} />,
        onTrigger: () => {
          onClose();
          onNavigateFeatures("wizard");
        },
      },
      {
        id: "act-playground",
        group: "actions",
        title: "Open Model Playground (Groq LPU)",
        subtitle: "Prompt and compare live LLMs side by side",
        badge: "Live",
        icon: <Terminal size={15} />,
        onTrigger: () => {
          onClose();
          onNavigateFeatures("playground");
        },
      },
      {
        id: "act-vox",
        group: "actions",
        title: "Ask Vox AI Assistant",
        subtitle: "Chat with citation-grounded AiVerze research assistant",
        badge: "Groq LPU",
        icon: <Zap size={15} />,
        onTrigger: () => {
          onClose();
          onNavigateChat();
        },
      },
      {
        id: "act-submit",
        group: "actions",
        title: "Submit a New AI Asset",
        subtitle: "Propose a model, framework, dataset, or tool for review",
        badge: "Contribute",
        icon: <Plus size={15} />,
        onTrigger: () => {
          onClose();
          onAddEntry();
        },
      },
      {
        id: "act-theme",
        group: "actions",
        title: isDark ? "Switch to light mode" : "Switch to dark mode",
        subtitle: "Toggle global interface theme immediately",
        badge: "Theme",
        icon: isDark ? <Sun size={15} /> : <Moon size={15} />,
        onTrigger: () => {
          setTheme(isDark ? "light" : "amoled");
          onClose();
        },
      },
    ];
  }, [
    entries.length,
    isDark,
    onAddEntry,
    onClose,
    onNavigateChat,
    onNavigateDirectory,
    onNavigateFeatures,
    onNavigateLeaderboard,
    query,
    setTheme,
  ]);

  const items = useMemo<PaletteItem[]>(() => {
    const q = query.trim().toLowerCase();
    const list: PaletteItem[] = [];

    if (tab === "all" || tab === "assets") {
      const matchedAssets = q
        ? searchCatalogQuickMatches(entries, q, tab === "assets" ? 12 : 6)
        : recentEntries.length > 0
        ? recentEntries
        : entries.filter((e) => e.popular).slice(0, 5);

      for (const entry of matchedAssets) {
        list.push({
          id: `asset-${entry.name}`,
          group: "assets",
          title: entry.name,
          subtitle: `${entry.org} · ${entry.task} · ${entry.license}`,
          badge: entry.type,
          entry,
          onTrigger: () => {
            onClose();
            onSelectEntry(entry);
          },
        });
      }
    }

    if (tab === "all" || tab === "labs") {
      const matchedLabs = q
        ? ecosystems
            .filter(
              (eco) =>
                eco.name.toLowerCase().includes(q) ||
                eco.domain.toLowerCase().includes(q),
            )
            .slice(0, tab === "labs" ? 10 : 4)
        : ecosystems.slice(0, 3);

      for (const lab of matchedLabs) {
        list.push({
          id: `lab-${lab.id}`,
          group: "labs",
          title: lab.name,
          subtitle: `${lab.totalCount} verified assets · ${lab.domain}`,
          badge: "Lab",
          lab,
          onTrigger: () => {
            onClose();
            onSelectEcosystem(lab.name);
          },
        });
      }
    }

    if (tab === "all" || tab === "leaderboard") {
      const matchedModels = q
        ? frontierModels
            .filter(
              (m) =>
                m.releaseName.toLowerCase().includes(q) ||
                m.creator.toLowerCase().includes(q),
            )
            .slice(0, tab === "leaderboard" ? 10 : 4)
        : frontierModels.slice(0, 4);

      for (const m of matchedModels) {
        list.push({
          id: `lb-${m.id}`,
          group: "leaderboard",
          title: m.releaseName,
          subtitle: `${m.creator} · Intelligence ${m.intelligenceIndex != null ? Math.round(m.intelligenceIndex) : "--"} · ${
            m.speedMedian ? `${Math.round(m.speedMedian)} tok/s` : m.contextWindow
          }`,
          badge: m.license,
          model: m,
          onTrigger: () => {
            onClose();
            const match = entries.find(
              (e) =>
                e.name.toLowerCase() === m.releaseName.toLowerCase() ||
                e.name.toLowerCase().includes(m.releaseName.toLowerCase()),
            );
            if (match) onSelectEntry(match);
            else onNavigateLeaderboard();
          },
        });
      }
    }

    if (tab === "all" || tab === "actions") {
      const matchedActions = q
        ? actionItems.filter(
            (a) =>
              a.title.toLowerCase().includes(q) ||
              a.subtitle.toLowerCase().includes(q),
          )
        : actionItems.slice(0, tab === "actions" ? actionItems.length : 5);
      list.push(...matchedActions);
    }

    return list;
  }, [
    actionItems,
    ecosystems,
    entries,
    frontierModels,
    onClose,
    onNavigateLeaderboard,
    onSelectEcosystem,
    onSelectEntry,
    query,
    recentEntries,
    tab,
  ]);

  const safeActiveIdx = items.length === 0 ? 0 : Math.min(activeIdx, items.length - 1);

  useEffect(() => {
    if (!open) return;
    itemRefs.current[safeActiveIdx]?.scrollIntoView({ block: "nearest" });
  }, [open, safeActiveIdx, tab, query]);

  useEffect(() => {
    if (!open) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        onClose();
      } else if (e.key === "ArrowDown" && items.length > 0) {
        e.preventDefault();
        setActiveIdx((prev) => (prev + 1) % items.length);
      } else if (e.key === "ArrowUp" && items.length > 0) {
        e.preventDefault();
        setActiveIdx((prev) => (prev - 1 + items.length) % items.length);
      } else if (e.key === "Enter" && items[safeActiveIdx]) {
        e.preventDefault();
        items[safeActiveIdx].onTrigger();
      }
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [items, onClose, open, safeActiveIdx]);

  if (!open) return null;

  const tabs: Array<{ id: PaletteTab; label: string }> = [
    { id: "all", label: "All" },
    { id: "assets", label: "Catalog" },
    { id: "labs", label: "AI Labs" },
    { id: "leaderboard", label: "Benchmarks" },
    { id: "actions", label: "Quick Actions" },
  ];

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center p-4 pt-[8vh] sm:pt-[12vh] bg-black/60 dark:bg-black/75 backdrop-blur-sm animate-[fadeIn_0.15s_ease-out]"
      role="dialog"
      aria-modal="true"
      aria-label="Global AiVerze Command Palette"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-2xl overflow-hidden rounded-xl border border-neutral-200 dark:border-white/10 bg-white dark:bg-[#121212] text-neutral-950 dark:text-neutral-50 shadow-2xl text-left"
      >
        {/* Top Input */}
        <div className="flex items-center gap-3 px-4 py-3.5 border-b border-neutral-200 dark:border-white/[0.08]">
          <Search size={16} className="text-neutral-400 dark:text-neutral-500 shrink-0" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setActiveIdx(0);
            }}
            placeholder="Jump to any AI model, lab, benchmark, or workflow…"
            className="flex-1 min-w-0 bg-transparent text-sm text-neutral-950 dark:text-white focus:outline-none placeholder:text-neutral-400 dark:placeholder:text-neutral-500"
          />
          {query && (
            <button
              type="button"
              onClick={() => {
                setQuery("");
                setActiveIdx(0);
              }}
              className="p-1 rounded-md text-neutral-400 hover:text-neutral-950 dark:hover:text-white hover:bg-neutral-100 dark:hover:bg-white/[0.06] transition-colors cursor-pointer shrink-0"
              aria-label="Clear command query"
            >
              <X size={14} />
            </button>
          )}
          <kbd className="text-[10px] font-mono px-1.5 py-0.5 rounded border border-neutral-200 dark:border-white/10 bg-neutral-50 dark:bg-[#191919] text-neutral-500 dark:text-neutral-400 shrink-0">
            ESC
          </kbd>
        </div>

        {/* Scope Tabs */}
        <div
          role="tablist"
          aria-label="Search scope"
          className="flex items-center gap-5 px-4 border-b border-neutral-200 dark:border-white/[0.08] overflow-x-auto no-scrollbar"
        >
          {tabs.map((t) => {
            const active = tab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => {
                  setTab(t.id);
                  setActiveIdx(0);
                }}
                className={`relative py-2.5 text-xs whitespace-nowrap shrink-0 cursor-pointer border-b-2 -mb-px transition-colors ${
                  active
                    ? "border-neutral-950 dark:border-white text-neutral-950 dark:text-white font-semibold"
                    : "border-transparent text-neutral-500 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-white font-medium"
                }`}
              >
                {t.label}
              </button>
            );
          })}
        </div>

        {/* Results */}
        <div className="max-h-[54vh] overflow-y-auto p-1.5">
          {items.length === 0 ? (
            <div className="py-12 px-4 text-center space-y-3">
              <Search size={18} className="mx-auto text-neutral-400 dark:text-neutral-500" />
              <p className="text-xs font-medium text-neutral-500 dark:text-neutral-400">
                No instant matches for &ldquo;{query}&rdquo;.
              </p>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onNavigateDirectory(query.trim());
                }}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md text-xs font-semibold bg-neutral-950 text-white hover:bg-neutral-800 dark:bg-white dark:text-neutral-950 dark:hover:bg-neutral-200 transition-colors cursor-pointer"
              >
                <span>Search full directory</span>
                <ArrowRight size={12} />
              </button>
            </div>
          ) : (
            items.map((item, idx) => {
              const isSelected = idx === safeActiveIdx;
              const prevGroup = idx > 0 ? items[idx - 1].group : null;
              const showGroupHeader = tab === "all" && item.group !== prevGroup;

              return (
                <React.Fragment key={item.id}>
                  {showGroupHeader && (
                    <div
                      className={`px-2.5 pb-1 text-[11px] font-medium text-neutral-500 dark:text-neutral-400 ${
                        idx === 0
                          ? "pt-1.5"
                          : "pt-2.5 mt-1.5 border-t border-neutral-100 dark:border-white/[0.06]"
                      }`}
                    >
                      {GROUP_LABELS[item.group]}
                    </div>
                  )}
                  <button
                    ref={(el) => {
                      itemRefs.current[idx] = el;
                    }}
                    type="button"
                    onMouseEnter={() => setActiveIdx(idx)}
                    onClick={item.onTrigger}
                    className={`w-full flex items-center justify-between gap-3 px-2.5 py-2 rounded-md text-left transition-colors cursor-pointer ${
                      isSelected
                        ? "bg-neutral-100 dark:bg-white/[0.08]"
                        : "hover:bg-neutral-50 dark:hover:bg-white/[0.04]"
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      {item.model ? (
                        <div className="w-7 h-7 rounded-md border border-neutral-200 dark:border-white/10 bg-white dark:bg-[#191919] flex items-center justify-center shrink-0">
                          <LabLogo creator={item.model.creator} size={16} />
                        </div>
                      ) : item.lab ? (
                        <EcosystemLogo name={item.lab.name} website={item.lab.website} size={28} />
                      ) : item.entry ? (
                        <EntryLogo entry={item.entry} size={28} />
                      ) : (
                        <span className="w-7 h-7 rounded-md border border-neutral-200 dark:border-white/10 bg-neutral-50 dark:bg-[#191919] text-neutral-600 dark:text-neutral-400 flex items-center justify-center shrink-0">
                          {item.icon}
                        </span>
                      )}

                      <div className="min-w-0">
                        <p className="text-[13px] font-semibold tracking-[-0.01em] truncate text-neutral-950 dark:text-white leading-snug">
                          {item.title}
                        </p>
                        <p className="text-[11px] truncate text-neutral-500 dark:text-neutral-400 leading-snug">
                          {item.subtitle}
                        </p>
                      </div>
                    </div>

                    {item.badge && (
                      <span className="text-[10px] font-mono font-medium px-1.5 py-0.5 rounded border border-neutral-200 dark:border-white/10 bg-neutral-50 dark:bg-[#191919] text-neutral-600 dark:text-neutral-300 shrink-0">
                        {item.badge}
                      </span>
                    )}
                  </button>
                </React.Fragment>
              );
            })
          )}
        </div>

        {/* Footer Hints */}
        <div className="flex items-center justify-between gap-3 px-4 py-2.5 border-t border-neutral-200 dark:border-white/[0.08] bg-neutral-50/70 dark:bg-[#0e0e0e] text-[11px] text-neutral-500 dark:text-neutral-400">
          <div className="flex items-center gap-3 flex-wrap">
            <span className="inline-flex items-center gap-1.5">
              <kbd className="px-1 py-0.5 rounded border border-neutral-200 dark:border-white/10 bg-white dark:bg-[#191919] font-mono text-[10px] leading-none text-neutral-600 dark:text-neutral-300">
                ↑↓
              </kbd>
              <span>Navigate</span>
            </span>
            <span className="inline-flex items-center gap-1.5">
              <kbd className="px-1 py-0.5 rounded border border-neutral-200 dark:border-white/10 bg-white dark:bg-[#191919] font-mono text-[10px] leading-none text-neutral-600 dark:text-neutral-300">
                ↵
              </kbd>
              <span>Select</span>
            </span>
            <span className="inline-flex items-center gap-1.5">
              <kbd className="px-1 py-0.5 rounded border border-neutral-200 dark:border-white/10 bg-white dark:bg-[#191919] font-mono text-[10px] leading-none text-neutral-600 dark:text-neutral-300">
                ESC
              </kbd>
              <span>Close</span>
            </span>
          </div>
          <span className="font-mono tabular-nums text-neutral-600 dark:text-neutral-400 shrink-0">
            {query ? `${items.length} matches` : `${entries.length} verified assets`}
          </span>
        </div>
      </div>
    </div>
  );
};

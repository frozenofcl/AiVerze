import { EntryLogo } from "../../shared/ui/EcosystemLogo";
import { ArrowRight, Command, Compass, Search, Columns2, Trophy, X, MessageCircle } from "lucide-react";
import React, { useMemo, useRef, useState } from "react";
import { getFeaturedResources, searchCatalogQuickMatches } from "./dashboard";
import { LEADERBOARD_MODELS } from "../../data/leaderboardData";
import { useTheme } from "../../shared/lib/theme";
import type { Entry, EntryRatingSummary } from "../../types";

interface DashboardHeroProps {
  onSignup?: () => void;
  ecosystemsCount?: number;
  entries?: Entry[];
  ratingSummaries?: Record<string, EntryRatingSummary>;
  onScrollToCatalog: () => void;
  onSelectEntry?: (entry: Entry) => void;
  onSelectEcosystem?: (orgName: string) => void;
  onOpenCommandPalette?: () => void;
  onNavigateDirectory?: (query?: string) => void;
  onNavigateLeaderboard?: () => void;
  onNavigateFeatures?: (subpage: "compare" | "wizard" | "playground") => void;
  onNavigateChat?: () => void;
}

const ECOSYSTEMS = [
  { name: "DeepSeek", org: "DeepSeek AI" },
  { name: "Gemini", org: "Google DeepMind" },
  { name: "Llama", org: "Meta AI" },
  { name: "Qwen", org: "Alibaba (Qwen)" },
  { name: "Claude", org: "Anthropic" },
  { name: "Mistral", org: "Mistral AI" },
  { name: "GPT", org: "OpenAI" },
  { name: "Gemma", org: "Google DeepMind" },
  { name: "Grok", org: "xAI" },
  { name: "Phi", org: "Microsoft" },
  { name: "Kimi", org: "Moonshot AI" },
  { name: "GLM", org: "Zhipu AI (THUDM)" },
];
export const DashboardHero: React.FC<DashboardHeroProps> = ({
  onSignup,
  ecosystemsCount = 200,
  entries = [],
  ratingSummaries,
  onScrollToCatalog,
  onSelectEntry,
  onSelectEcosystem,
  onOpenCommandPalette,
  onNavigateDirectory,
  onNavigateLeaderboard,
  onNavigateFeatures,
  onNavigateChat,
}) => {
  const { resolvedTheme } = useTheme();
  const isAmoled = resolvedTheme === "amoled";
  const { models, tools, datasets, latest } = useMemo(() => {
    const models = entries.filter(e => e.type === "Model");
    const datasets = entries.filter(e => e.type === "Dataset");
    const tools = entries.filter(e => ["AI", "Framework", "Platform"].includes(e.type));
    const latest = entries.reduce((timestamp, entry) =>
      Math.max(timestamp, Date.parse(entry.created_at ?? "") || 0), 0);
    return { models, tools, datasets, latest };
  }, [entries]);

  const featured = useMemo(
    () => getFeaturedResources({ models, tools, datasets }, LEADERBOARD_MODELS, ratingSummaries),
    [models, tools, datasets, ratingSummaries],
  );

  const [heroQuery, setHeroQuery] = useState("");
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);
  const searchInputRef = useRef<HTMLInputElement>(null);

  const quickMatches = useMemo(() => {
    if (!heroQuery.trim() || entries.length === 0) return [];
    return searchCatalogQuickMatches(entries, heroQuery, 6);
  }, [entries, heroQuery]);

  const handleSelectResult = (entry: Entry) => {
    setDropdownOpen(false);
    setHeroQuery("");
    setActiveIndex(-1);
    onSelectEntry?.(entry);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "ArrowDown" && quickMatches.length > 0) {
      e.preventDefault();
      setActiveIndex((prev) => (prev < quickMatches.length - 1 ? prev + 1 : 0));
    } else if (e.key === "ArrowUp" && quickMatches.length > 0) {
      e.preventDefault();
      setActiveIndex((prev) => (prev > 0 ? prev - 1 : quickMatches.length - 1));
    } else if (e.key === "Enter") {
      if (activeIndex >= 0 && activeIndex < quickMatches.length) {
        e.preventDefault();
        handleSelectResult(quickMatches[activeIndex]);
      } else if (heroQuery.trim() && onNavigateDirectory) {
        e.preventDefault();
        setDropdownOpen(false);
        onNavigateDirectory(heroQuery.trim());
      }
    } else if (e.key === "Escape") {
      setDropdownOpen(false);
      setActiveIndex(-1);
      searchInputRef.current?.blur();
    }
  };

  return (

    <section className="border-b border-neutral-200 bg-white text-neutral-950 dark:border-white/10 dark:bg-neutral-950 dark:text-neutral-50">
      <div className="mx-auto grid max-w-7xl gap-9 px-5 py-9 sm:px-8 lg:grid-cols-[1.45fr_1fr] lg:items-center lg:gap-16 lg:py-16">
        <div className="min-w-0">
          <h1 className="text-4xl font-semibold tracking-[-0.045em] sm:text-5xl">AI directory</h1>
          <p className="mt-3 text-base text-neutral-600 dark:text-neutral-400">
            {models.length} models · {tools.length} tools · {datasets.length} datasets · {ecosystemsCount} labs
          </p>
          <div className="relative z-30 mt-6">
            <div className="flex items-center gap-3 rounded-lg border border-neutral-300 px-4 py-3 focus-within:border-neutral-500 focus-within:ring-2 focus-within:ring-neutral-500/15 dark:border-neutral-700">
            <Search size={16} className="text-neutral-400 shrink-0" />
            <input
              ref={searchInputRef}
              type="text"
              value={heroQuery}
              onChange={(e) => {
                setHeroQuery(e.target.value);
                setActiveIndex(-1);
                setDropdownOpen(true);
              }}
              onFocus={() => setDropdownOpen(true)}
              onBlur={() => window.setTimeout(() => setDropdownOpen(false), 180)}
              onKeyDown={handleKeyDown}
              placeholder={`Search ${entries.length} AI resources…`}
              aria-label="Search AI resources"
              className="flex-1 min-w-0 bg-transparent text-sm text-neutral-900 dark:text-white placeholder:text-neutral-400 focus:outline-none"
            />
            {heroQuery && (
              <button
                type="button"
                onClick={() => {
                  setHeroQuery("");
                  setActiveIndex(-1);
                  searchInputRef.current?.focus();
                }}
                aria-label="Clear search"
                className="p-1 rounded-full text-neutral-400 hover:text-neutral-700 dark:hover:text-white transition-colors cursor-pointer"
              >
                <X size={14} />
              </button>
            )}
            {onOpenCommandPalette && (
              <button
                type="button"
                onClick={onOpenCommandPalette}
                title="Open Global Command Palette (⌘K)"
                className={`hidden sm:inline-flex items-center gap-1 rounded-xl border px-2 py-1 text-[11px] font-semibold transition-colors cursor-pointer shrink-0 ${
                  isAmoled
                    ? "border-white/10 bg-white/[0.05] text-neutral-300 hover:bg-white/[0.1]"
                    : "border-neutral-200 bg-neutral-100 text-neutral-600 hover:bg-neutral-200/80"
                }`}
              >
                <Command size={11} />
                <span>K</span>
              </button>
            )}
          </div>

          {/* Live Search Dropdown */}
          {dropdownOpen && heroQuery.trim().length > 0 && (
            <div
              className={`absolute left-0 right-0 top-[calc(100%+8px)] z-50 overflow-hidden rounded-2xl border text-left shadow-2xl backdrop-blur-2xl ${
                isAmoled
                  ? "border-white/12 bg-[#121212]/95"
                  : "border-neutral-200 bg-white/98"
              }`}
            >
              {quickMatches.length === 0 ? (
                <div className="px-4 py-6 text-center text-xs text-neutral-500 dark:text-neutral-400">
                  No direct matches for &ldquo;{heroQuery}&rdquo;.{" "}
                  {onNavigateDirectory && (
                    <button
                      type="button"
                      onMouseDown={(e) => {
                        e.preventDefault();
                        onNavigateDirectory(heroQuery.trim());
                      }}
                      className="font-semibold text-neutral-600 dark:text-neutral-400 hover:underline cursor-pointer"
                    >
                      Search full directory →
                    </button>
                  )}
                </div>
              ) : (
                <>
                  {quickMatches.map((item, idx) => {
                    const isActive = idx === activeIndex;
                    return (
                      <button
                        key={item.name}
                        type="button"
                        onMouseDown={(e) => {
                          e.preventDefault();
                          handleSelectResult(item);
                        }}
                        onMouseEnter={() => setActiveIndex(idx)}
                        className={`w-full flex items-center gap-3 px-4 py-2.5 text-left transition-colors border-b last:border-0 cursor-pointer ${
                          isAmoled ? "border-white/[0.06]" : "border-neutral-100"
                        } ${
                          isActive
                            ? isAmoled
                              ? "bg-neutral-500/15"
                              : "bg-neutral-50/90"
                            : isAmoled
                            ? "hover:bg-white/[0.04]"
                            : "hover:bg-neutral-50"
                        }`}
                      >
                        <EntryLogo entry={item} size={28} />
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-2">
                            <span className="text-xs sm:text-sm font-semibold text-neutral-900 dark:text-white truncate">
                              {item.name}
                            </span>
                            {item.popular && (
                              <span className="text-[9px] font-bold uppercase px-1.5 py-0.5 rounded-full bg-amber-500/15 text-amber-600 dark:text-amber-300">
                                Flagship
                              </span>
                            )}
                          </div>
                          <p className="text-[11px] text-neutral-500 dark:text-neutral-400 truncate">
                            {item.org} · {item.task} · {item.license}
                          </p>
                        </div>
                        <span
                          className={`text-[10px] font-semibold px-2 py-0.5 rounded-full border shrink-0 ${
                            isAmoled
                              ? "border-white/10 bg-white/[0.04] text-neutral-300"
                              : "border-neutral-200 bg-neutral-100 text-neutral-700"
                          }`}
                        >
                          {item.type}
                        </span>
                      </button>
                    );
                  })}
                  {onNavigateDirectory && (
                    <button
                      type="button"
                      onMouseDown={(e) => {
                        e.preventDefault();
                        setDropdownOpen(false);
                        onNavigateDirectory(heroQuery.trim());
                      }}
                      className={`w-full flex items-center justify-between px-4 py-2.5 text-xs font-semibold transition-colors cursor-pointer ${
                        isAmoled
                          ? "bg-[#191919] text-neutral-300 hover:bg-neutral-500/15"
                          : "bg-neutral-50 text-neutral-600 hover:bg-neutral-50"
                      }`}
                    >
                      <span>Search &ldquo;{heroQuery.trim()}&rdquo; in the directory</span>
                      <ArrowRight size={13} />
                    </button>
                  )}
                </>
              )}
            </div>
          )}
        </div>


          <div className="mt-4 flex flex-wrap gap-x-5 gap-y-1 text-sm font-medium text-neutral-700 dark:text-neutral-300 [&>button]:inline-flex [&>button]:items-center [&>button]:gap-1.5 [&>button]:py-2 [&>button:hover]:underline">
            <button onClick={onNavigateLeaderboard}><Trophy size={15}/>Rankings</button>
            <button onClick={() => onNavigateFeatures?.("compare")}><Columns2 size={15}/>Compare models</button>
            <button onClick={() => onNavigateFeatures?.("wizard")}><Compass size={15}/>Tool finder</button>
            <button onClick={onNavigateChat}><MessageCircle size={15}/>Ask Vox</button>
          </div>
          <div className="mt-6 flex flex-wrap items-center gap-5 text-sm font-medium">
            <button onClick={() => onNavigateDirectory?.()} className="inline-flex items-center gap-3 rounded-md bg-neutral-950 px-4 py-2.5 text-white hover:bg-neutral-800 dark:bg-white dark:text-black">
              Browse all resources <ArrowRight size={16}/>
            </button>
            <button onClick={onScrollToCatalog} className="hover:underline">Your picks ↓</button>
          </div>
        </div>
        <aside className="min-w-0">
          <div className="flex items-center justify-between border-b border-neutral-200 pb-3 dark:border-white/15">
            <h2 className="font-semibold">Featured resources</h2>
            <button className="text-sm hover:underline" onClick={() => onNavigateDirectory?.()}>View all →</button>
          </div>
          {featured.map(({ entry, label }) => entry && (
            <button key={label} onClick={() => onSelectEntry?.(entry)}
              className="group flex w-full items-center gap-4 border-b border-neutral-200 py-4 text-left dark:border-white/10">
              <EntryLogo entry={entry} size={30} />
              <span className="min-w-0 flex-1">
                <span className="block truncate font-medium group-hover:underline">{entry.name}</span>
                <span className="block truncate text-sm text-neutral-500 dark:text-neutral-400">{entry.task}</span>
              </span>
              <span className="text-xs text-neutral-500 dark:text-neutral-400">{label}</span>
              <ArrowRight size={14}/>
            </button>
          ))}
        </aside>
      </div>
      <div className="mx-auto flex max-w-7xl flex-wrap items-baseline gap-x-5 gap-y-1 px-5 pb-6 text-sm sm:px-8">
        <span className="font-semibold">Model families</span>
        {ECOSYSTEMS.map(({name, org}) => (
          <button key={name} onClick={() => onSelectEcosystem?.(org)} className="py-1 text-neutral-600 hover:underline dark:text-neutral-400">{name}</button>
        ))}
      </div>
      <div className="mx-auto flex max-w-7xl flex-wrap justify-between gap-2 px-5 pb-5 text-xs text-neutral-500 sm:px-8 dark:text-neutral-400">
            <div>
              {latest > 0 && <>Last added {new Date(latest).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })} · </>}
              <a href="/leaderboard" target="_blank" rel="noreferrer" className="underline underline-offset-2">Leaderboard data from Artificial Analysis</a>
              <span className="block">Admins review community submissions before publication.</span>
            </div>
            {onSignup && <button type="button" onClick={onSignup} className="cursor-pointer py-2 font-semibold text-neutral-700 hover:underline dark:text-neutral-300">
              Sign up to sync bookmarks across devices →
            </button>}

      </div>
    </section>
  );
};

export default DashboardHero;

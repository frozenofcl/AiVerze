import React, { useState } from "react";
import type { Entry, EntryRatingSummary } from "../../types";
import { useAuth } from "../account/AuthContext";
import { EntryLogo } from "../../shared/ui/EcosystemLogo";
import {
  Lock,
  ArrowLeftRight,
  ChevronDown,
  Star,
  Bookmark,
  ShieldCheck,
  AlertTriangle,
  CheckCircle2,
  GitCompare,
  Search,
  ArrowRight,
} from "lucide-react";

interface CompareArenaProps {
  entries: Entry[];
  compareToolA: string;
  setCompareToolA: (t: string) => void;
  compareToolB: string;
  setCompareToolB: (t: string) => void;
  setSelected: (entry: Entry | null) => void;
  ratingSummaries: Record<string, EntryRatingSummary>;
  bookmarks: string[];
}

export const CompareArena: React.FC<CompareArenaProps> = ({
  entries,
  compareToolA,
  setCompareToolA,
  compareToolB,
  setCompareToolB,
  setSelected,
  ratingSummaries,
  bookmarks,
}) => {
  const { user, openAuthModal } = useAuth();

  const [searchA, setSearchA] = useState("");
  const [openA, setOpenA] = useState(false);

  const [searchB, setSearchB] = useState("");
  const [openB, setOpenB] = useState(false);

  const entryA = entries.find((e) => e.name === compareToolA) || entries[0];
  const entryB = entries.find((e) => e.name === compareToolB) || entries[1] || entries[0];

  const presets = [
    { label: "Muse Glimmer vs Mistral 5", a: "Muse Glimmer 1.5", b: "Mistral 5 Flash" },
    { label: "GPT-6.3 vs Claude 5.2", a: "GPT-6.3 Astra", b: "Claude Fable 5.2" },
    { label: "PyTorch vs TensorFlow", a: "PyTorch", b: "TensorFlow" },
    { label: "DeepSeek V4.1 vs Qwen4", a: "DeepSeek V4.1 Flash 1214", b: "Qwen4 35B A3B" },
  ];

  const ratingA = ratingSummaries[entryA?.name]?.average || 0;
  const countA = ratingSummaries[entryA?.name]?.count || 0;
  const ratingB = ratingSummaries[entryB?.name]?.average || 0;
  const countB = ratingSummaries[entryB?.name]?.count || 0;

  const isPermissiveLicense = (lic: string) => {
    const l = lic.toLowerCase();
    return l.includes("mit") || l.includes("apache") || l.includes("bsd") || l.includes("public domain") || l.includes("cc0");
  };

  const renderStars = (rating: number) => {
    const rounded = Math.round(rating);
    return (
      <div className="flex items-center gap-0.5 text-amber-500">
        {[1, 2, 3, 4, 5].map((s) => (
          <Star
            key={s}
            size={11}
            className={s <= rounded ? "fill-current text-amber-500" : "text-neutral-300 dark:text-neutral-700"}
          />
        ))}
      </div>
    );
  };

  return (
    <section
      id="arena"
      className="relative rounded-lg border border-neutral-200 dark:border-white/10 bg-white dark:bg-[#121212] text-neutral-900 dark:text-neutral-100 scroll-mt-24 overflow-hidden"
    >
      {/* Sign-in gate */}
      {!user && (
        <div className="absolute inset-0 z-20 flex flex-col items-center justify-center p-6 text-center backdrop-blur-sm bg-white/95 dark:bg-neutral-950/95">
          <div className="w-11 h-11 rounded-lg flex items-center justify-center mb-4 border border-neutral-200 dark:border-white/10 bg-neutral-50 dark:bg-[#191919] text-neutral-900 dark:text-white">
            <Lock size={18} />
          </div>
          <h3 className="text-lg sm:text-xl font-semibold tracking-[-0.02em] text-neutral-950 dark:text-white mb-1.5">
            Compare models
          </h3>
          <p className="text-xs sm:text-sm mb-6 max-w-md leading-relaxed text-neutral-600 dark:text-neutral-400">
            Sign in to compare model specifications, benchmarks, ratings, and licenses side by side.
          </p>
          <div className="flex items-center gap-2.5 flex-wrap justify-center">
            <button
              type="button"
              onClick={() => openAuthModal("signin")}
              className="px-4 py-2 rounded-md text-xs font-medium border border-neutral-300 dark:border-white/15 bg-white dark:bg-[#121212] text-neutral-900 dark:text-neutral-100 hover:bg-neutral-50 dark:hover:bg-white/[0.06] transition-colors cursor-pointer"
            >
              Sign in
            </button>
            <button
              type="button"
              onClick={() => openAuthModal("signup")}
              className="px-4 py-2 rounded-md text-xs font-semibold bg-neutral-950 hover:bg-neutral-800 text-white dark:bg-white dark:hover:bg-neutral-200 dark:text-neutral-950 transition-colors cursor-pointer"
            >
              Create free account
            </button>
          </div>
        </div>
      )}

      {(openA || openB) && (
        <div
          className="fixed inset-0 z-20 cursor-default"
          onClick={() => {
            setOpenA(false);
            setOpenB(false);
          }}
        />
      )}

      <div
        className={`p-5 sm:p-7 ${!user ? "filter blur-xs pointer-events-none select-none" : ""}`}
        {...(!user ? { inert: true } : {})}
      >
        {/* Header */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 mb-6 pb-5 border-b border-neutral-200 dark:border-white/10">
          <div className="flex items-start gap-3 text-left">
            <div className="w-8 h-8 rounded-md border border-neutral-200 dark:border-white/10 bg-neutral-50 dark:bg-[#191919] text-neutral-800 dark:text-neutral-200 flex items-center justify-center shrink-0 mt-0.5">
              <GitCompare size={16} />
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-semibold tracking-[-0.02em] text-neutral-950 dark:text-white">
                Side-by-side comparison
              </h2>
              <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-0.5">
                Compare architecture, licenses, ratings, and benchmarks for any two catalog entries.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar py-0.5 max-w-full">
            <span className="text-[11px] font-medium text-neutral-500 dark:text-neutral-400 mr-1 shrink-0">
              Presets:
            </span>
            {presets.map((match) => (
              <button
                key={match.label}
                type="button"
                onClick={() => {
                  const targetA = entries.find((e) => e.name.toLowerCase() === match.a.toLowerCase())?.name || match.a;
                  const targetB = entries.find((e) => e.name.toLowerCase() === match.b.toLowerCase())?.name || match.b;
                  setCompareToolA(targetA);
                  setCompareToolB(targetB);
                }}
                className="px-2.5 py-1 rounded-md text-[11px] font-medium border border-neutral-200 dark:border-white/10 bg-neutral-50 dark:bg-[#191919] text-neutral-700 dark:text-neutral-300 hover:border-neutral-400 dark:hover:border-white/25 hover:text-neutral-950 dark:hover:text-white transition-colors cursor-pointer shrink-0 whitespace-nowrap"
              >
                {match.label}
              </button>
            ))}
          </div>
        </div>

        {/* Selectors */}
        <div className="grid grid-cols-1 md:grid-cols-11 gap-3 items-center mb-6 text-left relative z-30">
          {/* Selector A */}
          <div className="flex flex-col gap-1.5 md:col-span-5 relative">
            <label className="text-[11px] font-medium text-neutral-500 dark:text-neutral-400">
              Resource A
            </label>
            <button
              type="button"
              onClick={() => {
                setOpenA(!openA);
                setOpenB(false);
              }}
              className="w-full px-3.5 py-2.5 rounded-md border border-neutral-300 dark:border-white/15 bg-white dark:bg-[#191919] text-xs font-semibold text-neutral-950 dark:text-white text-left focus:outline-none focus:border-neutral-500 flex items-center justify-between transition-colors cursor-pointer"
            >
              <div className="flex items-center gap-2.5 truncate">
                {entryA && <EntryLogo entry={entryA} size={20} />}
                <span className="truncate">{entryA?.name}</span>
                <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-neutral-100 dark:bg-white/[0.06] text-neutral-500 dark:text-neutral-400">
                  {entryA?.type}
                </span>
              </div>
              <ChevronDown
                size={14}
                className={`shrink-0 ml-2 text-neutral-400 transition-transform duration-200 ${openA ? "rotate-180" : ""}`}
              />
            </button>

            {openA && (
              <div className="absolute left-0 right-0 top-full mt-1.5 p-2 rounded-lg border border-neutral-200 dark:border-white/15 bg-white dark:bg-[#141414] shadow-xl flex flex-col gap-1.5 max-h-72 z-40">
                <div className="relative">
                  <Search size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-neutral-400" />
                  <input
                    type="text"
                    placeholder="Search model or framework..."
                    value={searchA}
                    onChange={(e) => setSearchA(e.target.value)}
                    className="w-full pl-8 pr-3 py-1.5 rounded-md border border-neutral-200 dark:border-white/10 bg-neutral-50 dark:bg-[#191919] text-xs text-neutral-950 dark:text-white outline-none focus:border-neutral-500"
                    autoFocus
                  />
                </div>
                <div className="overflow-y-auto max-h-48 divide-y divide-neutral-100 dark:divide-white/[0.06] no-scrollbar">
                  {entries
                    .filter(
                      (e) =>
                        e.name.toLowerCase().includes(searchA.toLowerCase()) ||
                        e.org.toLowerCase().includes(searchA.toLowerCase())
                    )
                    .map((e) => (
                      <button
                        key={e.name}
                        type="button"
                        onClick={() => {
                          setCompareToolA(e.name);
                          setOpenA(false);
                          setSearchA("");
                        }}
                        className={`w-full text-left px-3 py-2 text-xs font-medium transition-colors flex justify-between items-center cursor-pointer ${
                          compareToolA === e.name
                            ? "bg-neutral-950 text-white dark:bg-white dark:text-neutral-950 font-semibold"
                            : "text-neutral-800 dark:text-neutral-200 hover:bg-neutral-100 dark:hover:bg-white/[0.06]"
                        }`}
                      >
                        <div className="flex items-center gap-2 truncate mr-2">
                          <EntryLogo entry={e} size={18} />
                          <span className="truncate">{e.name}</span>
                        </div>
                        <span
                          className={`text-[9.5px] font-mono px-1.5 py-0.5 rounded shrink-0 ${
                            compareToolA === e.name
                              ? "bg-white/15 dark:bg-black/15"
                              : "bg-neutral-100 dark:bg-white/[0.06] text-neutral-500 dark:text-neutral-400"
                          }`}
                        >
                          {e.type}
                        </span>
                      </button>
                    ))}
                </div>
              </div>
            )}
          </div>

          {/* Swap */}
          <div className="flex justify-center md:col-span-1 pt-2 md:pt-5">
            <button
              type="button"
              onClick={() => {
                const temp = compareToolA;
                setCompareToolA(compareToolB);
                setCompareToolB(temp);
              }}
              className="w-9 h-9 rounded-md border border-neutral-300 dark:border-white/15 bg-white dark:bg-[#191919] hover:bg-neutral-50 dark:hover:bg-white/[0.08] text-neutral-800 dark:text-neutral-200 flex items-center justify-center transition-colors cursor-pointer"
              title="Swap resources"
              aria-label="Swap resources"
            >
              <ArrowLeftRight size={14} />
            </button>
          </div>

          {/* Selector B */}
          <div className="flex flex-col gap-1.5 md:col-span-5 relative">
            <label className="text-[11px] font-medium text-neutral-500 dark:text-neutral-400">
              Resource B
            </label>
            <button
              type="button"
              onClick={() => {
                setOpenB(!openB);
                setOpenA(false);
              }}
              className="w-full px-3.5 py-2.5 rounded-md border border-neutral-300 dark:border-white/15 bg-white dark:bg-[#191919] text-xs font-semibold text-neutral-950 dark:text-white text-left focus:outline-none focus:border-neutral-500 flex items-center justify-between transition-colors cursor-pointer"
            >
              <div className="flex items-center gap-2.5 truncate">
                {entryB && <EntryLogo entry={entryB} size={20} />}
                <span className="truncate">{entryB?.name}</span>
                <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-neutral-100 dark:bg-white/[0.06] text-neutral-500 dark:text-neutral-400">
                  {entryB?.type}
                </span>
              </div>
              <ChevronDown
                size={14}
                className={`shrink-0 ml-2 text-neutral-400 transition-transform duration-200 ${openB ? "rotate-180" : ""}`}
              />
            </button>

            {openB && (
              <div className="absolute left-0 right-0 top-full mt-1.5 p-2 rounded-lg border border-neutral-200 dark:border-white/15 bg-white dark:bg-[#141414] shadow-xl flex flex-col gap-1.5 max-h-72 z-40">
                <div className="relative">
                  <Search size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-neutral-400" />
                  <input
                    type="text"
                    placeholder="Search model or framework..."
                    value={searchB}
                    onChange={(e) => setSearchB(e.target.value)}
                    className="w-full pl-8 pr-3 py-1.5 rounded-md border border-neutral-200 dark:border-white/10 bg-neutral-50 dark:bg-[#191919] text-xs text-neutral-950 dark:text-white outline-none focus:border-neutral-500"
                    autoFocus
                  />
                </div>
                <div className="overflow-y-auto max-h-48 divide-y divide-neutral-100 dark:divide-white/[0.06] no-scrollbar">
                  {entries
                    .filter(
                      (e) =>
                        e.name.toLowerCase().includes(searchB.toLowerCase()) ||
                        e.org.toLowerCase().includes(searchB.toLowerCase())
                    )
                    .map((e) => (
                      <button
                        key={e.name}
                        type="button"
                        onClick={() => {
                          setCompareToolB(e.name);
                          setOpenB(false);
                          setSearchB("");
                        }}
                        className={`w-full text-left px-3 py-2 text-xs font-medium transition-colors flex justify-between items-center cursor-pointer ${
                          compareToolB === e.name
                            ? "bg-neutral-950 text-white dark:bg-white dark:text-neutral-950 font-semibold"
                            : "text-neutral-800 dark:text-neutral-200 hover:bg-neutral-100 dark:hover:bg-white/[0.06]"
                        }`}
                      >
                        <div className="flex items-center gap-2 truncate mr-2">
                          <EntryLogo entry={e} size={18} />
                          <span className="truncate">{e.name}</span>
                        </div>
                        <span
                          className={`text-[9.5px] font-mono px-1.5 py-0.5 rounded shrink-0 ${
                            compareToolB === e.name
                              ? "bg-white/15 dark:bg-black/15"
                              : "bg-neutral-100 dark:bg-white/[0.06] text-neutral-500 dark:text-neutral-400"
                          }`}
                        >
                          {e.type}
                        </span>
                      </button>
                    ))}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Summary Cards */}
        {entryA && entryB && (
          <div className="grid grid-cols-1 md:grid-cols-2 border border-neutral-200 dark:border-white/10 rounded-lg overflow-hidden bg-neutral-200 dark:bg-white/10 gap-px mb-6 text-left">
            {[
              { entry: entryA, rating: ratingA, count: countA },
              { entry: entryB, rating: ratingB, count: countB },
            ].map(({ entry, rating, count }, idx) => (
              <div
                key={`${entry.name}-${idx}`}
                className="p-4 bg-neutral-50/70 dark:bg-[#191919] flex items-center justify-between gap-4"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <EntryLogo entry={entry} size={32} />
                  <div className="min-w-0">
                    <h3 className="text-sm font-semibold text-neutral-950 dark:text-white flex items-center gap-1.5 truncate">
                      <span className="truncate">{entry.name}</span>
                      {bookmarks.includes(entry.name) && (
                        <Bookmark size={12} className="text-amber-500 fill-current shrink-0" />
                      )}
                    </h3>
                    <p className="text-xs text-neutral-500 dark:text-neutral-400 truncate">
                      {entry.org}
                    </p>
                  </div>
                </div>
                <div className="text-right shrink-0">
                  <span className="text-[10px] font-medium px-2 py-0.5 rounded-md border border-neutral-200 dark:border-white/10 bg-white dark:bg-[#121212] text-neutral-600 dark:text-neutral-300 inline-block mb-1">
                    {entry.type}
                  </span>
                  {rating > 0 ? (
                    <div className="flex flex-col items-end gap-0.5">
                      {renderStars(rating)}
                      <span className="text-[10px] font-mono text-neutral-500 dark:text-neutral-400 tabular-nums">
                        {rating.toFixed(1)} ({count})
                      </span>
                    </div>
                  ) : (
                    <span className="block text-[10px] text-neutral-500 dark:text-neutral-400">
                      No reviews
                    </span>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Comparison Matrix */}
        {entryA && entryB && (
          <div className="border border-neutral-200 dark:border-white/10 rounded-lg overflow-hidden bg-white dark:bg-[#121212]">
            {[
              { label: "Organization", a: entryA.org, b: entryB.org },
              { label: "Category", a: entryA.type, b: entryB.type, badge: true },
              { label: "Primary task", a: entryA.task, b: entryB.task },
              {
                label: "Rating",
                a: ratingA > 0 ? `${ratingA.toFixed(1)} ★ (${countA} reviews)` : "No reviews",
                b: ratingB > 0 ? `${ratingB.toFixed(1)} ★ (${countB} reviews)` : "No reviews",
                ratingAdv: ratingA !== ratingB,
              },
              { label: "Released", a: entryA.year.toString(), b: entryB.year.toString() },
              {
                label: "License",
                a: entryA.license,
                b: entryB.license,
                shield: true,
              },
              { label: "Parameters / size", a: entryA.size, b: entryB.size },
              { label: "Benchmarks", a: entryA.benchmarks || "N/A", b: entryB.benchmarks || "N/A", full: true },
              { label: "Limitations", a: entryA.limitations || "None reported", b: entryB.limitations || "None reported", full: true, warning: true },
              { label: "Architecture", a: entryA.architecture, b: entryB.architecture },
              { label: "Summary", a: entryA.description || entryA.summary, b: entryB.description || entryB.summary, full: true },
            ].map((row) => {
              const differs = row.a !== row.b;
              return (
                <div
                  key={row.label}
                  className={`grid grid-cols-1 md:grid-cols-5 border-b border-neutral-200 dark:border-white/[0.08] last:border-b-0 text-xs leading-relaxed ${
                    differs && !row.full ? "bg-neutral-50/70 dark:bg-white/[0.02]" : ""
                  }`}
                >
                  <div className="p-3 md:pl-4 md:col-span-1 font-medium border-b md:border-b-0 md:border-r border-neutral-200 dark:border-white/[0.08] flex items-center text-left text-[11px] bg-neutral-50 dark:bg-[#191919] text-neutral-600 dark:text-neutral-400">
                    <span className="flex items-center gap-1.5">
                      {row.warning && <AlertTriangle size={12} className="text-amber-500 shrink-0" />}
                      {row.shield && <ShieldCheck size={12} className="text-neutral-500 dark:text-neutral-400 shrink-0" />}
                      {row.label}
                    </span>
                  </div>

                  {[row.a, row.b].map((val, vi) => {
                    const isCompetitorA = vi === 0;
                    let hasAdvantage = false;
                    if (row.ratingAdv) {
                      hasAdvantage = isCompetitorA ? ratingA > ratingB : ratingB > ratingA;
                    }
                    if (row.shield) {
                      const compliance = isCompetitorA ? isPermissiveLicense(entryA.license) : isPermissiveLicense(entryB.license);
                      const peerCompliance = isCompetitorA ? isPermissiveLicense(entryB.license) : isPermissiveLicense(entryA.license);
                      if (compliance && !peerCompliance) {
                        hasAdvantage = true;
                      }
                    }

                    return (
                      <div
                        key={vi}
                        className={`p-3 md:col-span-2 ${
                          vi === 0 ? "border-b md:border-b-0 md:border-r border-neutral-200 dark:border-white/[0.08]" : ""
                        } text-neutral-900 dark:text-neutral-100 flex items-center justify-between gap-2`}
                      >
                        <div className="flex items-start sm:items-center gap-2 text-left min-w-0">
                          <span className="md:hidden text-[10px] font-semibold text-neutral-500 dark:text-neutral-400 shrink-0 pt-0.5 sm:pt-0">
                            {isCompetitorA ? entryA.name : entryB.name}:
                          </span>
                          {row.badge ? (
                            <span className="text-[10px] font-medium px-2 py-0.5 rounded-md border border-neutral-200 dark:border-white/10 bg-neutral-100 dark:bg-[#191919] text-neutral-800 dark:text-neutral-200">
                              {val}
                            </span>
                          ) : (
                            <span className={row.full ? "font-normal leading-relaxed text-neutral-600 dark:text-neutral-300" : "font-medium text-neutral-950 dark:text-white"}>
                              {val}
                            </span>
                          )}
                        </div>

                        {hasAdvantage && (
                          <span className="text-[10px] font-medium px-2 py-0.5 rounded-md inline-flex items-center gap-1 shrink-0 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border border-emerald-500/20">
                            <CheckCircle2 size={11} /> Advantage
                          </span>
                        )}
                      </div>
                    );
                  })}
                </div>
              );
            })}

            {/* Matrix Footer */}
            <div className="grid grid-cols-1 md:grid-cols-5 border-t border-neutral-200 dark:border-white/10 text-xs font-medium bg-neutral-50 dark:bg-[#191919]">
              <div className="hidden md:block md:col-span-1 border-r border-neutral-200 dark:border-white/10" />
              <button
                type="button"
                onClick={() => setSelected(entryA)}
                className="p-3 md:col-span-2 border-b md:border-b-0 md:border-r border-neutral-200 dark:border-white/10 text-neutral-900 dark:text-white hover:bg-neutral-100 dark:hover:bg-white/[0.06] transition-colors cursor-pointer flex items-center justify-center gap-1.5"
              >
                <span>Inspect {entryA.name}</span>
                <ArrowRight size={13} />
              </button>
              <button
                type="button"
                onClick={() => setSelected(entryB)}
                className="p-3 md:col-span-2 text-neutral-900 dark:text-white hover:bg-neutral-100 dark:hover:bg-white/[0.06] transition-colors cursor-pointer flex items-center justify-center gap-1.5"
              >
                <span>Inspect {entryB.name}</span>
                <ArrowRight size={13} />
              </button>
            </div>
          </div>
        )}
      </div>
    </section>
  );
};

import React, { useEffect, useMemo, useState } from "react";
import {
  computeLicenseMix,
  fetchDashboardRadarBundle,
  fetchDashboardStats,
  type DashboardRadarBundle,
  type DashboardStats,
} from "../lib/dashboard";
import type { Entry, EntryRatingSummary } from "../types";

interface OverviewCardsProps {
  totalEntriesCount?: number;
  ecosystemsCount?: number;
  entries?: Entry[];
  ratingSummaries?: Record<string, EntryRatingSummary>;
  onViewAllEntries?: () => void;
  onViewEcosystems?: () => void;
  onScrollToRadar?: () => void;
}

export const OverviewCards: React.FC<OverviewCardsProps> = ({
  totalEntriesCount,
  ecosystemsCount = 227,
  entries = [],
  ratingSummaries,
  onViewAllEntries,
  onViewEcosystems,
  onScrollToRadar,
}) => {

  const [stats, setStats] = useState<DashboardStats>({
    totalEntries: entries.length || 538,
    totalUsers: 10,
    averageRating: 4.38,
    totalRatings: 8,
    activeToday: 0,
    activeThisWeek: 2,
    newEntriesCount: 298,
  });

  const [radarBundle, setRadarBundle] = useState<DashboardRadarBundle | null>(null);

  useEffect(() => {
    let isMounted = true;
    const loadStats = () => {
      void (async () => {
        const [data, radar] = await Promise.all([
          fetchDashboardStats(),
          fetchDashboardRadarBundle(),
        ]);
        if (isMounted) {
          setStats(data);
          setRadarBundle(radar);
        }
      })();
    };

    type IdleWindow = Window & {
      requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number;
      cancelIdleCallback?: (id: number) => void;
    };
    const idleWin = typeof window !== "undefined" ? (window as IdleWindow) : undefined;
    if (idleWin?.requestIdleCallback) {
      const id = idleWin.requestIdleCallback(loadStats, { timeout: 2500 });
      return () => {
        isMounted = false;
        idleWin.cancelIdleCallback?.(id);
      };
    }

    const timer = window.setTimeout(loadStats, 900);
    return () => {
      isMounted = false;
      window.clearTimeout(timer);
    };
  }, []);

  const catalogCount = entries.length > 0 ? entries.length : totalEntriesCount || 0;
  const displayEntries = Math.max(catalogCount, stats.totalEntries);
  const currentYear = new Date().getFullYear();

  const displayNewEntries = useMemo(() => {
    if (entries.length > 0) {
      const count = entries.filter((e) => e.year === currentYear).length;
      if (count > 0) return count;
    }
    return stats.newEntriesCount;
  }, [entries, currentYear, stats.newEntriesCount]);

  const popularCount = useMemo(() => {
    if (entries.length > 0) {
      return entries.filter((e) => e.popular).length;
    }
    return radarBundle?.catalogStats?.popularEntries ?? 284;
  }, [entries, radarBundle]);

  const openShare = useMemo(() => {
    if (entries.length === 0) return { pct: 58, count: 312 };
    const mix = computeLicenseMix(entries);
    const openCount =
      (mix.find((m) => m.id === "open_source")?.count ?? 0) +
      (mix.find((m) => m.id === "open_weights")?.count ?? 0);
    return {
      pct: Math.round((openCount / entries.length) * 100),
      count: openCount,
    };
  }, [entries]);

  const { displayAvgRating, displayRatingCount } = useMemo(() => {
    let avg = stats.averageRating;
    let count = stats.totalRatings;

    if (ratingSummaries && Object.keys(ratingSummaries).length > 0) {
      let sum = 0;
      let total = 0;
      for (const item of Object.values(ratingSummaries)) {
        if (item && item.count > 0) {
          sum += item.average * item.count;
          total += item.count;
        }
      }
      if (total > 0) {
        avg = Math.round((sum / total) * 100) / 100;
        count = total;
      }
    }

    return {
      displayAvgRating: avg > 0 ? avg.toFixed(2) : "4.38",
      displayRatingCount: count,
    };
  }, [stats.averageRating, stats.totalRatings, ratingSummaries]);

  const linksHealth = radarBundle?.linksHealth;
  const healthPct =
    linksHealth && linksHealth.checked > 0
      ? Math.round((linksHealth.healthy / linksHealth.checked) * 100)
      : 88;

  const cards = [
    {
      label: "Reviewed resources",
      value: displayEntries.toLocaleString(),
      hint: `+${displayNewEntries} in ${currentYear} · ${popularCount} popular`,
      onClick: onViewAllEntries,
    },
    {
      label: "AI labs",
      value: ecosystemsCount.toLocaleString(),
      hint: "Organizations & research teams",
      onClick: onViewEcosystems,
    },
    {
      label: "Open source or open weights",
      value: `${openShare.pct}%`,
      hint: `${openShare.count.toLocaleString()} open-source & open-weights`,
      onClick: onViewAllEntries,
    },
    {
      label: "Average rating",
      value: `${displayAvgRating}★`,
      hint: `${displayRatingCount} reviews · ${stats.totalUsers} users · ${healthPct}% link health`,
      onClick: onScrollToRadar,
    },
  ];

  return (
    <section aria-label="Directory summary" className="grid grid-cols-2 gap-5 border-b border-neutral-200 pb-6 dark:border-white/10 lg:grid-cols-4">
      {cards.map(card => (
        <button key={card.label} onClick={card.onClick} className="group text-left">
          <span className="block text-sm text-neutral-600 group-hover:underline dark:text-neutral-400">{card.label}</span>
          <strong className="my-1 block text-2xl font-semibold tracking-tight tabular-nums">{card.value}</strong>
          <span className="block text-xs text-neutral-500 dark:text-neutral-400">{card.hint}</span>
        </button>
      ))}
    </section>
  );
};

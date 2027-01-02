import { Logo } from "./shared/ui/Logo";
import { VoxLauncherLabel } from "./features/chat/VoxLogo";
import React, { useState, useMemo, useEffect, useCallback, useRef, lazy, Suspense } from "react";
import { Filter, X, Check, Sparkles, AlertTriangle, Building2, Box, ChevronLeft, ChevronRight, ArrowRight, ShieldAlert, RefreshCw } from "lucide-react";
import { ThemeContext, useTheme } from "./shared/lib/theme";
import { useTokens } from "./shared/lib/theme";
import { Navbar } from "./shared/layout/Navbar";
import { FrontierShowcase } from "./features/dashboard/FrontierShowcase";
import { Sidebar } from "./shared/layout/Sidebar";
import { SearchBar } from "./features/discovery/SearchBar";
import { EntryCard } from "./features/catalog/EntryCard";
import { EcosystemsSection } from "./features/ecosystems/EcosystemsSection";
import { groupEntriesByEcosystem, getNormalizedOrgName } from "./features/ecosystems/ecosystems";
import {
  sanitizeAndDeduplicateCatalog,
  sanitizeEntryRecord,
  canonicalEntryKey,
  isUnnecessaryOrSpamEntry,
} from "./features/catalog/catalogCleanup";
import { WelcomeOnboarding } from "./features/account/WelcomeOnboarding";
import { OverviewCards } from "./features/dashboard/OverviewCards";
import { DailyPulseSection } from "./features/dashboard/DailyPulseSection";
import { DashboardHero } from "./features/dashboard/DashboardHero";
import { FeatureRibbon } from "./features/discovery/FeatureRibbon";
import { DashboardAnalyticsBento } from "./features/dashboard/DashboardAnalyticsBento";
import { DashboardPersonalHub } from "./features/dashboard/DashboardPersonalHub";
import { DashboardCommandPalette } from "./features/dashboard/DashboardCommandPalette";
import { loadRecentViewedNames, recordRecentViewedName } from "./features/dashboard/dashboard";
import { PreferencesLoginPrompt } from "./features/account/PreferencesLoginPrompt";
import { AuthProvider } from "./features/account/AuthProvider";
import { useAuth } from "./features/account/AuthContext";
import { AuthModal } from "./features/account/AuthModal";
import { SiteSecurityBadge } from "./shared/layout/SiteSecurityBadge";
import { useDebouncedValue } from "./shared/lib/useDebouncedValue";
import { clearLocalBookmarks, loadBookmarks } from "./shared/lib/bookmarks";
import {
  bookmarkUserKey,
  fetchUserBookmarks,
  mergeLocalBookmarks,
  toggleUserBookmark,
} from "./features/catalog/entryBookmarks";
import {
  findEntryBySlug,
  profilePathSlug,
} from "./features/catalog/entryUrl";
import { useAppRouter, getRouteSeo } from "./shared/lib/router";
import { getRelatedEntries, getCompareCandidates } from "./features/catalog/relatedEntries";


function navigationMotion(): ScrollBehavior {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth";
}

const Learn = lazy(() => import("./features/learn/Learn"));
const DetailModal = lazy(() =>
  import("./features/catalog/DetailModal").then((m) => ({ default: m.DetailModal })),
);
const AddModal = lazy(() =>
  import("./features/catalog/AddModal").then((m) => ({ default: m.AddModal })),
);
const ChatWidget = lazy(() =>
  import("./features/chat/ChatWidget").then((m) => ({ default: m.ChatWidget })),
);
const PrivacyPolicy = lazy(() =>
  import("./features/legal/PrivacyPolicy").then((m) => ({ default: m.PrivacyPolicy })),
);
const TermsOfService = lazy(() =>
  import("./features/legal/TermsOfService").then((m) => ({ default: m.TermsOfService })),
);
const FeaturesSuite = lazy(() =>
  import("./features/discovery/FeaturesSuite").then((m) => ({ default: m.FeaturesSuite })),
);
const LeaderboardView = lazy(() =>
  import("./features/leaderboard/LeaderboardView").then((m) => ({ default: m.LeaderboardView })),
);
const UserProfileView = lazy(() =>
  import("./features/account/UserProfileView").then((m) => ({ default: m.UserProfileView })),
);
const AdminDashboard = lazy(() =>
  import("./features/admin/AdminDashboard").then((m) => ({ default: m.AdminDashboard })),
);
import type { Entry, EntryRatingSummary, Theme, TypeFilter, TaskFilter } from "./types";
import { fetchRatingSummaries } from "./features/catalog/feedbackService";
import { fetchEntries, isAdminUser } from "./shared/lib/supabase";
import { typeFilters as staticTypeFilters, taskFilters as staticTaskFilters, entries as staticEntries } from "./data";
import {
  loadGuestOnboarding,
  partitionByInterests,
  persistOnboardingProfile,
  preferencesUserKey,
  saveGuestOnboarding,
  sortByInterestMatch,
  type OnboardingInterest,
  type OnboardingProfile,
} from "./features/account/onboarding";
import { fetchUserPreferences, supabase } from "./shared/lib/supabase";
import { fetchSiteAnnouncement } from "./features/dashboard/announcements";

function checkBlockStatus(profile: OnboardingProfile | null) {
  if (!profile?.referralSource) return null;
  try {
    const parsed = JSON.parse(profile.referralSource);
    if (parsed.isBlocked) {
      if (parsed.blockedUntil) {
        const expiry = new Date(parsed.blockedUntil).getTime();
        if (Date.now() < expiry) {
          return { isBlocked: true, blockedUntil: parsed.blockedUntil };
        }
      } else {
        return { isBlocked: true }; // Permanent block
      }
    }
  } catch {
    // Ignore
  }
  return null;
}

// ─── Inner app (needs theme context) ─────────────────────────────────────────
const Inner: React.FC = () => {
  const t = useTokens();
  const { resolvedTheme, setTheme } = useTheme();
  const { user, isLoaded, openAuthModal } = useAuth();
  const [entries, setEntries] = useState<Entry[]>(() => staticEntries || []);
  const [commandPaletteOpen, setCommandPaletteOpen] = useState(false);
  const [recentViewedNames, setRecentViewedNames] = useState<string[]>(() =>
    loadRecentViewedNames(),
  );
  const [blockedStatus, setBlockedStatus] = useState<{ isBlocked: boolean; blockedUntil?: string } | null>(null);
  const [typeFilters, setTypeFilters] = useState<string[]>(() => staticTypeFilters || ["All"]);
  const [taskFilters, setTaskFilters] = useState<string[]>(() => staticTaskFilters || ["All Tasks"]);
  const [isLoading, setIsLoading] = useState(false);
  
  const [searchInput, setSearchInput] = useState(() => {
    if (typeof window === "undefined") return "";
    return new URLSearchParams(window.location.search).get("q") || "";
  });
  const debouncedSearch = useDebouncedValue(searchInput, 220);
  const [bookmarks, setBookmarks] = useState<string[]>([]);
  const { route, entrySlug, navigate } = useAppRouter();
  const [savedOnly, setSavedOnly] = useState(route.type === "entries" && route.tab === "saved");
  const [typeFilter, setTypeFilter] = useState<TypeFilter>("All");
  const [taskFilter, setTaskFilter] = useState<TaskFilter>("All Tasks");
  const [popularOnly, setPopularOnly] = useState(false);
  const [catalogDisplayMode, setCatalogDisplayMode] = useState<"assets" | "ecosystems">("assets");
  const [selectedEcosystemId, setSelectedEcosystemId] = useState<string | null>(null);
  const [openedEntry, setOpenedEntry] = useState<Entry | null>(null);
  const selected = useMemo(
    () => {
      if (!entrySlug) return null;
      // A profile can link to a submission outside the public catalog.
      return findEntryBySlug(entries, entrySlug) ?? (openedEntry?.name === entrySlug ? openedEntry : null);
    },
    [entries, entrySlug, openedEntry],
  );
  const [currentPage, setCurrentPage] = useState(1);

  const isChat = route.type === "chat";
  const isPrivacy = route.type === "privacy";
  const isTerms = route.type === "terms";
  const isAdminDashboard = route.type === "admin";
  const isFeatures = route.type === "features";
  const isLeaderboard = route.type === "leaderboard";
  const isWizard = route.type === "features" && route.subpage === "wizard";
  const isArena = route.type === "features" && route.subpage === "compare";
  const isPlayground = route.type === "features" && route.subpage === "playground";
  const isProfile = route.type === "profile";
  const profileUsername = route.type === "profile" ? route.username : null;
  const isEntries = route.type === "entries";
  const activeView: "landing" | "catalog" = isEntries ? "catalog" : "landing";
  const [adminDashboardKey, setAdminDashboardKey] = useState(0);
  const [openChatOnLoad, setOpenChatOnLoad] = useState(false);
  const [hasChatLoaded, setHasChatLoaded] = useState(false);

  if (isChat && !hasChatLoaded) setHasChatLoaded(true);

  useEffect(() => {
    if (hasChatLoaded) return;
    const timer = setTimeout(() => setHasChatLoaded(true), 4500);
    return () => clearTimeout(timer);
  }, [hasChatLoaded]);

  // Reset local filters only when navigation changes the catalog view.
  const [previousRoute, setPreviousRoute] = useState(route);
  if (route !== previousRoute) {
    setPreviousRoute(route);
    if (route.type === "entries") {
      const labs = route.tab === "ecosystems";
      setCatalogDisplayMode(labs ? "ecosystems" : "assets");
      setSelectedEcosystemId(labs ? route.ecosystem || null : null);
      setSavedOnly(route.tab === "saved");
      if (route.tab === "saved" && (previousRoute.type !== "entries" || previousRoute.tab !== "saved")) {
        setTypeFilter("All");
        setTaskFilter("All Tasks");
        setPopularOnly(false);
        setSearchInput("");
      }
    }
  }

  const handleSelectEntry = useCallback(
    (entry: Entry | null) => {
      setOpenedEntry(entry);
      if (entry) {
        setRecentViewedNames(recordRecentViewedName(entry.name));
        navigate(route, { entry: entry.name });
        window.scrollTo(0, 0);
      } else {
        navigate(route, { entry: null, replace: true });
      }
    },
    [route, navigate]
  );

  const handleViewEcosystem = useCallback(
    (orgName: string) => {
      const normalized = getNormalizedOrgName(orgName);
      setSelectedEcosystemId(normalized);
      setCatalogDisplayMode("ecosystems");
      setCurrentPage(1);
      handleSelectEntry(null);

      const ecoId = normalized.toLowerCase().replace(/[^a-z0-9]+/g, "-");
      navigate(`/labs/${encodeURIComponent(ecoId)}`);

      setTimeout(() => {
        if (catalogSectionRef.current) {
          catalogSectionRef.current.scrollIntoView({ behavior: navigationMotion(), block: "start" });
        } else {
          window.scrollTo({ top: 0, behavior: navigationMotion() });
        }
      }, 60);
    },
    [navigate, handleSelectEntry]
  );


  const catalogSectionRef = useRef<HTMLDivElement | null>(null);
  const scrollToCatalog = useCallback(() => {
    requestAnimationFrame(() => {
      catalogSectionRef.current?.scrollIntoView({ behavior: navigationMotion(), block: "start" });
    });
  }, []);
  const [isAdding, setIsAdding] = useState(false);
  const [showBackendToast, setShowBackendToast] = useState(false);
  const [itemsPerPage, setItemsPerPage] = useState(12);
  const [showMobileSidebar, setShowMobileSidebar] = useState(false);
  const [onboardingProfile, setOnboardingProfile] = useState<OnboardingProfile | null>(null);
  const [showOnboarding, setShowOnboarding] = useState(false);

  // FeaturesSuite Quiz Wizard and Compare models States
  const [compareToolA, setCompareToolA] = useState<string>("GPT-6.3 Astra");
  const [compareToolB, setCompareToolB] = useState<string>("Claude Fable 5.2");
  const [wizardStep, setWizardStep] = useState<number>(0);
  const [wizardGoal, setWizardGoal] = useState<string | null>(null);
  const [wizardCustomGoal, setWizardCustomGoal] = useState<string>("");
  const [wizardType, setWizardType] = useState<string | null>(null);
  const [wizardLicense, setWizardLicense] = useState<string | null>(null);
  const [wizardCustomLicense, setWizardCustomLicense] = useState<string>("");
  const [showLoginForPrefs, setShowLoginForPrefs] = useState(false);
  const [showLoginForBookmarks, setShowLoginForBookmarks] = useState(false);
  const [prefsToast, setPrefsToast] = useState(false);
  const [authToast, setAuthToast] = useState<{ show: boolean; message: string }>({ show: false, message: "" });
  const [previousUserId, setPreviousUserId] = useState<string | null>(null);
  const [ratingSummaries, setRatingSummaries] = useState<
    Record<string, EntryRatingSummary>
  >({});

  // Site-wide Announcement Banner State
  const [announcement, setAnnouncement] = useState<{
    enabled: boolean;
    message: string;
    type: "info" | "warning" | "success" | "special";
    linkText?: string;
    linkUrl?: string;
  } | null>(() => {
    try {
      const stored = localStorage.getItem("aiverse_site_announcement");
      if (stored) {
        const parsed = JSON.parse(stored);
        if (parsed?.message && (parsed.message.includes("228+") || parsed.message.includes("238+"))) {
          parsed.message = parsed.message
            .replace(/\b(228|238)\+\b/g, "242+")
            .replace(/compare \d+\+ open/g, "compare 242+ open");
          localStorage.setItem("aiverse_site_announcement", JSON.stringify(parsed));
        }
        return parsed;
      }
      return null;
    } catch {
      return null;
    }
  });

  useEffect(() => {
    // Fetch live global broadcast announcement on idle to keep initial paint fast
    let idleId: number | undefined;
    let timerId: ReturnType<typeof setTimeout> | undefined;

    const syncAnnouncement = () => {
      fetchSiteAnnouncement().then((ann) => {
        if (ann) setAnnouncement(ann);
      });
    };

    if (typeof window !== "undefined" && "requestIdleCallback" in window) {
      idleId = window.requestIdleCallback(syncAnnouncement, { timeout: 2500 });
    } else {
      timerId = setTimeout(syncAnnouncement, 1500);
    }

    const handleAnnouncementChange = () => {
      try {
        const stored = localStorage.getItem("aiverse_site_announcement");
        if (stored) {
          const parsed = JSON.parse(stored);
          if (parsed?.message && (parsed.message.includes("228+") || parsed.message.includes("238+"))) {
            parsed.message = parsed.message
              .replace(/\b(228|238)\+\b/g, "242+")
              .replace(/compare \d+\+ open/g, "compare 242+ open");
            localStorage.setItem("aiverse_site_announcement", JSON.stringify(parsed));
          }
          setAnnouncement(parsed);
          return;
        }
        setAnnouncement(null);
      } catch { /* Keep the current announcement if storage is unavailable. */ }
    };

    window.addEventListener("announcement_updated", handleAnnouncementChange);
    return () => {
      if (idleId !== undefined && typeof window !== "undefined" && "cancelIdleCallback" in window) {
        window.cancelIdleCallback(idleId);
      }
      if (timerId !== undefined) {
        clearTimeout(timerId);
      }
      window.removeEventListener("announcement_updated", handleAnnouncementChange);
    };
  }, []);

  const typeCounts = useMemo(() => {
    return {
      AI: entries.filter((e) => e.type === "AI").length,
      Model: entries.filter((e) => e.type === "Model").length,
      Dataset: entries.filter((e) => e.type === "Dataset").length,
      Framework: entries.filter((e) => e.type === "Framework").length,
      Platform: entries.filter((e) => e.type === "Platform").length,
      Popular: entries.filter((e) => e.popular).length,
    };
  }, [entries]);

  const ecosystemsCount = useMemo(() => {
    return groupEntriesByEcosystem(entries).length;
  }, [entries]);

  const wizardRecommendations = useMemo(() => {
    if (!wizardGoal || !wizardType || !wizardLicense) return [];

    const isPermissiveLicense = (lic: string) => {
      const l = lic.toLowerCase();
      return l.includes("mit") || l.includes("apache") || l.includes("bsd") || l.includes("public domain") || l.includes("cc0");
    };

    const goalKeywords: Record<string, string[]> = {
      web: ["web", "chat", "copilot", "agent", "vector", "search", "database", "ui", "frontend", "client", "assistant", "app"],
      train: ["train", "tune", "learn", "optimiz", "compil", "benchmark", "dataset", "loss", "weight", "fine-tune"],
      scale: ["serv", "deploy", "scale", "gpu", "inference", "api", "cloud", "platform", "ops", "hosting", "run"],
      creative: ["image", "video", "speech", "audio", "synthesis", "vision", "creative", "paint", "art", "music", "draw", "generate"]
    };

    let keywords = goalKeywords[wizardGoal] || [];
    if (wizardGoal === "other" && wizardCustomGoal) {
      keywords = wizardCustomGoal
        .toLowerCase()
        .replace(/[^\w\s]/g, "")
        .split(/\s+/)
        .filter(w => w.length > 2);
    }

    // Filter by type (if "other", scan all types)
    let pool = wizardType === "other" ? entries : entries.filter(e => e.type === wizardType);

    // Filter by license
    if (wizardLicense === "permissive") {
      pool = pool.filter(e => isPermissiveLicense(e.license));
    } else if (wizardLicense === "other" && wizardCustomLicense.trim()) {
      const customLic = wizardCustomLicense.toLowerCase().trim();
      pool = pool.filter(e => e.license.toLowerCase().includes(customLic));
    }

    // Score entries
    const scored = pool.map(entry => {
      let score = 0;
      const text = `${entry.name} ${entry.task} ${entry.summary} ${entry.architecture}`.toLowerCase();
      keywords.forEach(kw => {
        if (text.includes(kw)) score += 1;
      });
      if (entry.popular) score += 2;
      return { entry, score };
    });

    // Sort by score desc
    scored.sort((a, b) => b.score - a.score);

    const results = scored.slice(0, 10).map(s => s.entry);

    // Fallback if no/few results
    if (results.length < 10) {
      const existingNames = new Set(results.map(r => r.name));
      const fallbacks = entries
        .filter(e => (wizardType === "other" || e.type === wizardType) && !existingNames.has(e.name))
        .filter(e => {
          if (wizardLicense === "permissive") return isPermissiveLicense(e.license);
          if (wizardLicense === "other" && wizardCustomLicense.trim()) {
            return e.license.toLowerCase().includes(wizardCustomLicense.toLowerCase().trim());
          }
          return true;
        })
        .sort((a, b) => (b.popular ? 1 : 0) - (a.popular ? 1 : 0));
      
      for (const f of fallbacks) {
        if (results.length >= 10) break;
        results.push(f);
      }
    }

    return results;
  }, [entries, wizardGoal, wizardCustomGoal, wizardType, wizardLicense, wizardCustomLicense]);

  useEffect(() => {
    if (!isLoaded) return;

    let cancelled = false;

    (async () => {
      if (!user) {
        if (!cancelled) {
          setOnboardingProfile(loadGuestOnboarding());
          setShowOnboarding(false);
          setBlockedStatus(null);
        }
        return;
      }

      // Always fetch from DB to get the latest block status
      const fromDb = await fetchUserPreferences(
        preferencesUserKey({ supabaseUserId: user.id }),
      );

      const block = checkBlockStatus(fromDb);
      if (block && !cancelled) {
        setBlockedStatus(block);
        setOnboardingProfile(fromDb);
        setShowOnboarding(false);
        return;
      }

      if (!cancelled) {
        setBlockedStatus(null);
      }

      // 1. If DB has a profile record (including any admin modifications or user updates), prioritize it!
      if (fromDb && fromDb.role && fromDb.referralSource && !cancelled) {
        setOnboardingProfile(fromDb);
        setShowOnboarding(false);
        return;
      }

      // 2. Fall back to user_metadata only if DB has no record
      const fromMetadata = user.user_metadata?.onboardingComplete && user.user_metadata?.onboarding 
        ? (user.user_metadata.onboarding as OnboardingProfile) 
        : null;
        
      if (fromMetadata && fromMetadata.role && fromMetadata.referralSource) {
        if (!cancelled) {
          setOnboardingProfile(fromMetadata);
          setShowOnboarding(false);
        }
        return;
      }

      if (!cancelled) {
        setOnboardingProfile(null);
        setShowOnboarding(true);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [user, isLoaded]);

  const userId = user?.id ?? null;
  if (isLoaded && previousUserId !== userId) {
    setPreviousUserId(userId);
    setBookmarks([]);
    if (user) {
      setShowLoginForPrefs(false);
      setShowLoginForBookmarks(false);
      const name = user.user_metadata?.firstName || user.user_metadata?.full_name ||
        user.email?.split("@")[0] || "there";
      setAuthToast({ show: true, message: `Signed in as ${name}` });
    } else {
      setSavedOnly(false);
      setAuthToast({ show: true, message: "Signed out successfully." });
    }
  }

  useEffect(() => {
    if (!authToast.show) return;
    const timer = setTimeout(() => setAuthToast({ show: false, message: "" }), userId ? 3500 : 3000);
    return () => clearTimeout(timer);
  }, [authToast, userId]);

  const lastAccount = useRef(userId);
  useEffect(() => {
    if (!isLoaded) return;
    const signedOut = lastAccount.current && !userId;
    lastAccount.current = userId;
    if (signedOut && (route.type === "admin" || route.type === "profile" ||
        (route.type === "entries" && route.tab === "saved"))) {
      navigate("/dashboard", { replace: true });
    }
  }, [userId, isLoaded, route, navigate]);

  useEffect(() => {
    if (!isLoaded || !user) return;

    let cancelled = false;
    const userKey = bookmarkUserKey(user.id);

    (async () => {
      const local = loadBookmarks();
      try {
        const names = local.length
          ? await mergeLocalBookmarks(userKey, local)
          : await fetchUserBookmarks(userKey);
        if (local.length) clearLocalBookmarks();
        if (!cancelled) setBookmarks(names);
      } catch (err) {
        console.warn("Failed to sync bookmarks", err);
        if (!cancelled) setBookmarks(local);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [user, isLoaded]);

  const handleProfileComplete = async (
    profile: OnboardingProfile,
    meta?: {
      displayName?: string;
      username?: string;
      description?: string;
      github?: string;
      linkedin?: string;
      medium?: string;
      devto?: string;
      portfolio?: string;
    },
  ) => {
    await persistOnboardingProfile(profile, {
      user: user ?? undefined,
      isGuest: !user,
      displayName: meta?.displayName,
      profileMeta: meta,
    });
    setOnboardingProfile(profile);
    setShowOnboarding(false);
    setCurrentPage(1);
    setPrefsToast(true);
    setTimeout(() => setPrefsToast(false), 4000);
    // Transition user to catalog view
    navigate("/dashboard");
  };

  const handleQuickInterestsChange = useCallback(
    (interests: OnboardingInterest[]) => {
      const nextProfile: OnboardingProfile = {
        interests,
        role: onboardingProfile?.role ?? "developer",
        referralSource: onboardingProfile?.referralSource ?? "search",
        completedAt: onboardingProfile?.completedAt ?? new Date().toISOString(),
      };
      setOnboardingProfile(nextProfile);
      if (user) {
        void persistOnboardingProfile(nextProfile, { user, isGuest: false }).catch(() => {});
      } else {
        saveGuestOnboarding(nextProfile);
      }
    },
    [onboardingProfile, user],
  );

  const handleSearchChange = (val: string) => {
    setSearchInput(val);
  };

  const handleSearchSelect = (e: Entry) => {
    handleSelectEntry(e);
    setSearchInput("");
  };

  useEffect(() => {
    // Background catalog & rating synchronization: deferred to idle callback so
    // initial render paints instantly from pre-bundled staticEntries without network contention
    const syncRemoteCatalog = () => {
      fetchEntries()
        .then(data => {
          const remoteEntries = data || [];
          const mergedMap = new Map<string, Entry>();
          // 1. Curated & cleaned static entries first
          (staticEntries || []).forEach(e => {
            if (e && e.name) {
              const clean = sanitizeEntryRecord(e);
              mergedMap.set(canonicalEntryKey(clean.name), clean);
            }
          });
          // 2. Merge Supabase approved entries while rejecting spam/GGUF/variant duplicates
          remoteEntries.forEach(e => {
            if (!e || !e.name) return;
            const rawCanonicalKey = canonicalEntryKey(e.name);
            if (e.approved === false) {
              mergedMap.delete(rawCanonicalKey);
              return;
            }
            if (isUnnecessaryOrSpamEntry(e)) return;

            const cleanRemote = sanitizeEntryRecord(e);
            const key = canonicalEntryKey(cleanRemote.name);
            if (!key) return;

            const existing = mergedMap.get(key);
            if (existing) {
              const existingSummaryLen = existing.summary?.length || 0;
              const remoteSummaryLen = cleanRemote.summary?.length || 0;
              const bestSummary = existingSummaryLen >= remoteSummaryLen ? existing.summary : cleanRemote.summary;
              const bestDesc = (existing.description && existing.description.length >= (cleanRemote.description?.length || 0))
                ? existing.description
                : (cleanRemote.description || bestSummary);

              const bestArch = (existing.architecture && existing.architecture !== "N/A" && (!cleanRemote.architecture || cleanRemote.architecture === "N/A" || existing.architecture.length >= cleanRemote.architecture.length))
                ? existing.architecture
                : (cleanRemote.architecture || existing.architecture);

              const bestBench = (existing.benchmarks && existing.benchmarks !== "N/A" && (!cleanRemote.benchmarks || cleanRemote.benchmarks === "N/A" || existing.benchmarks.length >= cleanRemote.benchmarks.length))
                ? existing.benchmarks
                : (cleanRemote.benchmarks || existing.benchmarks);

              const bestCitations = (existing.citations && existing.citations.length > 0 && (!cleanRemote.citations || cleanRemote.citations.length === 0))
                ? existing.citations
                : (cleanRemote.citations || existing.citations);

              mergedMap.set(key, {
                ...cleanRemote,
                ...existing,
                popular: Boolean(existing.popular || cleanRemote.popular),
                year: Math.max(existing.year || 0, cleanRemote.year || 0) || existing.year,
                summary: bestSummary,
                description: bestDesc,
                architecture: bestArch,
                benchmarks: bestBench,
                citations: bestCitations,
              });
            } else {
              mergedMap.set(key, cleanRemote);
            }
          });
          const combined = sanitizeAndDeduplicateCatalog(Array.from(mergedMap.values()));
          setEntries(combined);
          setTypeFilters(staticTypeFilters || ["All"]);
          setTaskFilters(staticTaskFilters || ["All Tasks"]);
          setIsLoading(false);
        })
        .catch(err => {
          console.error("Failed to load catalog from Supabase, falling back to static entries", err);
          setEntries(staticEntries || []);
          setTypeFilters(staticTypeFilters || ["All"]);
          setTaskFilters(staticTaskFilters || ["All Tasks"]);
          setIsLoading(false);
        });

      fetchRatingSummaries().then(setRatingSummaries).catch(() => {});
    };

    if (typeof window !== "undefined" && "requestIdleCallback" in window) {
      const id = window.requestIdleCallback(syncRemoteCatalog, { timeout: 2000 });
      return () => window.cancelIdleCallback(id);
    } else {
      const timer = setTimeout(syncRemoteCatalog, 1200);
      return () => clearTimeout(timer);
    }
  }, []);

  const handleRatingSummaryChange = useCallback(
    (entryName: string, summary: EntryRatingSummary) => {
      setRatingSummaries((prev) => ({ ...prev, [entryName]: summary }));
    },
    [],
  );

  const handleAddClick = () => {
    setIsAdding(true);
  };

  const handleEditPreferences = () => {
    if (!user) {
      setShowLoginForPrefs(true);
    }
  };

  const entriesByName = useMemo(() => {
    const map = new Map<string, Entry>();
    for (const e of entries) map.set(e.name, e);
    return map;
  }, [entries]);

  const entryNames = useMemo(() => entries.map((e) => e.name), [entries]);

  const selectEntryByName = useCallback(
    (name: string) => {
      const entry = entriesByName.get(name);
      if (entry) handleSelectEntry(entry);
    },
    [entriesByName, handleSelectEntry],
  );

  const handleToggleBookmark = useCallback(
    async (name: string) => {
      if (!user) {
        setShowLoginForBookmarks(true);
        return;
      }
      const userKey = bookmarkUserKey(user.id);
      const prev = bookmarks;
      const optimistic = prev.includes(name)
        ? prev.filter((n) => n !== name)
        : [...prev, name];
      setBookmarks(optimistic);
      try {
        const next = await toggleUserBookmark(userKey, name, prev);
        setBookmarks(next);
      } catch (err) {
        console.warn("Failed to update bookmark", err);
        setBookmarks(prev);
      }
    },
    [user, bookmarks],
  );

  const handleSavedToggle = useCallback(() => {
    if (!user) {
      setShowLoginForBookmarks(true);
      return;
    }
    setSavedOnly((p) => !p);
  }, [user]);

  const relatedForSelected = useMemo(() => {
    if (!selected) return [];
    return getRelatedEntries(selected, entries, onboardingProfile?.interests ?? []);
  }, [selected, entries, onboardingProfile]);

  const compareCandidatesForSelected = useMemo(() => {
    if (!selected) return [];
    return getCompareCandidates(selected, entries, onboardingProfile?.interests ?? []);
  }, [selected, entries, onboardingProfile]);

  // Dynamic SEO handler using centralized router SEO generator
  useEffect(() => {
    const seo = getRouteSeo(route, selected?.name, selected?.summary);
    const fullUrl = `https://aiverze.dev${seo.path}`;
    document.title = seo.title;

    const setMeta = (selector: string, attrName: "name" | "property", attrValue: string, content: string) => {
      let el = document.querySelector(selector);
      if (!el) {
        el = document.createElement("meta");
        el.setAttribute(attrName, attrValue);
        document.head.appendChild(el);
      }
      el.setAttribute("content", content);
    };

    // Primary & Robots Meta Tags
    setMeta('meta[name="description"]', "name", "description", seo.desc);
    setMeta('meta[name="robots"]', "name", "robots", seo.robots);
    setMeta('meta[name="googlebot"]', "name", "googlebot", seo.robots);

    // Open Graph tags
    setMeta('meta[property="og:title"]', "property", "og:title", seo.title);
    setMeta('meta[property="og:description"]', "property", "og:description", seo.desc);
    setMeta('meta[property="og:url"]', "property", "og:url", fullUrl);

    // Twitter / X tags
    setMeta('meta[name="twitter:title"]', "name", "twitter:title", seo.title);
    setMeta('meta[name="twitter:description"]', "name", "twitter:description", seo.desc);
    setMeta('meta[name="twitter:url"]', "name", "twitter:url", fullUrl);

    // Canonical URL
    let canonical = document.querySelector('link[rel="canonical"]');
    if (!canonical) {
      canonical = document.createElement("link");
      canonical.setAttribute("rel", "canonical");
      document.head.appendChild(canonical);
    }
    canonical.setAttribute("href", fullUrl);

    // Dynamic Entry JSON-LD Structured Data
    const jsonLdId = "aiverse-entry-jsonld";
    const existingLd = document.getElementById(jsonLdId);
    if (selected) {
      const schemaType =
        selected.type === "Dataset"
          ? "Dataset"
          : selected.type === "Model"
            ? "TechArticle"
            : "SoftwareApplication";
      const payload: Record<string, unknown> = {
        "@context": "https://schema.org",
        "@type": schemaType,
        name: selected.name,
        description: selected.summary,
        url: fullUrl,
        ...(selected.url ? { sameAs: selected.url } : {}),
        ...(selected.org ? { author: { "@type": "Organization", name: selected.org } } : {}),
        ...(selected.license ? { license: selected.license } : {}),
        ...(selected.year ? { datePublished: String(selected.year) } : {}),
        isPartOf: {
          "@type": "DataCatalog",
          name: "AiVerze AI Asset Catalog",
          url: "https://aiverze.dev/entries",
        },
      };
      if (schemaType === "SoftwareApplication") {
        payload.applicationCategory = selected.task || "AI Application";
      }
      const scriptEl = existingLd || document.createElement("script");
      scriptEl.id = jsonLdId;
      scriptEl.setAttribute("type", "application/ld+json");
      scriptEl.textContent = JSON.stringify(payload);
      if (!existingLd) document.head.appendChild(scriptEl);
    } else if (existingLd) {
      existingLd.remove();
    }
  }, [route, selected]);

  const filterKey = JSON.stringify([typeFilter, taskFilter, popularOnly, debouncedSearch, savedOnly]);
  const [previousFilters, setPreviousFilters] = useState(filterKey);
  if (previousFilters !== filterKey) {
    setPreviousFilters(filterKey);
    setCurrentPage(1);
  }

  // Global Escape handler (⌘K is routed via Navbar -> Command Palette)
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setCommandPaletteOpen(false);
        handleSelectEntry(null);
        setIsAdding(false);
      }
    };
    document.addEventListener("keydown", handler);

    return () => {
      document.removeEventListener("keydown", handler);
    };
  }, [handleSelectEntry]);

  // Sync document body and meta tags for an orderly global theme switch
  useEffect(() => {
    if (resolvedTheme === "amoled") {
      document.documentElement.style.backgroundColor = "#0a0a0a";
      document.body.style.backgroundColor = "#0a0a0a";
      document.documentElement.classList.remove("light");
      document.documentElement.classList.add("dark");
      document.querySelector('meta[name="theme-color"]')?.setAttribute("content", "#0a0a0a");
    } else {
      document.documentElement.style.backgroundColor = "#ffffff";
      document.body.style.backgroundColor = "#ffffff";
      document.documentElement.classList.remove("dark");
      document.documentElement.classList.add("light");
      document.querySelector('meta[name="theme-color"]')?.setAttribute("content", "#ffffff");
    }
  }, [resolvedTheme]);

  const filtered = useMemo(() =>
    entries.filter((e) => {
      if (typeFilter !== "All" && e.type !== typeFilter) return false;
      if (taskFilter !== "All Tasks" && e.task !== taskFilter) return false;
      if (popularOnly && !e.popular) return false;
      if (savedOnly && !bookmarks.includes(e.name)) return false;
      if (debouncedSearch) {
        const q = debouncedSearch.toLowerCase();
        if (
          !e.name.toLowerCase().includes(q) &&
          !e.summary.toLowerCase().includes(q) &&
          !e.org.toLowerCase().includes(q) &&
          !e.task.toLowerCase().includes(q)
        ) return false;
      }
      return true;
    }),
  [entries, typeFilter, taskFilter, popularOnly, debouncedSearch, savedOnly, bookmarks]);

  const personalized = useMemo(() => {
    const interests = onboardingProfile?.interests ?? [];
    if (!interests.length) {
      return { forYou: [] as Entry[], explore: filtered, displayList: filtered };
    }
    const ranked = sortByInterestMatch(filtered, interests);
    const { forYou, explore } = partitionByInterests(ranked, interests);
    const displayList = [...forYou, ...explore];
    return { forYou, explore, displayList };
  }, [filtered, onboardingProfile]);

  const listForPagination = personalized.displayList;
  const totalPages = Math.max(1, Math.ceil(listForPagination.length / itemsPerPage));
  const paginatedEntries = listForPagination.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage,
  );
  const forYouNames = new Set(personalized.forYou.map((e) => e.name));
  const showPersonalizedSections =
    (onboardingProfile?.interests.length ?? 0) > 0 &&
    !debouncedSearch &&
    typeFilter === "All" &&
    taskFilter === "All Tasks" &&
    !popularOnly &&
    !savedOnly;
  const pageForYou = showPersonalizedSections
    ? paginatedEntries.filter((e) => forYouNames.has(e.name))
    : [];
  const pageExplore = showPersonalizedSections
    ? paginatedEntries.filter((e) => !forYouNames.has(e.name))
    : paginatedEntries;

  const handleAdd = () => {
    // We no longer append to the local UI state immediately.
    // The entry goes to Supabase as approved=false and will appear on refresh once an admin approves it.
    setIsAdding(false);
    setShowBackendToast(true);
    setTimeout(() => setShowBackendToast(false), 5000);
    setAdminDashboardKey(prev => prev + 1);
  };

  const getVisiblePages = (current: number, total: number) => {
    if (total <= 7) {
      return Array.from({ length: total }, (_, i) => i + 1);
    }
    if (current <= 4) {
      return [1, 2, 3, 4, 5, "...", total];
    }
    if (current >= total - 3) {
      return [1, "...", total - 4, total - 3, total - 2, total - 1, total];
    }
    return [1, "...", current - 1, current, current + 1, "...", total];
  };

  if (isLoading) {
    const isDark = resolvedTheme === "amoled";
    const skeletonBg = isDark ? "bg-white/[0.07]" : "bg-neutral-200/80";
    const skeletonBorder = isDark ? "border-white/[0.08]" : "border-neutral-200/80";
    const pageBg = isDark ? "bg-[#0a0a0a] text-white" : "bg-neutral-50 text-neutral-900";

    return (
      <div className={`min-h-screen flex flex-col font-sans transition-colors duration-300 ${pageBg}`}>
        {/* 1. Navbar Skeleton */}
        <div className={`sticky top-0 z-40 h-14 sm:h-15 border-b backdrop-blur-xl flex items-center justify-between px-4 sm:px-6 xl:px-12 ${skeletonBorder} ${isDark ? "bg-[#0a0a0a]/85" : "bg-white/85"}`}>
          {/* Brand Logo & Asset Pill */}
          <div className="flex items-center gap-3">
            <div className={`w-28 h-6 rounded-md animate-pulse ${skeletonBg}`} />
            <div className={`hidden sm:inline-block w-20 h-5 rounded-full animate-pulse ${skeletonBg}`} />
            {/* Nav Links in Center-Left */}
            <div className="hidden md:flex items-center gap-2 ml-3 pl-3 border-l border-neutral-200/80 dark:border-white/[0.08]">
              <div className={`w-20 h-7 rounded-full animate-pulse ${skeletonBg}`} />
              <div className={`w-24 h-7 rounded-full animate-pulse ${skeletonBg}`} />
              <div className={`w-24 h-7 rounded-full animate-pulse ${skeletonBg}`} />
              <div className={`w-20 h-7 rounded-full animate-pulse ${skeletonBg}`} />
            </div>
          </div>

          {/* Right actions */}
          <div className="flex items-center gap-2.5">
            <div className={`hidden md:block w-32 h-7 rounded-full animate-pulse ${skeletonBg}`} />
            <div className={`w-24 h-7 rounded-full animate-pulse ${skeletonBg}`} />
            <div className={`w-8 h-8 rounded-full animate-pulse ${skeletonBg}`} />
          </div>
        </div>

        {activeView === "landing" ? (
          /* 2. Landing View Skeleton (Hero + Frontier Showcase) */
          <div className="w-full flex flex-col">
            {/* Full-Bleed Hero Skeleton (100vh fold) */}
            <div className={`relative min-h-[calc(100vh-4rem)] w-full flex flex-col justify-between overflow-hidden border-b ${skeletonBorder} ${isDark ? "bg-black" : "bg-white"}`}>
              <div className="flex-1 flex flex-col items-center justify-center px-5 py-12 text-center max-w-4xl mx-auto w-full">
                {/* Grand Headline Skeleton */}
                <div className={`h-11 sm:h-14 lg:h-16 w-3/4 max-w-2xl rounded-2xl animate-pulse ${skeletonBg}`} />
                <div className={`h-11 sm:h-14 lg:h-16 w-2/3 max-w-xl rounded-2xl animate-pulse mt-3 sm:mt-4 ${skeletonBg}`} />
                
                {/* Subtitle Paragraph Skeleton */}
                <div className={`h-4 w-4/5 max-w-md rounded-md animate-pulse mt-6 ${skeletonBg}`} />
                <div className={`h-4 w-3/5 max-w-sm rounded-md animate-pulse mt-2 ${skeletonBg}`} />

                {/* CTA Button Skeleton */}
                <div className={`h-10 w-44 rounded-full animate-pulse mt-9 ${skeletonBg}`} />

                {/* Verified Telemetry Pill Skeleton */}
                <div className={`h-4 w-36 rounded-md animate-pulse mt-6 ${skeletonBg}`} />
              </div>

              {/* Bottom Ecosystem Marquee Skeleton */}
              <div className="pb-16 pt-4 px-6 overflow-hidden">
                <div className="flex items-center justify-center gap-8 sm:gap-12 opacity-60">
                  {[...Array(8)].map((_, i) => (
                    <div key={i} className={`h-6 w-20 sm:w-24 rounded-lg animate-pulse shrink-0 ${skeletonBg}`} />
                  ))}
                </div>
              </div>
            </div>

            {/* Below Fold: Frontier Showcase Skeleton */}
            <div className="w-full max-w-[1880px] 2xl:max-w-[2040px] mx-auto px-4 sm:px-6 lg:px-8 xl:px-12 py-12 sm:py-16 space-y-8">
              {/* Category Selector Pill Bar Skeleton */}
              <div className="flex justify-center">
                <div className={`flex items-center gap-1.5 p-1 rounded-2xl border max-w-full overflow-x-auto ${skeletonBorder} ${isDark ? "bg-white/[0.04]" : "bg-neutral-100/80"}`}>
                  {[...Array(7)].map((_, i) => (
                    <div key={i} className={`h-8 w-24 sm:w-28 rounded-xl animate-pulse shrink-0 ${skeletonBg}`} />
                  ))}
                </div>
              </div>

              {/* Section Header */}
              <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pt-4">
                <div className="space-y-2">
                  <div className={`h-5 w-36 rounded-full animate-pulse ${skeletonBg}`} />
                  <div className={`h-7 w-64 rounded-xl animate-pulse ${skeletonBg}`} />
                  <div className={`h-4 w-80 rounded-md animate-pulse ${skeletonBg}`} />
                </div>
                <div className={`h-8 w-32 rounded-full animate-pulse ${skeletonBg}`} />
              </div>

              {/* Modern 6-Card Grid (3x2) */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
                {[...Array(6)].map((_, i) => (
                  <div
                    key={i}
                    className={`p-5 rounded-2xl border flex flex-col justify-between space-y-4 ${skeletonBorder} ${isDark ? "bg-white/[0.02]" : "bg-white"}`}
                    style={{ minHeight: "220px" }}
                  >
                    <div className="space-y-3 w-full">
                      {/* Icon, Title, Type */}
                      <div className="flex items-center gap-3">
                        <div className={`w-11 h-11 rounded-xl shrink-0 animate-pulse ${skeletonBg}`} />
                        <div className="space-y-1.5 flex-1">
                          <div className={`w-2/3 h-4 rounded-md animate-pulse ${skeletonBg}`} />
                          <div className={`w-1/3 h-3 rounded-md animate-pulse ${skeletonBg}`} />
                        </div>
                        <div className={`w-16 h-5 rounded-full animate-pulse ${skeletonBg}`} />
                      </div>
                      {/* Description */}
                      <div className="space-y-2 pt-2">
                        <div className={`w-full h-3 rounded-md animate-pulse ${skeletonBg}`} />
                        <div className={`w-5/6 h-3 rounded-md animate-pulse ${skeletonBg}`} />
                        <div className={`w-4/5 h-3 rounded-md animate-pulse ${skeletonBg}`} />
                      </div>
                    </div>
                    {/* Stats & Footer */}
                    <div className="flex justify-between items-center pt-3 border-t border-neutral-100 dark:border-white/5">
                      <div className="flex gap-2">
                        <div className={`w-14 h-4 rounded-md animate-pulse ${skeletonBg}`} />
                        <div className={`w-16 h-4 rounded-md animate-pulse ${skeletonBg}`} />
                      </div>
                      <div className={`w-20 h-4 rounded-md animate-pulse ${skeletonBg}`} />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        ) : (
          /* 3. Catalog Directory Skeleton (/entries view) */
          <div className="w-full max-w-[1880px] 2xl:max-w-[2040px] mx-auto px-4 sm:px-6 lg:px-8 xl:px-12 py-8 sm:py-12 space-y-6">
            {/* Breadcrumbs & Header */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-5 border-b border-neutral-200/80 dark:border-white/[0.08]">
              <div className="space-y-2">
                <div className={`w-32 h-4 rounded-md animate-pulse ${skeletonBg}`} />
                <div className={`w-56 h-7 rounded-xl animate-pulse ${skeletonBg}`} />
              </div>
              <div className={`w-full sm:w-80 h-10 rounded-xl animate-pulse ${skeletonBg}`} />
            </div>
            {/* Filter Pills */}
            <div className="flex items-center gap-2 overflow-x-auto pb-2">
              {[...Array(6)].map((_, i) => (
                <div key={i} className={`w-24 h-8 rounded-xl shrink-0 animate-pulse ${skeletonBg}`} />
              ))}
            </div>
            {/* Grid of 6 Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
              {[...Array(6)].map((_, i) => (
                <div
                  key={i}
                  className={`p-5 rounded-2xl border flex flex-col justify-between space-y-4 ${skeletonBorder} ${isDark ? "bg-white/[0.02]" : "bg-white"}`}
                  style={{ minHeight: "220px" }}
                >
                  <div className="space-y-3 w-full">
                    <div className="flex items-center gap-3">
                      <div className={`w-11 h-11 rounded-xl shrink-0 animate-pulse ${skeletonBg}`} />
                      <div className="space-y-1.5 flex-1">
                        <div className={`w-2/3 h-4 rounded-md animate-pulse ${skeletonBg}`} />
                        <div className={`w-1/3 h-3 rounded-md animate-pulse ${skeletonBg}`} />
                      </div>
                    </div>
                    <div className="space-y-2 pt-2">
                      <div className={`w-full h-3 rounded-md animate-pulse ${skeletonBg}`} />
                      <div className={`w-5/6 h-3 rounded-md animate-pulse ${skeletonBg}`} />
                    </div>
                  </div>
                  <div className="flex justify-between items-center pt-3 border-t border-neutral-100 dark:border-white/5">
                    <div className={`w-16 h-4 rounded-md animate-pulse ${skeletonBg}`} />
                    <div className={`w-20 h-4 rounded-md animate-pulse ${skeletonBg}`} />
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    );
  }

  if (blockedStatus) {
    const isDark = resolvedTheme === "amoled";
    const formattedDate = blockedStatus.blockedUntil
      ? new Date(blockedStatus.blockedUntil).toLocaleString()
      : null;

    return (
      <div className={`min-h-screen flex items-center justify-center transition-colors duration-300 p-6 ${t.page}`}>
        <div className={`w-full max-w-md p-8 rounded-2xl border text-center space-y-6 shadow-2xl ${t.modal} ${t.border}`}>
          <div className="flex justify-center">
            <div className="p-4 rounded-full bg-red-500/10 text-red-500 animate-bounce">
              <AlertTriangle size={48} className="stroke-[2px]" />
            </div>
          </div>
          <div className="space-y-2">
            <h2 className={`text-xl font-black tracking-tight ${t.textPrimary}`}>
              Account Temporarily Suspended
            </h2>
            <p className={`text-xs leading-relaxed font-light ${t.textSecondary}`}>
              Your AiVerze builder profile has been temporarily blocked by an administrator for violating community guidelines or terms of service.
            </p>
          </div>

          <div className={`p-4 rounded-xl border text-xs font-mono space-y-1.5 ${isDark ? "bg-white/[0.02] border-white/5 text-slate-300" : "bg-black/[0.02] border-black/5 text-slate-700"}`}>
            <div className="flex justify-between">
              <span className="opacity-60">Status:</span>
              <span className="font-bold text-red-400">Blocked</span>
            </div>
            <div className="flex justify-between">
              <span className="opacity-60">Duration:</span>
              <span className="font-bold">
                {formattedDate ? `Until ${formattedDate}` : "Permanent / Indefinite"}
              </span>
            </div>
          </div>

          <p className={`text-[11px] leading-relaxed ${t.textMuted}`}>
            If you believe this was an error or would like to appeal, please contact the administrators at{" "}
            <a href="mailto:frozennheart47@gmail.com" className="text-white hover:underline font-semibold">frozennheart47@gmail.com</a>
            {" "}or submit an appeal on{" "}
            <a href="https://github.com/frozenofcl/AiVerse/issues" target="_blank" rel="noopener noreferrer" className="text-white hover:underline font-semibold">GitHub Issues</a>.
          </p>

          <button
            onClick={async () => {
              await supabase.auth.signOut();
              window.location.reload();
            }}
            className="w-full py-3 rounded-xl font-bold text-xs bg-red-600 hover:bg-red-500 text-white shadow-md cursor-pointer transition-all"
          >
            Sign Out of Account
          </button>
        </div>
      </div>
    );
  }

  return (
    <>
    <div className={`min-h-screen flex flex-col font-sans transition-colors duration-300 ${t.page}`}>


      <Navbar
        currentRoute={route}
        onAddEntry={handleAddClick}
        onEditPreferences={handleEditPreferences}
        onViewProfile={(uname) => {
          handleSelectEntry(null);
          navigate(`/user/${profilePathSlug(uname)}`);
          window.scrollTo(0, 0);
        }}
        onViewSaved={() => {
          handleSelectEntry(null);
          navigate("/entries?tab=saved");
          window.scrollTo(0, 0);
        }}
        onHomeClick={() => {
          handleSelectEntry(null);
          navigate("/dashboard");
          window.scrollTo(0, 0);
        }}
        onViewAdminDashboard={() => {
          handleSelectEntry(null);
          navigate("/admin");
          window.scrollTo(0, 0);
        }}
        entryCount={entries.length}
        ecosystemsCount={ecosystemsCount}
        bookmarksCount={bookmarks.length}
        onBrowseAll={() => {
          handleSelectEntry(null);
          navigate("/entries");
          setCurrentPage(1);
          window.scrollTo(0, 0);
        }}
        onViewEcosystems={() => {
          handleSelectEntry(null);
          navigate("/labs");
          setCurrentPage(1);
          window.scrollTo(0, 0);
        }}
        onLearn={() => {
          handleSelectEntry(null);
          navigate("/learn");
          window.scrollTo(0, 0);
        }}
        onViewLeaderboard={() => {
          handleSelectEntry(null);
          navigate("/leaderboard");
          window.scrollTo(0, 0);
        }}
        onViewChat={() => {
          handleSelectEntry(null);
          navigate("/chat");
          window.scrollTo(0, 0);
        }}
        onViewFeatures={(subpage) => {
          handleSelectEntry(null);
          if (subpage === "playground") {
            navigate("/features/playground");
          } else if (subpage === "compare") {
            navigate("/features/compare");
          } else if (subpage === "wizard") {
            navigate("/features/wizard");
          } else {
            navigate("/features");
          }
          window.scrollTo(0, 0);
        }}
        onSearchClick={() => {
          if (isAdminDashboard) return;
          setCommandPaletteOpen((prev) => !prev);
        }}
        onboardingProfile={onboardingProfile}
        onSaveProfile={handleProfileComplete}
      />

      {announcement?.enabled && announcement.message && (
        <div className={`w-full py-2.5 px-4 text-xs font-semibold flex items-center justify-between gap-4 border-b transition-colors z-40 ${
          announcement.type === "warning"
            ? "bg-amber-500/15 border-amber-500/30 text-amber-300"
            : announcement.type === "success"
            ? "bg-emerald-500/15 border-emerald-500/30 text-emerald-300"
            : announcement.type === "special"
            ? "bg-gradient-to-r from-neutral-600/20 via-fuchsia-600/20 to-amber-500/20 border-neutral-500/30 text-white"
            : "bg-neutral-500/15 border-neutral-500/30 text-neutral-300"
        }`}>
          <div className="flex items-center gap-2 max-w-5xl mx-auto w-full justify-center">
            <Sparkles size={14} className="shrink-0" />
            <span>
              {announcement.message
                .replace(/\b(228|238)\+\b/g, `${entries.length > 0 ? entries.length : staticEntries.length}+`)
                .replace(/compare \d+\+ open/g, `compare ${entries.length > 0 ? entries.length : staticEntries.length}+ open`)}
            </span>
            {announcement.linkUrl && (
              <a
                href={announcement.linkUrl}
                target={announcement.linkUrl.startsWith("http") ? "_blank" : undefined}
                rel={announcement.linkUrl.startsWith("http") ? "noopener noreferrer" : undefined}
                className="underline ml-2 hover:opacity-80 font-bold cursor-pointer"
              >
                {announcement.linkText || "Learn more"} →
              </a>
            )}
          </div>
          <button
            onClick={() => setAnnouncement((prev) => prev ? { ...prev, enabled: false } : null)}
            className="opacity-70 hover:opacity-100 p-1 cursor-pointer"
            title="Dismiss announcement"
          >
            <X size={13} />
          </button>
        </div>
      )}

      <main id="main-content" className="flex-1 flex flex-col">
        <Suspense
          fallback={
            <div className="flex-1 min-h-[60vh] flex items-center justify-center p-12">
              <RefreshCw className="animate-spin text-neutral-400" size={28} />
            </div>
          }
        >
      {route.type === "learn" ? <Learn /> : isPrivacy ? (
        <PrivacyPolicy onBackToHome={() => {
          navigate("/dashboard");
          window.scrollTo({ top: 0, behavior: navigationMotion() });
        }} />
      ) : isTerms ? (
        <TermsOfService onBackToHome={() => {
          navigate("/dashboard");
          window.scrollTo({ top: 0, behavior: navigationMotion() });
        }} />
      ) : selected ? (
        <Suspense
          fallback={
            <div className="flex-1 min-h-[60vh] flex items-center justify-center p-12">
              <RefreshCw className="animate-spin text-neutral-600 dark:text-neutral-400" size={28} />
            </div>
          }
        >
          <DetailModal
            entry={selected}
            onClose={() => handleSelectEntry(null)}
            onRatingSummaryChange={handleRatingSummaryChange}
            relatedEntries={relatedForSelected}
            onSelectRelated={(rel) => {
              handleSelectEntry(rel);
              window.scrollTo(0, 0);
            }}
            isBookmarked={bookmarks.includes(selected.name)}
            onToggleBookmark={() => handleToggleBookmark(selected.name)}
            compareCandidates={compareCandidatesForSelected}
            onViewProfile={(uname) => {
              navigate(`/user/${profilePathSlug(uname)}`);
            }}
            onOpenPlayground={() => {
              navigate("/features/playground");
              window.scrollTo({ top: 0, behavior: navigationMotion() });
            }}
            onViewEcosystem={handleViewEcosystem}
          />
        </Suspense>
      ) : isLeaderboard ? (
        <LeaderboardView
          onBackToHome={() => {
            navigate("/");
            window.scrollTo({ top: 0, behavior: navigationMotion() });
          }}
          onSelectEntryByName={(modelName) => {
            const entry = entries.find(e => 
              e.name.toLowerCase() === modelName.toLowerCase() || 
              e.name.toLowerCase().includes(modelName.toLowerCase()) || 
              modelName.toLowerCase().includes(e.name.toLowerCase())
            );
            if (entry) {
              handleSelectEntry(entry);
            }
          }} />
      ) : (isWizard || isArena || isFeatures || isPlayground) ? (
        <FeaturesSuite
          initialTab={isWizard ? "wizard" : isArena ? "arena" : isPlayground ? "playground" : "overview"}
          entries={entries}
          typeCounts={typeCounts}
          setSelected={handleSelectEntry}
          setTypeFilter={(filter) => setTypeFilter(filter as TypeFilter)}
          setSearchInput={setSearchInput}
          setBrowseAll={(browse) => {
            if (browse) navigate("/entries");
            else navigate("/dashboard");
          }}
          setActiveView={(view) => {
            if (view === "catalog") navigate("/entries");
            else navigate("/dashboard");
          }}
          setSavedOnly={setSavedOnly}
          setPopularOnly={setPopularOnly}
          onTabChange={(tab) => {
            if (tab === "arena") navigate("/features/compare");
            else if (tab === "wizard") navigate("/features/wizard");
            else if (tab === "playground") navigate("/features/playground");
            else navigate("/features");
          }}
          onCloseFeatures={() => {
            navigate("/dashboard");
          }}
          onBackToHome={() => {
            navigate("/dashboard");
            window.scrollTo({ top: 0, behavior: navigationMotion() });
          }}
          // Wizard Props
          wizardStep={wizardStep}
          setWizardStep={setWizardStep}
          wizardGoal={wizardGoal}
          setWizardGoal={setWizardGoal}
          wizardCustomGoal={wizardCustomGoal}
          setWizardCustomGoal={setWizardCustomGoal}
          wizardType={wizardType}
          setWizardType={setWizardType}
          wizardLicense={wizardLicense}
          setWizardLicense={setWizardLicense}
          wizardCustomLicense={wizardCustomLicense}
          setWizardCustomLicense={setWizardCustomLicense}
          wizardRecommendations={wizardRecommendations}
          // Arena Props
          compareToolA={compareToolA}
          setCompareToolA={setCompareToolA}
          compareToolB={compareToolB}
          setCompareToolB={setCompareToolB}
          // User / Feedback props
          bookmarks={bookmarks}
          onToggleBookmark={handleToggleBookmark}
          ratingSummaries={ratingSummaries}
        />
      ) : isAdminDashboard ? (
        isAdminUser(user) ? (
          <AdminDashboard
            key={adminDashboardKey}
            initialSection={route.type === "admin" ? route.section : undefined}
            onSectionChange={(sec) => navigate(`/admin?section=${sec}`, { replace: true })}
            onBackToHome={() => {
              navigate("/dashboard");
              window.scrollTo({ top: 0, behavior: navigationMotion() });
            }}
            onViewEntry={handleSelectEntry}
          />
        ) : (
          <div className="min-h-[70vh] flex items-center justify-center p-6 bg-white dark:bg-neutral-950">
            <div className="max-w-md w-full p-8 rounded-lg border border-neutral-200 dark:border-white/10 bg-white dark:bg-[#121212] text-center space-y-4">
              <div className="w-12 h-12 rounded-lg bg-rose-500/10 text-rose-600 dark:text-rose-400 flex items-center justify-center mx-auto border border-rose-500/25">
                <ShieldAlert size={22} />
              </div>
              <h2 className="text-lg font-semibold tracking-[-0.02em] text-neutral-950 dark:text-white">
                Administrator access required
              </h2>
              <p className="text-xs text-neutral-600 dark:text-neutral-400 leading-relaxed">
                {user
                  ? `The signed in account (${user.email}) does not have platform administrator credentials to access the Administrator Console.`
                  : "You must sign in with a verified platform administrator account to access this console."}
              </p>
              <div className="flex flex-col gap-2 pt-2">
                <button
                  onClick={() => {
                    navigate("/dashboard");
                  }}
                  className="w-full py-2.5 rounded-md text-xs font-semibold bg-neutral-950 text-white hover:bg-neutral-800 dark:bg-white dark:text-neutral-950 dark:hover:bg-neutral-200 transition-colors cursor-pointer"
                >
                  Return to AiVerze
                </button>
              </div>
            </div>
          </div>
        )
      ) : isProfile && profileUsername ? (
        <UserProfileView
          key={JSON.stringify([profileUsername, user?.id])}
          username={profileUsername}
          catalog={entries}
          bookmarks={bookmarks}
          onBackToHome={() => {
            if (window.history.length > 1) {
              window.history.back();
            } else {
              navigate("/dashboard");
            }
            window.scrollTo({ top: 0, behavior: navigationMotion() });
          }}
          onViewEntry={(entry) => {
            handleSelectEntry(entry);
          }}
          onExploreCatalog={() => {
            navigate("/entries");
            window.scrollTo({ top: 0, behavior: navigationMotion() });
          }}
        />
      ) : activeView === "landing" ? (
        <div className="home-directory w-full flex flex-col">
          {/* 1. Hero and featured catalog entries */}
          <DashboardHero
            ratingSummaries={ratingSummaries}
            onSignup={user ? undefined : () => openAuthModal("signup")}
            ecosystemsCount={ecosystemsCount}
            entries={entries}
            onScrollToCatalog={scrollToCatalog}
            onSelectEntry={handleSelectEntry}
            onSelectEcosystem={handleViewEcosystem}
            onOpenCommandPalette={() => setCommandPaletteOpen(true)}
            onNavigateDirectory={(query) => {
              setSearchInput(query ?? "");
              setCatalogDisplayMode("assets");
              setCurrentPage(1);
              navigate("/entries");
              window.scrollTo({ top: 0, behavior: navigationMotion() });
            }}
            onNavigateLeaderboard={() => {
              navigate("/leaderboard");
              window.scrollTo({ top: 0, behavior: navigationMotion() });
            }}
            onNavigateFeatures={(subpage) => {
              navigate(`/features/${subpage}`);
              window.scrollTo({ top: 0, behavior: navigationMotion() });
            }}
            onNavigateChat={() => {
              navigate("/chat");
              window.scrollTo({ top: 0, behavior: navigationMotion() });
            }}
          />

          {/* 2. Content Sections Below the Fold */}
          <div
            ref={catalogSectionRef}
            className="scroll-mt-20 w-full max-w-7xl mx-auto px-5 sm:px-8 py-7 flex flex-col gap-9"
          >
            {/* Live Platform Telemetry KPI Strip */}
            <OverviewCards
              totalEntriesCount={entries.length}
              ecosystemsCount={ecosystemsCount}
              entries={entries}
              ratingSummaries={ratingSummaries}
              onViewAllEntries={() => {
                setCatalogDisplayMode("assets");
                navigate("/entries");
                setCurrentPage(1);
                window.scrollTo({ top: 0, behavior: navigationMotion() });
              }}
              onViewEcosystems={() => {
                setCatalogDisplayMode("ecosystems");
                navigate("/labs");
                setCurrentPage(1);
                window.scrollTo({ top: 0, behavior: navigationMotion() });
              }}
              onScrollToRadar={() => {
                document.getElementById("radar-pulse")?.scrollIntoView({ behavior: navigationMotion(), block: "start" });
              }}
            />

            {/* Personalized Workspace Rail (Picked For You / Saved / Recently Viewed) */}
            <DashboardPersonalHub
              entries={entries}
              bookmarks={bookmarks}
              recentNames={recentViewedNames}
              onboardingProfile={onboardingProfile}
              ratingSummaries={ratingSummaries}
              isSignedIn={Boolean(user)}
              onSelectEntry={handleSelectEntry}
              onToggleBookmark={handleToggleBookmark}
              onViewSaved={() => {
                navigate("/entries?tab=saved");
                window.scrollTo({ top: 0, behavior: navigationMotion() });
              }}
              onOpenAuth={(mode) => openAuthModal(mode)}
              onOpenWizard={() => {
                navigate("/features/wizard");
                window.scrollTo({ top: 0, behavior: navigationMotion() });
              }}
              onQuickInterestsChange={handleQuickInterestsChange}
            />

            {/* Curated Frontier Highlights & Ecosystem Showcase */}
            <FrontierShowcase
              entries={entries}
              onSelectEntry={handleSelectEntry}
              bookmarks={bookmarks}
              onToggleBookmark={handleToggleBookmark}
              ratingSummaries={ratingSummaries}
              onViewEcosystem={handleViewEcosystem}
              onLaunchCompare={(toolA, toolB) => {
                setCompareToolA(toolA);
                setCompareToolB(toolB);
                navigate("/features/compare");
                window.scrollTo({ top: 0, behavior: navigationMotion() });
              }}
              onViewAll={(targetCat) => {
                if (targetCat === "Ecosystems") {
                  setCatalogDisplayMode("ecosystems");
                  navigate("/labs");
                } else {
                  setCatalogDisplayMode("assets");
                  if (targetCat && targetCat !== "All") {
                    setTypeFilter(targetCat as TypeFilter);
                  }
                  navigate("/entries");
                }
                setCurrentPage(1);
                window.scrollTo({ top: 0, behavior: navigationMotion() });
              }}
              searchQuery={searchInput}
              activeCategory={catalogDisplayMode === "ecosystems" ? "Ecosystems" : typeFilter}
              onSelectCategory={(cat) => {
                if (cat === "Ecosystems") {
                  setCatalogDisplayMode("ecosystems");
                } else {
                  setCatalogDisplayMode("assets");
                  setTypeFilter(cat as TypeFilter);
                }
              }}
            />

            {/* Interactive Catalog Architecture & Frontier Benchmark Pulse Bento */}
            <DashboardAnalyticsBento
              entries={entries}
              onSelectEntry={handleSelectEntry}
              onFilterByType={(targetType) => {
                setCatalogDisplayMode("assets");
                setTypeFilter(targetType);
                setTaskFilter("All Tasks");
                navigate("/entries");
                setCurrentPage(1);
                window.scrollTo({ top: 0, behavior: navigationMotion() });
              }}
              onFilterByTask={(targetTask) => {
                setCatalogDisplayMode("assets");
                setTypeFilter("All");
                setTaskFilter(targetTask);
                navigate("/entries");
                setCurrentPage(1);
                window.scrollTo({ top: 0, behavior: navigationMotion() });
              }}
              onOpenLeaderboard={() => {
                navigate("/leaderboard");
                window.scrollTo({ top: 0, behavior: navigationMotion() });
              }}
            />

            {/* Live Daily AI Pulse, Research Papers & Radar Health */}
            <DailyPulseSection entries={entries} onSelectEntry={handleSelectEntry} />

            {/* Integrated Studio Command Workflows */}
            <FeatureRibbon
              user={user}
              onOpenAuth={(mode) => openAuthModal(mode)}
              onOpenWizard={() => {
                navigate("/features/wizard");
                window.scrollTo({ top: 0, behavior: navigationMotion() });
              }}
              onOpenArena={() => {
                navigate("/features/compare");
                window.scrollTo({ top: 0, behavior: navigationMotion() });
              }}
              onOpenPlayground={() => {
                navigate("/features/playground");
                window.scrollTo({ top: 0, behavior: navigationMotion() });
              }}
              onOpenSuite={() => {
                navigate("/features");
                window.scrollTo({ top: 0, behavior: navigationMotion() });
              }}
            />
          </div>
        </div>
      ) : (
        /* Resource & Labs Directory */
        <div className="w-full bg-white text-neutral-950 dark:bg-neutral-950 dark:text-neutral-50 min-h-[calc(100vh-4rem)]">
        <div className="w-full max-w-[1680px] mx-auto px-5 sm:px-8 py-8 sm:py-10">
          <div className="flex flex-col gap-7 w-full animate-[fadeUp_0.2s_ease-out]">
              {/* Directory Header & Controls */}
              <header className="flex flex-col gap-5 pb-6 border-b border-neutral-200 dark:border-white/10">
                <div className="flex flex-col gap-2 text-left">
                  <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-xs text-neutral-500 dark:text-neutral-400">
                    <button
                      type="button"
                      onClick={() => {
                        navigate("/dashboard");
                        window.scrollTo({ top: 0, behavior: "smooth" });
                      }}
                      className="hover:text-neutral-950 dark:hover:text-white hover:underline underline-offset-2 cursor-pointer transition-colors"
                    >
                      Home
                    </button>
                    <span aria-hidden="true" className="text-neutral-300 dark:text-neutral-700">/</span>
                    <span className="font-medium text-neutral-900 dark:text-neutral-200">
                      {catalogDisplayMode === "ecosystems" ? "AI labs" : "Directory"}
                    </span>
                  </nav>

                  <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 w-full">
                    <div>
                      <div className="flex items-baseline gap-3 flex-wrap">
                        <h1 className="text-3xl sm:text-4xl font-semibold tracking-[-0.04em] text-neutral-950 dark:text-white">
                          {catalogDisplayMode === "ecosystems" ? "AI labs" : "AI resources"}
                        </h1>
                        <span className="text-sm font-mono text-neutral-500 dark:text-neutral-400 tabular-nums">
                          {catalogDisplayMode === "ecosystems"
                            ? `${ecosystemsCount} labs`
                            : `${filtered.length} of ${entries.length}`}
                        </span>
                      </div>
                      <p className="mt-1.5 text-sm text-neutral-600 dark:text-neutral-400 max-w-2xl">
                        {catalogDisplayMode === "ecosystems"
                          ? "Explore models, frameworks, and tools grouped by the organizations building them."
                          : "Browse indexed models, assistants, frameworks, datasets, and platforms."}
                      </p>
                    </div>

                    <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 w-full lg:w-auto">
                      {/* View Switcher */}
                      <div className="flex items-center p-0.5 rounded-md bg-neutral-100 dark:bg-[#191919] border border-neutral-200 dark:border-white/10 w-full sm:w-auto shrink-0">
                        <button
                          type="button"
                          onClick={() => {
                            setCatalogDisplayMode("assets");
                            setSelectedEcosystemId(null);
                            setCurrentPage(1);
                            navigate("/entries");
                          }}
                          className={`flex-1 sm:flex-initial flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-[5px] text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                            catalogDisplayMode === "assets"
                              ? "bg-neutral-950 text-white dark:bg-white dark:text-neutral-950 font-semibold"
                              : "text-neutral-600 dark:text-neutral-400 hover:text-neutral-950 dark:hover:text-white"
                          }`}
                        >
                          <Box size={13} />
                          <span>Resources</span>
                          <span className={`text-[10px] tabular-nums font-mono ${
                            catalogDisplayMode === "assets" ? "text-neutral-300 dark:text-neutral-600" : "text-neutral-400 dark:text-neutral-500"
                          }`}>
                            {entries.length}
                          </span>
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setCatalogDisplayMode("ecosystems");
                            setSelectedEcosystemId(null);
                            setCurrentPage(1);
                            navigate("/labs");
                          }}
                          className={`flex-1 sm:flex-initial flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-[5px] text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                            catalogDisplayMode === "ecosystems"
                              ? "bg-neutral-950 text-white dark:bg-white dark:text-neutral-950 font-semibold"
                              : "text-neutral-600 dark:text-neutral-400 hover:text-neutral-950 dark:hover:text-white"
                          }`}
                        >
                          <Building2 size={13} />
                          <span>AI labs</span>
                          <span className={`text-[10px] tabular-nums font-mono ${
                            catalogDisplayMode === "ecosystems" ? "text-neutral-300 dark:text-neutral-600" : "text-neutral-400 dark:text-neutral-500"
                          }`}>
                            {ecosystemsCount}
                          </span>
                        </button>
                      </div>

                      <div className="w-full sm:w-80 lg:w-96 shrink-0">
                        <SearchBar
                          query={searchInput}
                          onChange={handleSearchChange}
                          entries={entries}
                          onSelect={handleSearchSelect}
                          showDropdown={false}
                          placeholder={
                            catalogDisplayMode === "ecosystems"
                              ? "Search AI labs (e.g. OpenAI, DeepSeek)…"
                              : "Search models, frameworks, orgs…"
                          }
                        />
                      </div>
                    </div>
                  </div>
                </div>
              </header>

              {catalogDisplayMode === "ecosystems" ? (
                <div className="w-full pb-16">
                  <EcosystemsSection
                    entries={entries}
                    onSelectEntry={handleSelectEntry}
                    bookmarks={bookmarks}
                    onToggleBookmark={handleToggleBookmark}
                    ratingSummaries={ratingSummaries}
                    selectedEcosystemId={selectedEcosystemId}
                    onSelectEcosystem={(eco) => {
                      setSelectedEcosystemId(eco.id);
                      navigate(`/labs/${encodeURIComponent(eco.id)}`);
                      window.scrollTo({ top: 0, behavior: navigationMotion() });
                    }}
                    onClearSelectedEcosystem={() => {
                      setSelectedEcosystemId(null);
                      navigate("/labs", { replace: true });
                    }}
                    searchQuery={searchInput}
                    onSearchQueryChange={handleSearchChange}
                  />
                </div>
              ) : (
                /* Main Content: Left Filter Sidebar + Right Asset Grid */
                <div className="flex flex-col lg:flex-row gap-8 w-full items-start">
                {/* Left Pane: Google Cloud Style Resource Filter */}
                <div className="hidden lg:block w-64 shrink-0 sticky top-20">
                  <Sidebar
                    entries={entries}
                    currentFilter={typeFilter}
                    currentTask={taskFilter}
                    typeFilters={typeFilters}
                    taskFilters={taskFilters}
                    popularOnly={popularOnly}
                    filteredCount={filtered.length}
                    onTypeFilter={setTypeFilter}
                    onTaskFilter={setTaskFilter}
                    onPopularToggle={() => setPopularOnly((p) => !p)}
                    savedOnly={savedOnly}
                    savedCount={bookmarks.length}
                    onSavedToggle={handleSavedToggle}
                    catalogDisplayMode={catalogDisplayMode}
                    onSelectDisplayMode={(m) => {
                      setCatalogDisplayMode(m);
                      setSelectedEcosystemId(null);
                      setCurrentPage(1);
                      navigate(m === "ecosystems" ? "/labs" : "/entries");
                    }}
                    ecosystemsCount={ecosystemsCount}
                    onResetFilters={() => {
                      setTypeFilter("All");
                      setTaskFilter("All Tasks");
                      setPopularOnly(false);
                      setSavedOnly(false);
                      setSearchInput("");
                      setCurrentPage(1);
                    }}
                  />
                </div>

                {/* Right Pane: Results Grid & Controls */}
                <div className="flex-1 min-w-0 pb-16">
                  {/* Mobile filter toggle button */}
                  <div className="flex mb-4 lg:hidden">
                    <button
                      type="button"
                      onClick={() => setShowMobileSidebar(true)}
                      className="flex items-center gap-2 px-3.5 py-2 rounded-md text-xs font-medium border border-neutral-300 dark:border-white/15 bg-white dark:bg-[#121212] text-neutral-900 dark:text-white cursor-pointer"
                    >
                      <Filter size={13} />
                      <span>Filters</span>
                      {(typeFilter !== "All" || taskFilter !== "All Tasks" || popularOnly || savedOnly) && (
                        <span className="w-1.5 h-1.5 rounded-full bg-neutral-950 dark:bg-white ml-0.5" />
                      )}
                    </button>
                  </div>

                  {/* AI Labs callout */}
                  <div className="mb-6 p-4 rounded-lg border border-neutral-200 dark:border-white/10 bg-neutral-50/70 dark:bg-[#121212] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-9 h-9 rounded-md bg-white dark:bg-[#191919] text-neutral-800 dark:text-neutral-200 flex items-center justify-center shrink-0 border border-neutral-200 dark:border-white/10">
                        <Building2 size={17} />
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <h3 className="text-sm font-semibold text-neutral-950 dark:text-white">
                            Explore by AI lab
                          </h3>
                          <span className="text-[11px] font-mono text-neutral-500 dark:text-neutral-400 tabular-nums">
                            {ecosystemsCount} organizations
                          </span>
                        </div>
                        <p className="text-xs text-neutral-600 dark:text-neutral-400 mt-0.5">
                          Models and tools grouped by OpenAI, Google DeepMind, Anthropic, Meta, DeepSeek, Mistral, and {Math.max(1, ecosystemsCount - 6)}+ more.
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setCatalogDisplayMode("ecosystems");
                        setSelectedEcosystemId(null);
                        setCurrentPage(1);
                        navigate("/labs");
                        window.scrollTo({ top: 0, behavior: navigationMotion() });
                      }}
                      className="shrink-0 inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md text-xs font-semibold bg-neutral-950 hover:bg-neutral-800 text-white dark:bg-white dark:hover:bg-neutral-200 dark:text-neutral-950 transition-colors cursor-pointer w-fit"
                    >
                      <span>View AI labs</span>
                      <ArrowRight size={12} />
                    </button>
                  </div>

                  {filtered.length === 0 ? (
                    <div className="p-12 text-center rounded-lg border border-dashed border-neutral-300 dark:border-white/15 bg-neutral-50/50 dark:bg-[#121212] flex flex-col items-center justify-center my-4">
                      <p className="text-base font-semibold text-neutral-950 dark:text-white mb-1.5">
                        No results found
                      </p>
                      <p className="text-xs text-neutral-500 dark:text-neutral-400 mb-5 max-w-sm">
                        Try a different search or clear your active filters.
                      </p>
                      <button
                        type="button"
                        onClick={() => {
                          setTypeFilter("All");
                          setTaskFilter("All Tasks");
                          setPopularOnly(false);
                          setSavedOnly(false);
                          setSearchInput("");
                          setCurrentPage(1);
                        }}
                        className="px-4 py-2 rounded-md text-xs font-semibold bg-neutral-950 hover:bg-neutral-800 text-white dark:bg-white dark:hover:bg-neutral-200 dark:text-neutral-950 cursor-pointer transition-colors"
                      >
                        Reset filters
                      </button>
                    </div>
                  ) : (
                    <div className="flex flex-col gap-8">
                      {/* Picked For You Section (if applicable) */}
                      {pageForYou.length > 0 && (
                        <section>
                          <div className="flex items-center justify-between gap-3 mb-4 pb-2.5 border-b border-neutral-200 dark:border-white/10">
                            <h2 className="text-sm font-semibold tracking-tight text-neutral-950 dark:text-white">
                              Picked for you
                            </h2>
                            <span className="text-[11px] font-mono text-neutral-500 dark:text-neutral-400 tabular-nums">
                              {personalized.forYou.length} matched
                            </span>
                          </div>
                          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4 gap-4">
                            {pageForYou.map((entry, i) => (
                              <EntryCard
                                key={entry.name}
                                entry={entry}
                                entryName={entry.name}
                                onSelect={selectEntryByName}
                                index={i}
                                ratingSummary={ratingSummaries[entry.name]}
                                isBookmarked={bookmarks.includes(entry.name)}
                                onToggleBookmark={handleToggleBookmark}
                                onViewEcosystem={handleViewEcosystem}
                              />
                            ))}
                          </div>
                        </section>
                      )}

                      {/* Main Explore Section */}
                      <section>
                        {pageForYou.length > 0 && (
                          <div className="flex items-center justify-between gap-3 mb-4 pb-2.5 border-b border-neutral-200 dark:border-white/10">
                            <h2 className="text-sm font-semibold tracking-tight text-neutral-950 dark:text-white">
                              All resources
                            </h2>
                          </div>
                        )}
                        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4 gap-4">
                          {pageExplore.map((entry, i) => (
                            <EntryCard
                              key={entry.name}
                              entry={entry}
                              entryName={entry.name}
                              onSelect={selectEntryByName}
                              index={i + pageForYou.length}
                              ratingSummary={ratingSummaries[entry.name]}
                              isBookmarked={bookmarks.includes(entry.name)}
                              onToggleBookmark={handleToggleBookmark}
                              onViewEcosystem={handleViewEcosystem}
                            />
                          ))}
                        </div>
                      </section>

                      {/* Pagination Footer */}
                      <div className="flex flex-col sm:flex-row items-center justify-between gap-4 pt-6 border-t border-neutral-200 dark:border-white/10 mt-2">
                        <div className="flex flex-wrap items-center gap-3 text-xs text-neutral-500 dark:text-neutral-400">
                          <span className="tabular-nums">
                            Showing <strong className="font-semibold text-neutral-950 dark:text-white">{(currentPage - 1) * itemsPerPage + 1}–{Math.min(currentPage * itemsPerPage, filtered.length)}</strong> of <strong className="font-semibold text-neutral-950 dark:text-white">{filtered.length}</strong> <span className="opacity-75">(Page {currentPage} of {totalPages})</span>
                          </span>
                          <span aria-hidden="true" className="opacity-40">·</span>
                          <div className="flex items-center gap-1">
                            <span className="text-[11px] mr-0.5">Per page:</span>
                            {[12, 24, 48].map((size) => (
                              <button
                                key={size}
                                type="button"
                                onClick={() => {
                                  setItemsPerPage(size);
                                  setCurrentPage(1);
                                }}
                                className={`px-2 py-0.5 rounded-md text-[11px] font-mono transition-colors cursor-pointer ${
                                  itemsPerPage === size
                                    ? "bg-neutral-950 text-white dark:bg-white dark:text-neutral-950 font-semibold"
                                    : "text-neutral-500 hover:text-neutral-950 dark:hover:text-white hover:bg-neutral-100 dark:hover:bg-white/[0.06]"
                                }`}
                              >
                                {size}
                              </button>
                            ))}
                          </div>
                        </div>

                        {totalPages > 1 && (
                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => {
                                setCurrentPage((p) => Math.max(1, p - 1));
                                window.scrollTo({ top: 0, behavior: navigationMotion() });
                              }}
                              disabled={currentPage === 1}
                              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-md text-xs font-medium border border-neutral-300 dark:border-white/15 bg-white dark:bg-[#121212] text-neutral-800 dark:text-neutral-200 hover:bg-neutral-50 dark:hover:bg-white/[0.06] disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer transition-colors"
                            >
                              <ChevronLeft size={13} />
                              <span>Previous</span>
                            </button>

                            <div className="sm:hidden text-xs font-mono font-medium px-2 text-neutral-600 dark:text-neutral-300 tabular-nums">
                              {currentPage} / {totalPages}
                            </div>

                            <div className="hidden sm:flex items-center gap-1">
                              {getVisiblePages(currentPage, totalPages).map((page, idx) => {
                                if (page === "...") {
                                  return (
                                    <span key={`dots-${idx}`} className="px-1.5 text-xs text-neutral-400 select-none">
                                      …
                                    </span>
                                  );
                                }
                                const pageNum = page as number;
                                const isCurrent = pageNum === currentPage;
                                return (
                                  <button
                                    key={pageNum}
                                    type="button"
                                    onClick={() => {
                                      setCurrentPage(pageNum);
                                      window.scrollTo({ top: 0, behavior: navigationMotion() });
                                    }}
                                    className={`min-w-8 h-8 flex items-center justify-center rounded-md text-xs font-mono transition-colors cursor-pointer ${
                                      isCurrent
                                        ? "bg-neutral-950 text-white dark:bg-white dark:text-neutral-950 font-semibold"
                                        : "border border-neutral-200 dark:border-white/10 bg-white dark:bg-[#121212] text-neutral-700 dark:text-neutral-300 hover:bg-neutral-50 dark:hover:bg-white/[0.06]"
                                    }`}
                                  >
                                    {pageNum}
                                  </button>
                                );
                              })}
                            </div>

                            <button
                              type="button"
                              onClick={() => {
                                setCurrentPage((p) => Math.min(totalPages, p + 1));
                                window.scrollTo({ top: 0, behavior: navigationMotion() });
                              }}
                              disabled={currentPage === totalPages}
                              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-md text-xs font-medium border border-neutral-300 dark:border-white/15 bg-white dark:bg-[#121212] text-neutral-800 dark:text-neutral-200 hover:bg-neutral-50 dark:hover:bg-white/[0.06] disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer transition-colors"
                            >
                              <span>Next</span>
                              <ChevronRight size={13} />
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
        </div>
      )}
        </Suspense>
      </main>

      <footer className="border-t border-neutral-200 bg-white text-neutral-950 dark:border-white/10 dark:bg-neutral-950 dark:text-neutral-50">
        <div className="mx-auto max-w-[1680px] px-5 pt-12 pb-24 sm:px-8 lg:px-[4%] lg:pt-16 lg:pb-10">
          <div className="grid grid-cols-2 gap-x-6 gap-y-10 md:grid-cols-4 lg:grid-cols-[2fr_repeat(4,1fr)]">
            <div className="col-span-full lg:col-span-1">
              <a href="/dashboard" className="inline-flex items-center gap-2 text-2xl font-bold tracking-tight">
                <Logo className="h-5 w-auto" /> AiVerze
              </a>
              <p className="mt-5 max-w-60 text-sm leading-6 text-neutral-600 dark:text-neutral-400">
                Explore {entries.length.toLocaleString()} AI resources and find tools for your next project.
              </p>
            </div>
            {footerGroups.map(([heading, links]) => (
              <nav key={heading} aria-label={heading}>
                <h2 className="mb-4 text-sm font-medium text-neutral-500 dark:text-neutral-400">{heading}</h2>
                <ul className="space-y-3 text-sm">
                  {links.map(([label, href]) => (
                    <li key={label}>
                      {href ? (
                        <a className="hover:underline underline-offset-4" href={href}
                          onClick={event => {
                            if (!href.startsWith("/") || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
                            event.preventDefault();
                            handleSelectEntry(null);
                            navigate(href);
                            window.scrollTo(0, 0);
                          }}>{label}</a>
                      ) : <button onClick={handleAddClick} className="hover:underline underline-offset-4">{label}</button>}
                    </li>
                  ))}
                </ul>
              </nav>
            ))}
          </div>
          <div className="mt-12 flex flex-wrap items-center gap-x-8 gap-y-4 text-sm text-neutral-600 dark:text-neutral-400 lg:pr-32">
            <span>© {new Date().getFullYear()} AiVerze</span>
            <SiteSecurityBadge variant="inline" />
            <button className="rounded-full border border-neutral-200 px-4 py-2 hover:bg-neutral-100 sm:ml-auto dark:border-white/15 dark:hover:bg-white/5"
              onClick={() => setTheme(resolvedTheme === "amoled" ? "light" : "amoled")}>
              {resolvedTheme === "amoled" ? "Switch to light mode" : "Switch to dark mode"}
            </button>
          </div>
        </div>
      </footer>

      {isAdding && (
        <Suspense fallback={null}>
          <AddModal
            typeFilters={staticTypeFilters}
            taskFilters={staticTaskFilters}
            onClose={() => setIsAdding(false)}
            onSubmit={handleAdd}
          />
        </Suspense>
      )}

      {/* Global Toast Notification */}
      {showBackendToast && (
        <div className="fixed bottom-4 left-4 sm:bottom-6 sm:left-6 z-50 animate-[fadeUp_0.2s_ease-out]">
          <div className={`p-4 rounded-xl border flex flex-col gap-1 text-[13px] font-medium shadow-2xl backdrop-blur-xl ${t.successToast}`}>
            <div className="flex items-center gap-3">
              <Check size={18} className="shrink-0 text-emerald-400" />
              <span>Entry submitted successfully!</span>
            </div>
            <span className={`pl-7 text-[11px] opacity-80`}>
              It will appear here once approved by an admin.
            </span>
          </div>
        </div>
      )}

      {isLoaded && user && showOnboarding && (
        <WelcomeOnboarding key={user?.id} onComplete={handleProfileComplete} />
      )}

      {showLoginForPrefs && (
        <PreferencesLoginPrompt onClose={() => setShowLoginForPrefs(false)} />
      )}

      {showLoginForBookmarks && (
        <PreferencesLoginPrompt
          onClose={() => setShowLoginForBookmarks(false)}
          label="Saved entries"
          title="Sign in to save entries"
          description="Bookmarks sync to your account so you can access them on any device. Use Saved only in the sidebar to filter your list."
        />
      )}

      {prefsToast && (
        <div className="fixed bottom-4 left-4 sm:bottom-6 sm:left-6 z-50 animate-[fadeUp_0.2s_ease-out]">
          <div className={`p-4 rounded-xl border flex items-center gap-3 text-[13px] font-medium shadow-2xl backdrop-blur-xl ${t.successToast}`}>
            <Check size={18} className="shrink-0 text-emerald-400" />
            <span>Preferences saved — your feed is updated.</span>
          </div>
        </div>
      )}

      {authToast.show && (
        <div className="fixed bottom-4 left-4 sm:bottom-6 sm:left-6 z-50 animate-[fadeUp_0.2s_ease-out]">
          <div className={`p-4 rounded-xl border flex items-center gap-3 text-[13px] font-medium shadow-2xl backdrop-blur-xl ${t.successToast}`}>
            <Check size={18} className="shrink-0 text-emerald-400" />
            <span>{authToast.message}</span>
          </div>
        </div>
      )}

      {!hasChatLoaded && !isChat ? (
        <button
          type="button"
          onClick={() => {
            setOpenChatOnLoad(true);
            setHasChatLoaded(true);
          }}
          className="vox-launcher"
          aria-label="Open Vox AI Assistant"
        >
          <VoxLauncherLabel />
        </button>
      ) : (
        <Suspense fallback={null}>
          <ChatWidget
            initialOpen={openChatOnLoad}
            entryNames={entryNames}
            onEntrySelect={selectEntryByName}
            entries={entries}
            isChatRoute={isChat}
            onNavigateToChat={() => {
              navigate("/chat");
            }}
            onExitChatRoute={() => {
              navigate("/dashboard");
            }}
          />
        </Suspense>
      )}

      {/* Mobile Sidebar Overlay */}
      {showMobileSidebar && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div 
            className="fixed inset-0 bg-black/60 backdrop-blur-sm transition-opacity" 
            onClick={() => setShowMobileSidebar(false)}
          />
          <div className={`relative flex w-[85%] max-w-sm flex-col overflow-y-auto px-5 sm:px-6 py-6 shadow-2xl no-scrollbar ${t.modal} border-r ${t.border} animate-[slideRight_0.3s_ease-out] pb-safe`}>
            <div className="flex items-center justify-between mb-6 shrink-0">
              <h2 className={`text-lg font-bold tracking-tight ${t.textPrimary}`}>Filters</h2>
              <div className="flex items-center gap-1">
                {(typeFilter !== "All" || taskFilter !== "All Tasks" || popularOnly || savedOnly) && (
                  <button
                    onClick={() => { setTypeFilter("All"); setTaskFilter("All Tasks"); setPopularOnly(false); setSavedOnly(false); }}
                    className={`text-[11px] font-semibold underline underline-offset-2 ${t.textAccent} hover:text-white transition-colors mr-1 cursor-pointer`}
                  >
                    Clear All
                  </button>
                )}
                <button 
                  onClick={() => setShowMobileSidebar(false)}
                  className={`p-2 rounded-full border transition-colors ${t.surface} ${t.border} ${t.textMuted} hover:${t.textPrimary} hover:bg-white/5 cursor-pointer`}
                  aria-label="Close filters"
                >
                  <X size={16} />
                </button>
              </div>
            </div>
            
            <div className="flex-1">
              <Sidebar
                entries={entries}
                currentFilter={typeFilter}
                currentTask={taskFilter}
                typeFilters={typeFilters}
                taskFilters={taskFilters}
                popularOnly={popularOnly}
                filteredCount={filtered.length}
                onTypeFilter={setTypeFilter}
                onTaskFilter={setTaskFilter}
                onPopularToggle={() => setPopularOnly((p) => !p)}
                savedOnly={savedOnly}
                savedCount={bookmarks.length}
                onSavedToggle={handleSavedToggle}
                catalogDisplayMode={catalogDisplayMode}
                onSelectDisplayMode={(m) => {
                  setCatalogDisplayMode(m);
                  setSelectedEcosystemId(null);
                  setShowMobileSidebar(false);
                  setCurrentPage(1);
                  navigate(m === "ecosystems" ? "/labs" : "/entries");
                }}
                ecosystemsCount={ecosystemsCount}
              />
            </div>

            {/* Mobile Sticky Apply Button */}
            <div className="sticky bottom-0 pt-4 mt-6 border-t border-neutral-200 dark:border-white/10 bg-inherit pb-2">
              <button
                type="button"
                onClick={() => setShowMobileSidebar(false)}
                className="w-full py-2.5 rounded-md text-xs font-semibold bg-neutral-950 hover:bg-neutral-800 text-white dark:bg-white dark:hover:bg-neutral-200 dark:text-neutral-950 text-center cursor-pointer transition-colors"
              >
                Show {filtered.length} resources
              </button>
            </div>
          </div>
        </div>
      )}

      {!isAdminDashboard && commandPaletteOpen && (
        <DashboardCommandPalette
          open={commandPaletteOpen}
          onClose={() => setCommandPaletteOpen(false)}
          entries={entries}
          onSelectEntry={handleSelectEntry}
          onSelectEcosystem={handleViewEcosystem}
          onNavigateDirectory={(query) => {
            if (query) setSearchInput(query);
            setCatalogDisplayMode("assets");
            setCurrentPage(1);
            navigate("/entries");
            window.scrollTo({ top: 0, behavior: navigationMotion() });
          }}
          onNavigateLeaderboard={() => {
            navigate("/leaderboard");
            window.scrollTo({ top: 0, behavior: navigationMotion() });
          }}
          onNavigateFeatures={(subpage) => {
            navigate(subpage === "overview" ? "/features" : `/features/${subpage}`);
            window.scrollTo({ top: 0, behavior: navigationMotion() });
          }}
          onNavigateChat={() => {
            navigate("/chat");
            window.scrollTo({ top: 0, behavior: navigationMotion() });
          }}
          onAddEntry={handleAddClick}
        />
      )}

      <style>{`
        @keyframes fadeUp {
          from { opacity: 0; transform: translateY(12px); }
          to   { opacity: 1; transform: translateY(0);    }
        }
        @keyframes slideRight {
          from { transform: translateX(-100%); }
          to   { transform: translateX(0); }
        }
      `}</style>
    </div>
    </>
  );
};

// ─── Root App (provides context) ──────────────────────────────────────────────
const THEME_KEY = "aiverse_theme";

const getOsPreference = () =>
  window.matchMedia("(prefers-color-scheme: dark)").matches ? "amoled" : "light";

const resolveTheme = (t: Theme): "amoled" | "light" =>
  t === "system" ? getOsPreference() : t === "amoled" ? "amoled" : "light";

const App: React.FC = () => {
  const [theme, setThemeState] = useState<Theme>(() => {
    try {
      const saved = localStorage.getItem(THEME_KEY) as Theme | null;
      if (saved === "amoled" || saved === "light" || saved === "system") return saved;
    } catch { /* Fall back to the system theme. */ }
    return "amoled";
  });

  const [resolvedTheme, setResolvedTheme] = useState<"amoled" | "light">(() =>
    resolveTheme(theme)
  );

  // Re-resolve when OS preference changes (matters when theme === "system")
  useEffect(() => {
    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    const handler = (e: MediaQueryListEvent) => {
      if (theme === "system") {
        document.documentElement.classList.add("no-transitions");
        setResolvedTheme(e.matches ? "amoled" : "light");
        requestAnimationFrame(() => {
          requestAnimationFrame(() => {
            document.documentElement.classList.remove("no-transitions");
          });
        });
      }
    };
    mq.addEventListener("change", handler);
    return () => mq.removeEventListener("change", handler);
  }, [theme]);

  // Dynamically synchronize favicon and theme-color with active resolvedTheme
  useEffect(() => {
    const isDark = resolvedTheme === "amoled";
    const iconPath = isDark ? "/icond.png" : "/iconl.png";

    const iconLinks = document.querySelectorAll<HTMLLinkElement>("link[data-theme-favicon]");
    if (iconLinks.length > 0) {
      iconLinks.forEach((link) => {
        link.removeAttribute("media");
        link.href = iconPath;
      });
    } else {
      const link = document.createElement("link");
      link.rel = "icon";
      link.type = "image/png";
      link.setAttribute("data-theme-favicon", "");
      link.href = iconPath;
      document.head.appendChild(link);
    }

    const metaThemeColor = document.querySelector<HTMLMetaElement>("meta[name='theme-color']");
    if (metaThemeColor) {
      metaThemeColor.content = isDark ? "#000000" : "#ffffff";
    }
  }, [resolvedTheme]);

  const setTheme = (t: Theme) => {
    document.documentElement.classList.add("no-transitions");
    setThemeState(t);
    setResolvedTheme(resolveTheme(t));
    try { localStorage.setItem(THEME_KEY, t); } catch { /* Keep the theme in memory when storage is blocked. */ }
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        document.documentElement.classList.remove("no-transitions");
      });
    });
  };

  return (
    <ThemeContext.Provider value={{ theme, resolvedTheme, setTheme }}>
      <AuthProvider>
        <Inner />
        <AuthModal />
        <SiteSecurityBadge />
      </AuthProvider>
    </ThemeContext.Provider>
  );
};

export default App;


const repository = "https://github.com/frozenofcl/AiVerse";
const footerGroups = [
  ["Explore", [
    ["Catalog", "/entries"], ["AI labs", "/labs"],
    ["Rankings", "/leaderboard"], ["Learn", "/learn"],
  ]],
  ["Tools", [
    ["Playground", "/features/playground"], ["Compare models", "/features/compare"],
    ["Tool finder", "/features/wizard"], ["Ask Vox", "/chat"], ["All features", "/features"],
  ]],
  ["Community", [
    ["Submit a resource", null], ["GitHub", repository],
    ["How to contribute", repository + "/blob/main/Contributing.md"],
    ["Report an issue", repository + "/issues"],
  ]],
  ["Legal", [
    ["Privacy policy", "/privacy"], ["Terms of service", "/terms"],
    ["MIT license", repository + "/blob/main/LICENSE"], ["Contact", "mailto:frozennheart47@gmail.com"],
  ]],
] as const;

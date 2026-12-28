import { useState, useEffect, useCallback } from "react";
import {
  decodeEntrySlug,
  parseProfileFromPathname,
  profilePathSlug,
} from "./entryUrl";

export type FeatureSubpage =
  | "overview"
  | "compare"
  | "wizard"
  | "playground";

export type AdminSection =
  | "users"
  | "deletion_requests"
  | "submissions"
  | "directory"
  | "infrastructure"
  | "analytics"
  | "announcements"
  | "audit";

export type AppRoute =
  | { type: "dashboard" }
  | {
      type: "entries";
      tab: "assets" | "ecosystems" | "saved";
      ecosystem?: string;
    }
  | {
      type: "admin";
      section?: AdminSection;
    }
  | {
      type: "features";
      subpage: FeatureSubpage;
    }
  | { type: "learn" }
  | { type: "leaderboard" }
  | { type: "chat" }
  | { type: "profile"; username: string }
  | { type: "privacy" }
  | { type: "terms" };

/**
 * Normalizes pathname by stripping trailing slashes and lowercase.
 */
function cleanPath(pathname: string): string {
  if (!pathname || pathname === "/") return "/";
  return pathname.replace(/\/+$/, "");
}

/**
 * Parse a URL pathname and search query into a structured AppRoute.
 * Separates / (main landing & pulse dashboard) and /entries (full catalog directory).
 */
export function parseRoute(pathname: string, search: string = ""): AppRoute {
  const p = cleanPath(pathname);
  const params = new URLSearchParams(search);

  // 1. Dashboard / Home (Main Landing: Hero, Pulse, Spotlight)
  if (p === "/" || p === "/dashboard" || p === "/home") {
    return { type: "dashboard" };
  }

  // 2. Labs / Ecosystems (/labs, /labs/:slug)
  if (p === "/labs" || p.startsWith("/labs/")) {
    const slugPart = p.split("/")[2];
    let ecoFromPath: string | undefined = undefined;
    if (slugPart) {
      try {
        ecoFromPath = decodeURIComponent(slugPart);
      } catch {
        ecoFromPath = slugPart;
      }
    }
    const ecoParam = ecoFromPath || params.get("eco") || params.get("lab") || undefined;
    return { type: "entries", tab: "ecosystems", ecosystem: ecoParam };
  }

  // 3. Entries (Full Catalog & Resource Directory)
  if (p === "/entries" || p === "/catalog") {
    const tabParam = params.get("tab") || params.get("view");
    const isSaved = params.get("saved") === "true" || tabParam === "saved";
    const isEcosystems = tabParam === "ecosystems";
    const ecoParam = params.get("eco") || params.get("lab") || undefined;

    if (isSaved) {
      return { type: "entries", tab: "saved" };
    }
    if (isEcosystems) {
      return { type: "entries", tab: "ecosystems", ecosystem: ecoParam };
    }
    return { type: "entries", tab: "assets" };
  }

  // Entries Subroutes / Aliases (/entries/ecosystems, /ecosystems, /features/ecosystems, /entries/saved)
  if (p === "/entries/ecosystems" || p === "/ecosystems" || p === "/features/ecosystems") {
    const ecoParam = params.get("eco") || params.get("lab") || undefined;
    return { type: "entries", tab: "ecosystems", ecosystem: ecoParam };
  }
  if (p === "/entries/saved" || p === "/saved") {
    return { type: "entries", tab: "saved" };
  }

  // 3. Admin Console
  if (p === "/admin" || p.startsWith("/admin/")) {
    let section: AdminSection | undefined = undefined;
    const parts = p.split("/").filter(Boolean);
    if (parts.length > 1) {
      section = parts[1] as AdminSection;
    } else {
      const qSection = params.get("section");
      if (qSection) section = qSection as AdminSection;
    }
    return { type: "admin", section };
  }

  // 4. Features Suite & Subpages (/features, /features/compare, /features/wizard, /features/playground)
  if (p === "/features" || p.startsWith("/features/")) {
    const sub = p.split("/")[2]?.toLowerCase();
    if (sub === "compare" || sub === "arena") {
      return { type: "features", subpage: "compare" };
    }
    if (sub === "wizard" || sub === "discovery") {
      return { type: "features", subpage: "wizard" };
    }
    if (sub === "playground") {
      return { type: "features", subpage: "playground" };
    }
    return { type: "features", subpage: "overview" };
  }

  // Legacy feature aliases for backwards compatibility
  if (p === "/arena") {
    return { type: "features", subpage: "compare" };
  }
  if (p === "/wizard") {
    return { type: "features", subpage: "wizard" };
  }
  if (p === "/playground") {
    return { type: "features", subpage: "playground" };
  }
  if (p === "/pulse" || p === "/daily-pulse") {
    return { type: "dashboard" };
  }

  if (p === "/learn") return { type: "learn" };

  // 5. Leaderboard (/leaderboard, /rankings, /benchmarks)
  if (p === "/leaderboard" || p === "/rankings" || p === "/benchmarks") {
    return { type: "leaderboard" };
  }

  // 6. Chat Assistant
  if (p === "/chat") {
    return { type: "chat" };
  }

  // 6. User Profile (/user/:username)
  const profileUsername = parseProfileFromPathname(p);
  if (profileUsername) {
    return { type: "profile", username: profileUsername };
  }

  // 7. Legal
  if (p === "/privacy") {
    return { type: "privacy" };
  }
  if (p === "/terms") {
    return { type: "terms" };
  }

  // Default fallback to dashboard (home)
  return { type: "dashboard" };
}

/**
 * Converts a structured AppRoute to a clean canonical pathname and search query string.
 */
export function routeToUrl(
  route: AppRoute,
  options?: {
    entry?: string | null;
    additionalParams?: Record<string, string>;
  }
): string {
  let path = "/";
  const params = new URLSearchParams();

  switch (route.type) {
    case "dashboard":
      path = "/dashboard";
      break;

    case "entries":
      if (route.tab === "ecosystems") {
        path = route.ecosystem ? `/labs/${encodeURIComponent(route.ecosystem)}` : "/labs";
      } else {
        path = "/entries";
        if (route.tab === "saved") {
          params.set("tab", "saved");
        }
      }
      break;

    case "admin":
      path = "/admin";
      if (route.section) {
        params.set("section", route.section);
      }
      break;

    case "features":
      if (route.subpage === "compare") {
        path = "/features/compare";
      } else if (route.subpage === "wizard") {
        path = "/features/wizard";
      } else if (route.subpage === "playground") {
        path = "/features/playground";
      } else {
        path = "/features";
      }
      break;

    case "learn":
      path = "/learn";
      break;
    case "leaderboard":
      path = "/leaderboard";
      break;

    case "chat":
      path = "/chat";
      break;

    case "profile":
      path = `/user/${profilePathSlug(route.username)}`;
      break;

    case "privacy":
      path = "/privacy";
      break;

    case "terms":
      path = "/terms";
      break;
  }

  if (options?.entry) {
    params.set("entry", options.entry);
  }

  if (options?.additionalParams) {
    Object.entries(options.additionalParams).forEach(([k, v]) => {
      params.set(k, v);
    });
  }

  const queryStr = params.toString();
  return queryStr ? `${path}?${queryStr}` : path;
}

const NAVIGATE_EVENT = "aiverse-route-change";

/**
 * Global navigation function.
 * Pushes/replaces history entry and dispatches custom event so all listeners update synchronously.
 */
export function navigateTo(
  target: string | AppRoute,
  options?: {
    replace?: boolean;
    entry?: string | null;
    preserveEntry?: boolean;
  }
): void {
  if (typeof window === "undefined") return;

  let targetUrl: string;

  if (typeof target === "string") {
    if (target === "/") target = "/dashboard";
    // If string path provided
    if (options?.entry) {
      const url = new URL(target, window.location.origin);
      url.searchParams.set("entry", options.entry);
      targetUrl = url.pathname + url.search;
    } else if (options?.preserveEntry) {
      const currentEntry = new URLSearchParams(window.location.search).get("entry");
      const url = new URL(target, window.location.origin);
      if (currentEntry) url.searchParams.set("entry", currentEntry);
      targetUrl = url.pathname + url.search;
    } else {
      targetUrl = target;
    }
  } else {
    // If AppRoute object provided
    let entryParam = options?.entry;
    if (options?.preserveEntry && !entryParam) {
      entryParam = new URLSearchParams(window.location.search).get("entry");
    }
    targetUrl = routeToUrl(target, { entry: entryParam });
  }

  const currentRelative = window.location.pathname + window.location.search;

  if (currentRelative !== targetUrl) {
    if (options?.replace) {
      window.history.replaceState({ path: targetUrl }, "", targetUrl);
    } else {
      window.history.pushState({ path: targetUrl }, "", targetUrl);
    }
  }

  // Dispatch custom event for immediate React update
  window.dispatchEvent(new CustomEvent(NAVIGATE_EVENT, { detail: { url: targetUrl } }));
}

/**
 * Returns current entry slug from window.location.search, if any.
 */
export function getCurrentEntrySlug(): string | null {
  if (typeof window === "undefined") return null;
  const raw = new URLSearchParams(window.location.search).get("entry");
  return raw ? decodeEntrySlug(raw) : null;
}

/**
 * Hook providing reactive route state, current entry, and navigate dispatcher.
 * Handles popstate (browser back/forward) and programmatic navigation seamlessly.
 */
export function useAppRouter() {
  const [route, setRoute] = useState<AppRoute>(() => {
    if (typeof window === "undefined") return { type: "dashboard" };
    return parseRoute(window.location.pathname, window.location.search);
  });

  const [entrySlug, setEntrySlug] = useState<string | null>(() => getCurrentEntrySlug());

  // Atomic update helper
  const syncFromLocation = useCallback(() => {
    if (typeof window === "undefined") return;
    const newRoute = parseRoute(window.location.pathname, window.location.search);
    const newSlug = getCurrentEntrySlug();
    setRoute(newRoute);
    setEntrySlug(newSlug);
  }, []);

  useEffect(() => {
    if (typeof window === "undefined") return;
    // Immediate redirect from / to /dashboard
    if (window.location.pathname === "/") {
      const search = window.location.search;
      const targetUrl = `/dashboard${search}`;
      window.history.replaceState({ path: targetUrl }, "", targetUrl);
      syncFromLocation();
      return;
    }
    // Canonicalize legacy ecosystem URLs to /labs
    const parsed = parseRoute(window.location.pathname, window.location.search);
    if (
      parsed.type === "entries" &&
      parsed.tab === "ecosystems" &&
      window.location.pathname !== "/labs" &&
      !window.location.pathname.startsWith("/labs/")
    ) {
      const entry = new URLSearchParams(window.location.search).get("entry");
      const targetUrl = routeToUrl(parsed, { entry });
      window.history.replaceState({ path: targetUrl }, "", targetUrl);
      syncFromLocation();
    }
  }, [syncFromLocation]);

  useEffect(() => {
    // 1. Listen for browser back / forward navigation
    const handlePopState = () => {
      syncFromLocation();
    };

    // 2. Listen for in-app navigation
    const handleCustomNav = () => {
      syncFromLocation();
    };

    window.addEventListener("popstate", handlePopState);
    window.addEventListener(NAVIGATE_EVENT, handleCustomNav);

    return () => {
      window.removeEventListener("popstate", handlePopState);
      window.removeEventListener(NAVIGATE_EVENT, handleCustomNav);
    };
  }, [syncFromLocation]);

  const navigate = useCallback(
    (
      target: string | AppRoute,
      options?: {
        replace?: boolean;
        entry?: string | null;
        preserveEntry?: boolean;
      }
    ) => {
      navigateTo(target, options);
    },
    []
  );

  return {
    route,
    entrySlug,
    navigate,
    currentPath: typeof window !== "undefined" ? window.location.pathname : "/",
  };
}

/**
 * Generates SEO meta tags, title, description, canonical path, and robots directive for any route.
 */
export function getRouteSeo(
  route: AppRoute,
  entryName?: string | null,
  entrySummary?: string | null
) {
  let title = "AiVerze — Universal AI Knowledge Directory & Model Ecosystem";
  let desc =
    "Explore 1,100+ verified AI models, tools, frameworks, platforms, and datasets with live benchmarks, licenses, ecosystem maps, and interactive comparisons.";
  let path = "/";
  let robots = "index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1";

  switch (route.type) {
    case "dashboard":
      title = "AiVerze — Universal AI Knowledge Directory & Model Ecosystem";
      desc =
        "Explore 1,100+ verified AI models, architectures, benchmark evaluations, licenses, and ecosystem telemetry on AiVerze.";
      path = "/";
      break;

    case "entries":
      if (route.tab === "ecosystems") {
        title = route.ecosystem
          ? `${route.ecosystem} AI Ecosystem & Models | AiVerze Labs`
          : "AI Ecosystems Map & Labs Directory | AiVerze";
        desc = route.ecosystem
          ? `Explore foundation models, frameworks, datasets, and platforms released by ${route.ecosystem} on AiVerze.`
          : "Explore leading AI organizations, labs, and their ecosystems of models, frameworks, and datasets.";
        path = route.ecosystem ? `/labs/${encodeURIComponent(route.ecosystem)}` : "/labs";
      } else if (route.tab === "saved") {
        title = "Saved Bookmarks & Resources | AiVerze";
        desc = "Your saved and bookmarked AI tools, frameworks, and models on AiVerze.";
        path = "/entries?tab=saved";
        robots = "noindex, nofollow";
      } else {
        title = "AI Catalog Directory | AiVerze";
        desc = "Explore 1,100+ verified language models, frameworks, datasets, platforms, and AI apps with benchmarks and citations.";
        path = "/entries";
      }
      break;

    case "admin":
      title = "Administrator Cloud Console | AiVerze";
      desc = "Platform administration console for managing database catalog, cloud storage, review queues, and IAM governance.";
      path = route.section ? `/admin?section=${route.section}` : "/admin";
      robots = "noindex, nofollow";
      break;

    case "features":
      if (route.subpage === "compare") {
        title = "Comparison Arena | AiVerze Features";
        desc = "Compare advanced machine learning models and AI platforms side-by-side on technical specs, architecture, benchmarks, and licensing.";
        path = "/features/compare";
      } else if (route.subpage === "wizard") {
        title = "AI Discovery Wizard | AiVerze Features";
        desc = "Use the interactive AI Discovery Wizard to identify the best language models, frameworks, and datasets based on your tech stack.";
        path = "/features/wizard";
      } else if (route.subpage === "playground") {
        title = "Model Playground | AiVerze Features";
        desc = "Prompt LLMs side-by-side with system constraints, custom prompts, and live comparison.";
        path = "/features/playground";
      } else {
        title = "Features Suite | AiVerze";
        desc = "Explore category dashboards, system capacity metrics, spotlight highlights, comparison arena, wizard, and playground.";
        path = "/features";
      }
      break;

    case "learn":
      title = "Learn AI | AiVerze";
      desc = "Explore how ChatGPT works and train a small model with interactive lessons.";
      path = "/learn";
      break;
    case "leaderboard":
      title = "AI Intelligence & Performance Leaderboard | AiVerze";
      desc = "Comprehensive AI benchmarks, intelligence index, real-world pricing ($/1M tokens), generation speed, and latency verified across global model providers.";
      path = "/leaderboard";
      break;

    case "chat":
      title = "Vox AI Technical Assistant | AI Studio | AiVerze";
      desc = "Chat with Vox, the flagship AI research assistant on AiVerze covering 1,100+ verified AI models, benchmarks, and architectures.";
      path = "/chat";
      break;

    case "profile": {
      const displayUser = route.username.startsWith("@") ? route.username : `@${route.username}`;
      title = `${displayUser}'s Builder Profile | AiVerze`;
      desc = `View developer preferences, role interests, and bookmarked AI collections of ${displayUser} on AiVerze.`;
      path = `/user/${profilePathSlug(route.username)}`;
      break;
    }

    case "privacy":
      title = "Privacy Policy | AiVerze";
      desc = "Read the AiVerze Privacy Policy to understand how we secure your data, personalization preferences, and catalog contributions.";
      path = "/privacy";
      break;

    case "terms":
      title = "Terms of Service | AiVerze";
      desc = "Review the AiVerze Terms of Service for contributing tools, utilizing the comparison arena, and interacting with our directory.";
      path = "/terms";
      break;
  }

  if (entryName) {
    title = `${entryName} - Technical Specs, Benchmarks & License | AiVerze`;
    const trimmedSummary = entrySummary ? entrySummary.trim() : "";
    desc =
      trimmedSummary.length >= 20
        ? trimmedSummary.length > 160
          ? `${trimmedSummary.slice(0, 157).trimEnd()}...`
          : trimmedSummary
        : `Technical specifications, architecture details, benchmarks, and code templates for ${entryName} on AiVerze.`;
    path = `/entries?entry=${encodeURIComponent(entryName)}`;
    robots = "index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1";
  }

  return { title, desc, path, robots };
}

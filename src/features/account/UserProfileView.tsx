import { EntryLogo } from "../../shared/ui/EcosystemLogo";
import React, { useState, useEffect, useMemo } from "react";
import {
  ArrowLeft,
  Share2,
  Check,
  Copy,
  ExternalLink,
  Bookmark,
  LayoutGrid,
  Globe,
  CheckCircle2,
  Edit3,
  Loader2,
  Compass,
  AlertCircle,
  X,
  User,
  Lock,
} from "lucide-react";
import { supabase, fetchProfileByUsername, getOAuthAvatarUrl, type PublicBuilderProfile } from "../../shared/lib/supabase";
import {
  persistOnboardingProfile,
  type OnboardingProfile,
  type OnboardingInterest,
  type UserRole,
} from "./onboarding";
import type { Entry } from "../../types";
import { useAuth } from "./AuthContext";
import { shareUrlForProfile } from "../catalog/entryUrl";

export interface UserProfileViewProps {
  username: string;
  catalog: Entry[];
  bookmarks: string[];
  onBackToHome: () => void;
  onViewEntry?: (entry: Entry) => void;
  onExploreCatalog?: () => void;
  onProfileUpdated?: (profile: PublicBuilderProfile) => void;
}

type TabId = "submissions" | "bookmarks" | "about";

const ROLE_OPTIONS: { id: UserRole; label: string }[] = [
  { id: "developer", label: "Software Developer / Engineer" },
  { id: "researcher", label: "AI Researcher / Academic" },
  { id: "ml_engineer", label: "ML / MLOps Engineer" },
  { id: "product", label: "Product Designer / Manager" },
  { id: "hobbyist", label: "AI Enthusiast / Explorer" },
  { id: "student", label: "Student / Learner" },
];

const INTEREST_OPTIONS: { id: OnboardingInterest; label: string }[] = [
  { id: "models", label: "Frontier Models" },
  { id: "frameworks", label: "Frameworks & Tooling" },
  { id: "datasets", label: "Datasets & Evals" },
  { id: "platforms", label: "Platforms & APIs" },
  { id: "nlp", label: "NLP & Reasoning" },
  { id: "vision", label: "Computer Vision" },
  { id: "multimodal", label: "Multimodal AI" },
  { id: "coding", label: "AI Code Synthesis" },
];

// Brand SVG Logos
const GithubLogo = ({ className }: { className?: string }) => (
  <svg className={className || "w-4 h-4"} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M15 22v-4a4.8 4.8 0 0 0-1-3.5c3 0 6-2 6-5.5.08-1.25-.27-2.48-1-3.5.28-1.15.28-2.35 0-3.5 0 0-1 0-3 1.5-2.64-.5-5.36-.5-8 0C6 2 5 2 5 2c-.3 1.15-.3 2.35 0 3.5A5.403 5.403 0 0 0 4 9c0 3.5 3 5.5 6 5.5-.39.49-.68 1.05-.85 1.65-.17.6-.22 1.23-.15 1.85v4" />
    <path d="M9 18c-4.51 2-5-2-7-2" />
  </svg>
);

const LinkedinLogo = ({ className }: { className?: string }) => (
  <svg className={className || "w-4 h-4"} viewBox="0 0 24 24" fill="currentColor">
    <path d="M19 0h-14c-2.761 0-5 2.239-5 5v14c0 2.761 2.239 5 5 5h14c2.762 0 5-2.239 5-5v-14c0-2.761-2.238-5-5-5zm-11 19h-3v-11h3v11zm-1.5-12.268c-.966 0-1.75-.79-1.75-1.764s.784-1.764 1.75-1.764 1.75.79 1.75 1.764-.783 1.764-1.75 1.764zm13.5 12.268h-3v-5.604c0-3.368-4-3.113-4 0v5.604h-3v-11h3v1.765c1.396-2.586 7-2.777 7 2.476v6.759z"/>
  </svg>
);

const MediumLogo = ({ className }: { className?: string }) => (
  <svg className={className || "w-4 h-4"} viewBox="0 0 24 24" fill="currentColor">
    <path d="M13.54 12a6.8 6.8 0 0 1-6.77 6.82A6.8 6.8 0 0 1 0 12a6.8 6.8 0 0 1 6.77-6.82A6.8 6.8 0 0 1 13.54 12zm7.42 0c0 3.54-1.51 6.42-3.38 6.42-1.87 0-3.39-2.88-3.39-6.42s1.52-6.42 3.39-6.42 3.38 2.88 3.38 6.42zm3.04 0c0 3.24-.32 5.87-.71 5.87s-.72-2.63-.72-5.87.32-5.87.72-5.87.71 2.63.71 5.87z"/>
  </svg>
);

const DevToLogo = ({ className }: { className?: string }) => (
  <svg className={className || "w-4 h-4"} viewBox="0 0 448 512" fill="currentColor">
    <path d="M120.12 208.29c-3.88-2.9-7.77-4.35-11.65-4.35H91.03v104.47h17.45c3.88 0 7.77-1.45 11.65-4.35 3.88-2.9 5.82-7.25 5.82-13.06v-69.65c-.01-5.8-1.96-10.16-5.83-13.06zM304.14 0H43.86C19.63 0 0 19.63 0 43.86v424.28C0 492.37 19.63 512 43.86 512h360.28c24.23 0 43.86-19.63 43.86-43.86V43.86C448 19.63 428.37 0 304.14 0zM151.05 311.77c0 12.18-4.85 21.78-14.55 28.8-9.7 7.03-22.66 10.54-38.89 10.54H62.22V175.12h35.39c16.23 0 29.19 3.51 38.89 10.54 9.7 7.03 14.55 16.62 14.55 28.8v97.31zm102.3-120.87h-64.44v45.48h51.38v28.29h-51.38v46.12h64.44v28.31H158.46V162.5h94.89v28.4zm102.3 124.36c0 18.28-5.97 32.5-17.9 42.66-11.93 10.16-28.31 15.24-49.13 15.24-20.82 0-37.2-5.08-49.13-15.24-11.93-10.16-17.9-24.38-17.9-42.66v-96.1h32.93v95.82c0 9.57 2.74 16.8 8.22 21.68 5.48 4.88 13.78 7.32 24.89 7.32s19.41-2.44 24.89-7.32c5.48-4.88 8.22-12.11 8.22-21.68v-95.82h32.93v96.1z"/>
  </svg>
);

export const UserProfileView: React.FC<UserProfileViewProps> = ({
  username,
  catalog,
  bookmarks,
  onBackToHome,
  onViewEntry,
  onExploreCatalog,
  onProfileUpdated,
}) => {
  const { user } = useAuth();

  const [loading, setLoading] = useState(true);
  const [profile, setProfile] = useState<PublicBuilderProfile | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<TabId>("submissions");
  const [copiedLink, setCopiedLink] = useState(false);
  const [copiedHandle, setCopiedHandle] = useState(false);
  const [avatarFailed, setAvatarFailed] = useState(false);
  const [submitHistory, setSubmitHistory] = useState<Entry[]>([]);
  // Profile Edit Modal States
  const [isEditing, setIsEditing] = useState(false);
  const [editName, setEditName] = useState("");
  const [editBio, setEditBio] = useState("");
  const [editRole, setEditRole] = useState<UserRole>("developer");
  const [editInterests, setEditInterests] = useState<OnboardingInterest[]>([]);
  const [editGithub, setEditGithub] = useState("");
  const [editLinkedin, setEditLinkedin] = useState("");
  const [editPortfolio, setEditPortfolio] = useState("");
  const [editDevto, setEditDevto] = useState("");
  const [editMedium, setEditMedium] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const [saveSuccessToast, setSaveSuccessToast] = useState(false);

  const cleanTargetHandle = username.replace(/^@/, "").toLowerCase();
  const currentAuthHandle = (
    user?.user_metadata?.username ||
    user?.user_metadata?.user_name ||
    user?.user_metadata?.preferred_username ||
    user?.email?.split("@")[0] ||
    ""
  ).replace(/^@/, "").toLowerCase();

  const isOwnProfile =
    Boolean(user) &&
    (currentAuthHandle === cleanTargetHandle ||
      Boolean(profile?.userKey && user?.id && (profile.userKey === user.id || profile.userKey === `supabase_${user.id}`)));

  // Escape key to navigate back
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        if (isEditing) {
          setIsEditing(false);
        } else {
          onBackToHome();
        }
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [onBackToHome, isEditing]);

  // Load profile and submissions
  useEffect(() => {
    let active = true;

    const loadData = async () => {
      let resolvedProfile: PublicBuilderProfile | null = null;

      try {
        const data = await fetchProfileByUsername(username);
        if (data) {
          resolvedProfile = data;
        }
      } catch (e) {
        console.warn("fetchProfileByUsername error:", e);
      }

      // If not in DB but it's own profile, synthesize fallback
      if (!active) return;
      setError(null);
      setAvatarFailed(false);
      if (!resolvedProfile && isOwnProfile && user) {
        const meta = user.user_metadata;
        const ownUserKey = user.id.startsWith("supabase_") ? user.id : `supabase_${user.id}`;
        resolvedProfile = {
          userKey: ownUserKey,
          displayName: meta?.displayName || meta?.full_name || meta?.name || meta?.firstName || user.email?.split("@")[0] || "Builder",
          username: meta?.username || username,
          description: meta?.description || "",
          github: meta?.github || "",
          linkedin: meta?.linkedin || "",
          medium: meta?.medium || "",
          devto: meta?.devto || "",
          portfolio: meta?.portfolio || "",
          role: meta?.role || "developer",
          interests: meta?.interests || ["models", "frameworks"],
          avatarUrl: getOAuthAvatarUrl(user) || undefined,
        };
      } else if (!resolvedProfile) {
        setError(`We couldn't find a builder profile for ${username}.`);
      }

      if (resolvedProfile && active) {
        setProfile(resolvedProfile);

        // Load Submissions
        try {
          const { data: subData } = await supabase
            .from("entries")
            .select("*")
            .eq("submitted_by", resolvedProfile.userKey)
            .order("created_at", { ascending: false });
          if (subData && active) {
            setSubmitHistory(subData as Entry[]);
          }
        } catch (err) {
          console.error("Failed to fetch submit history:", err);
        }

        setLoading(false);
      } else if (active) {
        setLoading(false);
      }
    };

    loadData();

    return () => {
      active = false;
    };
  }, [username, isOwnProfile, user]);

  const initials = useMemo(() => {
    if (profile?.displayName) {
      const parts = profile.displayName.trim().split(/\s+/);
      if (parts.length >= 2) {
        return (parts[0][0] + parts[1][0]).toUpperCase();
      }
      return profile.displayName.slice(0, 2).toUpperCase();
    }
    return username.replace("@", "").slice(0, 2).toUpperCase();
  }, [profile, username]);

  const handleShare = () => {
    if (!profile?.username) return;
    navigator.clipboard.writeText(shareUrlForProfile(profile.username));
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 2200);
  };

  const handleCopyHandle = () => {
    const handleText = profile?.username?.startsWith("@") ? profile.username : `@${username.replace(/^@/, "")}`;
    navigator.clipboard.writeText(handleText);
    setCopiedHandle(true);
    setTimeout(() => setCopiedHandle(false), 2000);
  };

  const openEditModal = () => {
    if (!profile) return;
    setEditName(profile.displayName || "");
    setEditBio(profile.description || "");
    setEditRole((profile.role as UserRole) || "developer");
    setEditInterests((profile.interests as OnboardingInterest[]) || ["models", "frameworks"]);
    setEditGithub(profile.github || "");
    setEditLinkedin(profile.linkedin || "");
    setEditPortfolio(profile.portfolio || "");
    setEditDevto(profile.devto || "");
    setEditMedium(profile.medium || "");
    setIsEditing(true);
  };

  const toggleEditInterest = (interestId: OnboardingInterest) => {
    setEditInterests((prev) =>
      prev.includes(interestId) ? prev.filter((i) => i !== interestId) : [...prev, interestId]
    );
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profile || !editName.trim()) return;

    setIsSaving(true);
    try {
      const updatedMeta = {
        displayName: editName.trim(),
        username: profile.username,
        description: editBio.trim(),
        github: editGithub.trim(),
        linkedin: editLinkedin.trim(),
        medium: editMedium.trim(),
        devto: editDevto.trim(),
        portfolio: editPortfolio.trim(),
        avatarUrl: profile.avatarUrl,
      };

      const updatedOnboardingPayload: OnboardingProfile = {
        interests: editInterests,
        role: editRole,
        referralSource: JSON.stringify(updatedMeta),
        completedAt: new Date().toISOString(),
      };

      await persistOnboardingProfile(updatedOnboardingPayload, {
        user: user ?? undefined,
        isGuest: !user,
        displayName: editName.trim(),
        profileMeta: updatedMeta,
      });

      const updatedProfile: PublicBuilderProfile = {
        ...profile,
        displayName: editName.trim(),
        description: editBio.trim(),
        role: editRole,
        interests: editInterests,
        github: editGithub.trim(),
        linkedin: editLinkedin.trim(),
        medium: editMedium.trim(),
        devto: editDevto.trim(),
        portfolio: editPortfolio.trim(),
      };

      setProfile(updatedProfile);
      onProfileUpdated?.(updatedProfile);

      setIsEditing(false);
      setSaveSuccessToast(true);
      setTimeout(() => setSaveSuccessToast(false), 3500);
    } catch (err) {
      console.error("Failed to save profile:", err);
    } finally {
      setIsSaving(false);
    }
  };

  const socialLinks: { name: string; url: string; icon: React.ComponentType<{ className?: string }> }[] = [
    ...(profile?.github ? [{ name: "GitHub", url: profile.github, icon: GithubLogo }] : []),
    ...(profile?.linkedin ? [{ name: "LinkedIn", url: profile.linkedin, icon: LinkedinLogo }] : []),
    ...(profile?.medium ? [{ name: "Medium", url: profile.medium, icon: MediumLogo }] : []),
    ...(profile?.devto ? [{ name: "Dev.to", url: profile.devto, icon: DevToLogo }] : []),
    ...(profile?.portfolio ? [{ name: "Portfolio", url: profile.portfolio, icon: Globe }] : []),
  ];


  // A matching handle alone does not establish ownership.
  const ownsBookmarks = !!profile && !!user && (profile.userKey === user.id || profile.userKey === `supabase_${user.id}`);
  const savedEntries = ownsBookmarks ? catalog.filter(entry => bookmarks.includes(entry.name)) : [];
  const tabs = [
    { id: "submissions", label: "Submissions", entries: submitHistory },
    ...(ownsBookmarks ? [{ id: "bookmarks" as const, label: "Bookmarks", entries: savedEntries }] : []),
    { id: "about", label: "About", entries: null },
  ] as const;
  const submissions = activeTab === "submissions";
  const entries = submissions ? submitHistory : savedEntries;
  const EmptyIcon = submissions ? LayoutGrid : Bookmark;
  const role = ROLE_OPTIONS.find(option => option.id === profile?.role)?.label ?? profile?.role;
  const primary = "inline-flex items-center justify-center gap-2 rounded-lg bg-neutral-950 px-4 py-2 text-sm font-medium text-white hover:bg-neutral-800 dark:bg-white dark:text-neutral-950 dark:hover:bg-neutral-200 cursor-pointer";
  const secondary = "inline-flex items-center gap-2 rounded-lg border border-neutral-300 dark:border-neutral-700 px-3 py-2 text-sm font-medium hover:bg-neutral-100 dark:hover:bg-neutral-900 cursor-pointer";

  return (
    <div className="min-h-[calc(100vh-60px)] w-full flex-1 bg-white text-neutral-950 dark:bg-neutral-950 dark:text-neutral-50">
      {saveSuccessToast && (
        <div role="status" className="fixed bottom-6 right-6 z-50 flex items-center gap-2 rounded-lg bg-neutral-900 px-4 py-3 text-sm text-white shadow-lg dark:bg-white dark:text-black">
          <CheckCircle2 size={16} /> Profile updated
        </div>
      )}
      <main className="mx-auto max-w-7xl px-5 pb-16 sm:px-8">
        <header className="flex flex-wrap items-center justify-between gap-2 border-b border-neutral-200 py-5 dark:border-white/10">
          <button onClick={onBackToHome} className="flex cursor-pointer items-center gap-2 py-2 text-sm text-neutral-600 hover:underline dark:text-neutral-400">
            <ArrowLeft size={16} /> Back<span className="hidden sm:inline">to directory</span>
          </button>
          {profile && !loading && (
            <div className="flex gap-2">
              <button className={secondary} onClick={handleShare} aria-live="polite">
                {copiedLink ? <Check size={15} /> : <Share2 size={15} />}
                {copiedLink ? "Copied" : "Share"}
              </button>
              {isOwnProfile && (
                <button className={primary} onClick={openEditModal}>
                  <Edit3 size={15} /> Edit profile
                </button>
              )}
            </div>
          )}
        </header>
        {loading ? (
          <div role="status" className="flex items-center justify-center gap-3 py-24 text-sm">
            <Loader2 size={18} className="animate-spin" /> Loading profile…
          </div>
        ) : error || !profile ? (
          <div role="alert" className="py-24 text-center">
            <AlertCircle className="mx-auto mb-4" />
            <h1 className="text-2xl font-semibold tracking-tight">Profile unavailable</h1>
            <p className="mt-2 mb-6 text-sm text-neutral-500">{error}</p>
            {onExploreCatalog && <button className={primary} onClick={onExploreCatalog}>Explore directory</button>}
          </div>
        ) : (
          <div className="grid gap-9 py-8 lg:grid-cols-[18rem_minmax(0,1fr)] lg:gap-16 lg:py-12">
            <section className="min-w-0 [overflow-wrap:anywhere]">
              <div className="flex items-center gap-5 lg:flex-col lg:items-start">
                <div className="grid size-20 shrink-0 place-items-center overflow-hidden rounded-full bg-neutral-100 text-3xl font-semibold tracking-tight ring-1 ring-neutral-950/10 lg:size-32 lg:text-5xl dark:bg-neutral-900 dark:ring-white/10">
                  {profile.avatarUrl && !avatarFailed ? (
                    <img src={profile.avatarUrl} alt="" onError={() => setAvatarFailed(true)} className="size-full object-cover" />
                  ) : initials}
                </div>
                <div className="min-w-0">
                  <h1 className="text-3xl font-semibold tracking-[-0.045em] sm:text-4xl">{profile.displayName || cleanTargetHandle}</h1>
                  <button onClick={handleCopyHandle} title="Copy username" className="mt-2 flex max-w-full cursor-pointer items-center gap-2 font-mono text-sm text-neutral-500 hover:underline dark:text-neutral-400">
                    <span className="truncate">@{(profile.username || username).replace(/^@/, "")}</span>
                    {copiedHandle ? <Check size={14} /> : <Copy size={14} />}
                  </button>
                </div>
              </div>
              {role && <p className="mt-6 text-sm font-medium">{role}</p>}
              {profile.description && <p className="mt-2 text-sm leading-6 text-neutral-600 dark:text-neutral-400">{profile.description}</p>}
              {!!socialLinks.length && (
                <nav aria-label="Profile links" className="mt-6 flex flex-wrap gap-x-5 gap-y-3 border-t border-neutral-200 pt-5 lg:flex-col dark:border-white/10">
                  {socialLinks.map(({ name, url, icon: Icon }) => (
                    <a key={name} href={url} target="_blank" rel="noopener noreferrer" className="flex items-center gap-2 text-sm hover:underline">
                      <Icon className="size-4" /> {name} <ExternalLink size={13} className="text-neutral-500 lg:ml-auto" />
                    </a>
                  ))}
                </nav>
              )}
            </section>
            <section className="min-w-0">
              <nav aria-label="Profile sections" className="flex gap-4 overflow-x-auto border-b border-neutral-200 sm:gap-7 dark:border-white/10">
                {tabs.map(tab => (
                  <button key={tab.id} onClick={() => setActiveTab(tab.id)} aria-pressed={activeTab === tab.id}
                    className="flex cursor-pointer items-center gap-1.5 border-b-2 border-transparent pb-3 text-xs font-medium text-neutral-500 hover:text-neutral-900 aria-pressed:border-current aria-pressed:text-neutral-950 sm:text-sm dark:text-neutral-400 dark:hover:text-white dark:aria-pressed:text-white">
                    {tab.label}
                    {tab.entries && <span className="rounded-md bg-neutral-100 px-1.5 py-0.5 font-mono text-xs dark:bg-neutral-800">{tab.entries.length}</span>}
                  </button>
                ))}
              </nav>
              {activeTab === "about" ? (
                <div className="space-y-5 py-7 [overflow-wrap:anywhere]">
                  <h2 className="text-xl font-semibold tracking-tight">About {profile.displayName}</h2>
                  <p className="text-sm leading-6 text-neutral-600 dark:text-neutral-400">{profile.description || "No bio yet."}</p>
                  <h3 className="text-sm font-semibold">Focus areas</h3>
                  <div className="flex flex-wrap gap-2">
                    {profile.interests?.length ? profile.interests.map(tag => (
                      <span key={tag} className="rounded-lg bg-neutral-100 px-3 py-2 text-xs dark:bg-neutral-900">
                        {INTEREST_OPTIONS.find(option => option.id === tag)?.label ?? tag}
                      </span>
                    )) : <span className="text-sm text-neutral-500">No interests listed.</span>}
                  </div>
                </div>
              ) : entries.length ? (
                <div className="grid gap-4 pt-6 sm:grid-cols-2">
                  {entries.map(entry => (
                    <button key={entry.name} onClick={() => onViewEntry?.(entry)}
                      className="group flex min-w-0 cursor-pointer flex-col gap-3 rounded-xl border border-neutral-200 p-5 text-left transition-colors hover:border-neutral-400 dark:border-white/10 dark:hover:border-neutral-500">
                      <span className="flex w-full items-center justify-between gap-2 text-xs text-neutral-600 dark:text-neutral-400">
                        {entry.type}
                        {submissions ? (entry.approved ? "Approved" : "Under review") : <Bookmark size={14} fill="currentColor" />}
                      </span>
                      <span className="flex w-full items-center gap-2 font-semibold tracking-tight">
                        <EntryLogo entry={entry} size={22} /> <span className="truncate">{entry.name}</span>
                      </span>
                      <span className="line-clamp-3 text-sm leading-6 text-neutral-600 dark:text-neutral-400">{entry.description || entry.summary}</span>
                      <span className="mt-auto flex w-full items-center justify-between gap-2 border-t border-neutral-200 pt-3 text-xs dark:border-white/10">
                        <span className="truncate">{entry.org || "Community"}</span>
                        <ArrowLeft size={15} className="rotate-180 transition-transform group-hover:translate-x-1" />
                      </span>
                    </button>
                  ))}
                </div>
              ) : (
                <div className="py-16 text-center lg:py-24">
                  <EmptyIcon className="mx-auto mb-4 text-neutral-500" size={28} />
                  <h2 className="mb-5 text-xl font-semibold tracking-tight">{submissions ? "No submissions yet" : "No bookmarks yet"}</h2>
                  {onExploreCatalog && <button onClick={onExploreCatalog} className={primary}><Compass size={16} /> Explore directory</button>}
                </div>
              )}
            </section>
          </div>
        )}
      </main>

      {isEditing && (
        <div
          className="fixed inset-0 z-50 bg-black/75 backdrop-blur-md flex items-center justify-center p-4 overflow-y-auto animate-fade-in"
          onClick={(e) => {
            if (e.target === e.currentTarget) setIsEditing(false);
          }}
        >
          <div className="relative w-full max-w-lg rounded-2xl bg-white dark:bg-[#121212] border border-neutral-200/90 dark:border-white/[0.1] shadow-2xl overflow-hidden my-8">
            {/* Modal Header */}
            <div className="px-6 py-4 border-b border-neutral-200/80 dark:border-white/[0.08] bg-neutral-50/90 dark:bg-[#0a0a0a] flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-neutral-500/10 text-neutral-600 dark:text-neutral-400 border border-neutral-500/20 flex items-center justify-center">
                  <Edit3 size={15} />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-neutral-900 dark:text-white leading-tight">
                    Edit Builder Profile
                  </h3>
                  <p className="text-[11px] text-neutral-500 dark:text-neutral-400">
                    Update your public builder bio, role, and connected links
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setIsEditing(false)}
                className="w-8 h-8 rounded-lg flex items-center justify-center hover:bg-neutral-200/70 dark:hover:bg-white/10 text-neutral-500 hover:text-neutral-800 dark:hover:text-white transition-colors cursor-pointer"
                aria-label="Close modal"
              >
                <X size={16} />
              </button>
            </div>

            {/* Modal Form */}
            <form onSubmit={handleSaveProfile} className="p-6 space-y-4 max-h-[75vh] overflow-y-auto no-scrollbar">
              {/* Display Name */}
              <div className="space-y-1.5">
                <label className="block text-xs font-bold text-neutral-700 dark:text-neutral-300">
                  Display Name
                </label>
                <div className="relative flex items-center">
                  <div className="absolute left-3.5 text-neutral-400">
                    <User size={14} />
                  </div>
                  <input
                    type="text"
                    required
                    value={editName}
                    onChange={(e) => setEditName(e.target.value)}
                    maxLength={50}
                    placeholder="Your name or organization"
                    className="w-full pl-9 pr-3.5 py-2.5 rounded-lg text-xs border border-neutral-200 dark:border-white/[0.1] bg-white dark:bg-[#191919] text-neutral-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-neutral-500/30 focus:border-neutral-500/50 transition-all"
                  />
                </div>
              </div>

              {/* Username (Locked) */}
              <div className="space-y-1.5">
                <label className="block text-xs font-bold text-neutral-700 dark:text-neutral-300">
                  Username Handle
                </label>
                <div className="relative flex items-center">
                  <div className="absolute left-3.5 text-neutral-400">
                    <Lock size={14} />
                  </div>
                  <input
                    type="text"
                    disabled
                    readOnly
                    value={profile?.username || username}
                    className="w-full pl-9 pr-3.5 py-2.5 rounded-lg text-xs border border-neutral-200 dark:border-white/[0.06] bg-neutral-100 dark:bg-[#191919]/60 text-neutral-500 dark:text-neutral-400 cursor-not-allowed opacity-80"
                  />
                </div>
                <p className="text-[10px] text-neutral-400">Handle is verified and tied to your account</p>
              </div>

              {/* Primary Role */}
              <div className="space-y-1.5">
                <label className="block text-xs font-bold text-neutral-700 dark:text-neutral-300">
                  Primary Role
                </label>
                <select
                  value={editRole}
                  onChange={(e) => setEditRole(e.target.value as UserRole)}
                  className="w-full px-3.5 py-2.5 rounded-lg text-xs border border-neutral-200 dark:border-white/[0.1] bg-white dark:bg-[#191919] text-neutral-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-neutral-500/30 focus:border-neutral-500/50 transition-all"
                >
                  {ROLE_OPTIONS.map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.label}
                    </option>
                  ))}
                </select>
              </div>

              {/* Bio Description */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <label className="block text-xs font-bold text-neutral-700 dark:text-neutral-300">
                    Bio & Expertise
                  </label>
                  <span className={`text-[10px] tabular-nums font-semibold ${editBio.length > 140 ? "text-amber-500" : "text-neutral-400"}`}>
                    {editBio.length}/160
                  </span>
                </div>
                <textarea
                  rows={3}
                  value={editBio}
                  onChange={(e) => setEditBio(e.target.value)}
                  maxLength={160}
                  placeholder="Tell other builders about your background, models you train, or frameworks you build..."
                  className="w-full px-3.5 py-2.5 rounded-lg text-xs border border-neutral-200 dark:border-white/[0.1] bg-white dark:bg-[#191919] text-neutral-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-neutral-500/30 focus:border-neutral-500/50 resize-none transition-all"
                />
              </div>

              {/* Focus Areas / Interests */}
              <div className="space-y-1.5 pt-1">
                <label className="block text-xs font-bold text-neutral-700 dark:text-neutral-300">
                  Focus Areas & Technologies
                </label>
                <div className="flex flex-wrap gap-1.5">
                  {INTEREST_OPTIONS.map((opt) => {
                    const isSelected = editInterests.includes(opt.id);
                    return (
                      <button
                        type="button"
                        key={opt.id}
                        aria-pressed={isSelected}
                        onClick={() => toggleEditInterest(opt.id)}
                        className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-all cursor-pointer ${
                          isSelected
                            ? "bg-neutral-950 text-white border-neutral-950 dark:bg-white dark:text-black font-semibold"
                            : "border-neutral-200/80 dark:border-white/[0.08] bg-neutral-50 dark:bg-[#191919] text-neutral-700 dark:text-neutral-300 hover:border-neutral-500/40"
                        }`}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Profile links */}
              <div className="space-y-2.5 pt-2 border-t border-neutral-200/80 dark:border-white/[0.08]">
                <span className="block text-xs font-bold text-neutral-700 dark:text-neutral-300">
                  Profile links
                </span>

                {/* GitHub */}
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-lg bg-neutral-900 dark:bg-[#191919] border border-neutral-800 dark:border-white/10 text-white flex items-center justify-center shrink-0">
                    <GithubLogo className="w-4 h-4" />
                  </div>
                  <input
                    type="url"
                    value={editGithub}
                    onChange={(e) => setEditGithub(e.target.value)}
                    placeholder="https://github.com/your-username"
                    className="min-w-0 flex-1 px-3 py-2 rounded-lg text-xs border border-neutral-200 dark:border-white/[0.1] bg-white dark:bg-[#191919] text-neutral-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-neutral-500/30 focus:border-neutral-500/50 transition-all"
                  />
                </div>

                {/* LinkedIn */}
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-lg bg-[#404040] text-white flex items-center justify-center shrink-0">
                    <LinkedinLogo className="w-4 h-4" />
                  </div>
                  <input
                    type="url"
                    value={editLinkedin}
                    onChange={(e) => setEditLinkedin(e.target.value)}
                    placeholder="https://linkedin.com/in/your-profile"
                    className="min-w-0 flex-1 px-3 py-2 rounded-lg text-xs border border-neutral-200 dark:border-white/[0.1] bg-white dark:bg-[#191919] text-neutral-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-neutral-500/30 focus:border-neutral-500/50 transition-all"
                  />
                </div>

                {/* Portfolio Website */}
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-lg bg-neutral-600 text-white flex items-center justify-center shrink-0">
                    <Globe size={15} />
                  </div>
                  <input
                    type="url"
                    value={editPortfolio}
                    onChange={(e) => setEditPortfolio(e.target.value)}
                    placeholder="https://yourportfolio.dev"
                    className="min-w-0 flex-1 px-3 py-2 rounded-lg text-xs border border-neutral-200 dark:border-white/[0.1] bg-white dark:bg-[#191919] text-neutral-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-neutral-500/30 focus:border-neutral-500/50 transition-all"
                  />
                </div>

                {/* Dev.to */}
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-lg bg-neutral-800 dark:bg-[#191919] border border-neutral-700 dark:border-white/10 text-white flex items-center justify-center shrink-0">
                    <DevToLogo className="w-4 h-4" />
                  </div>
                  <input
                    type="url"
                    value={editDevto}
                    onChange={(e) => setEditDevto(e.target.value)}
                    placeholder="https://dev.to/your-username"
                    className="min-w-0 flex-1 px-3 py-2 rounded-lg text-xs border border-neutral-200 dark:border-white/[0.1] bg-white dark:bg-[#191919] text-neutral-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-neutral-500/30 focus:border-neutral-500/50 transition-all"
                  />
                </div>

                {/* Medium */}
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-lg bg-neutral-900 dark:bg-[#191919] border border-neutral-800 dark:border-white/10 text-white flex items-center justify-center shrink-0">
                    <MediumLogo className="w-4 h-4" />
                  </div>
                  <input
                    type="url"
                    value={editMedium}
                    onChange={(e) => setEditMedium(e.target.value)}
                    placeholder="https://medium.com/@your-username"
                    className="min-w-0 flex-1 px-3 py-2 rounded-lg text-xs border border-neutral-200 dark:border-white/[0.1] bg-white dark:bg-[#191919] text-neutral-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-neutral-500/30 focus:border-neutral-500/50 transition-all"
                  />
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex items-center justify-end gap-2.5 pt-4 border-t border-neutral-200/80 dark:border-white/[0.08]">
                <button
                  type="button"
                  onClick={() => setIsEditing(false)}
                  className="px-4 py-2 rounded-lg text-xs font-semibold border border-neutral-200/80 dark:border-white/[0.08] bg-white dark:bg-[#191919] hover:bg-neutral-100 dark:hover:bg-white/[0.06] text-neutral-700 dark:text-neutral-300 transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSaving || !editName.trim()}
                  className="inline-flex items-center gap-1.5 px-5 py-2 rounded-lg text-xs font-semibold bg-neutral-950 hover:bg-neutral-800 dark:bg-white dark:text-black disabled:opacity-50 text-white transition-all cursor-pointer"
                >
                  {isSaving ? <Loader2 size={13} className="animate-spin" /> : <Check size={13} />}
                  <span>{isSaving ? "Saving..." : "Save Changes"}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

import React, { useEffect, useMemo, useState } from "react";
import {
  ChevronLeft,
  ChevronRight,
  Link2,
  Check,
  LogOut,
  Moon,
  Sun,
  Monitor,
  SlidersHorizontal,
  User,
  Bookmark,
  Shield,
  GraduationCap,
  Brain,
  Code2,
  Cpu,
  Briefcase,
  Sparkles,
  HelpCircle,
  Globe,
  Lock,
  ChevronDown,
  ChevronUp,
  ArrowUpRight,
  X,
  Clock,
  ShieldAlert,
} from "lucide-react";
import { useAuth } from "./AuthContext";
import { shareUrlForProfile } from "../lib/entryUrl";
import {
  onboardingOptions,
  parseProfileMeta,
  type OnboardingInterest,
  type OnboardingProfile,
  type ReferralSource,
  type UserRole,
} from "../lib/onboarding";
import { useTheme } from "../lib/theme";
import { getOAuthAvatarUrl, isAdminUser } from "../lib/supabase";
import { navigateTo } from "../lib/router";
import { AccountDeletionModal } from "./AccountDeletionModal";

// Custom SVG Logos for platforms not in standard Lucide version
const GithubLogo = ({ className }: { className?: string }) => (
  <svg className={className || "w-3.5 h-3.5"} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M15 22v-4a4.8 4.8 0 0 0-1-3.5c3 0 6-2 6-5.5.08-1.25-.27-2.48-1-3.5.28-1.15.28-2.35 0-3.5 0 0-1 0-3 1.5-2.64-.5-5.36-.5-8 0C6 2 5 2 5 2c-.3 1.15-.3 2.35 0 3.5A5.403 5.403 0 0 0 4 9c0 3.5 3 5.5 6 5.5-.39.49-.68 1.05-.85 1.65-.17.6-.22 1.23-.15 1.85v4" />
    <path d="M9 18c-4.51 2-5-2-7-2" />
  </svg>
);

const LinkedinLogo = ({ className }: { className?: string }) => (
  <svg className={className || "w-3.5 h-3.5"} viewBox="0 0 24 24" fill="currentColor">
    <path d="M19 0h-14c-2.761 0-5 2.239-5 5v14c0 2.761 2.239 5 5 5h14c2.762 0 5-2.239 5-5v-14c0-2.761-2.238-5-5-5zm-11 19h-3v-11h3v11zm-1.5-12.268c-.966 0-1.75-.79-1.75-1.764s.784-1.764 1.75-1.764 1.75.79 1.75 1.764-.783 1.764-1.75 1.764zm13.5 12.268h-3v-5.604c0-3.368-4-3.113-4 0v5.604h-3v-11h3v1.765c1.396-2.586 7-2.777 7 2.476v6.759z"/>
  </svg>
);

const MediumLogo = ({ className }: { className?: string }) => (
  <svg className={className || "w-3.5 h-3.5"} viewBox="0 0 24 24" fill="currentColor">
    <path d="M13.54 12a6.8 6.8 0 0 1-6.77 6.82A6.8 6.8 0 0 1 0 12a6.8 6.8 0 0 1 6.77-6.82A6.8 6.8 0 0 1 13.54 12zm7.42 0c0 3.54-1.51 6.42-3.38 6.42-1.87 0-3.39-2.88-3.39-6.42s1.52-6.42 3.39-6.42 3.38 2.88 3.38 6.42zm3.04 0c0 3.24-.32 5.87-.71 5.87s-.72-2.63-.72-5.87.32-5.87.72-5.87.71 2.63.71 5.87z"/>
  </svg>
);

const DevToLogo = ({ className }: { className?: string }) => (
  <svg className={className || "w-3.5 h-3.5"} viewBox="0 0 448 512" fill="currentColor">
    <path d="M120.12 208.29c-3.88-2.9-7.77-4.35-11.65-4.35H91.03v104.47h17.45c3.88 0 7.77-1.45 11.65-4.35 3.88-2.9 5.82-7.25 5.82-13.06v-69.65c-.01-5.8-1.96-10.16-5.83-13.06zM304.14 0H43.86C19.63 0 0 19.63 0 43.86v424.28C0 492.37 19.63 512 43.86 512h360.28c24.23 0 43.86-19.63 43.86-43.86V43.86C448 19.63 428.37 0 304.14 0zM151.05 311.77c0 12.18-4.85 21.78-14.55 28.8-9.7 7.03-22.66 10.54-38.89 10.54H62.22V175.12h35.39c16.23 0 29.19 3.51 38.89 10.54 9.7 7.03 14.55 16.62 14.55 28.8v97.31zm102.3-120.87h-64.44v45.48h51.38v28.29h-51.38v46.12h64.44v28.31H158.46V162.5h94.89v28.4zm102.3 124.36c0 18.28-5.97 32.5-17.9 42.66-11.93 10.16-28.31 15.24-49.13 15.24-20.82 0-37.2-5.08-49.13-15.24-11.93-10.16-17.9-24.38-17.9-42.66v-96.1h32.93v95.82c0 9.57 2.74 16.8 8.22 21.68 5.48 4.88 13.78 7.32 24.89 7.32s19.41-2.44 24.89-7.32c5.48-4.88 8.22-12.11 8.22-21.68v-95.82h32.93v96.1z"/>
  </svg>
);



// Premium Role Details for Visual Grid
const ROLE_DETAILS: Record<
  UserRole,
  {
    label: string;
    description: string;
    icon: React.ComponentType<{ size?: number; className?: string }>;
    color: string;
  }
> = {
  student: {
    label: "Student / Learner",
    description: "Tackling courses, looking for tutorials and foundational tools.",
    icon: GraduationCap,
    color: "indigo",
  },
  researcher: {
    label: "Researcher / Academic",
    description: "Analyzing SOTA models, datasets, and writing academic papers.",
    icon: Brain,
    color: "purple",
  },
  developer: {
    label: "Software Developer",
    description: "Building apps, integrating APIs, and shipping code quickly.",
    icon: Code2,
    color: "sky",
  },
  ml_engineer: {
    label: "ML Engineer",
    description: "Training, deploying, and scaling machine learning models in production.",
    icon: Cpu,
    color: "teal",
  },
  product: {
    label: "Product / Business",
    description: "Managing AI products, looking for market trends and integrations.",
    icon: Briefcase,
    color: "amber",
  },
  hobbyist: {
    label: "Hobbyist / Explorer",
    description: "Curious about cool new AI tools, art generation, and side projects.",
    icon: Sparkles,
    color: "pink",
  },
  other: {
    label: "Other",
    description: "Just curious and excited to explore what's happening in AI.",
    icon: HelpCircle,
    color: "neutral",
  },
};

interface UserProfileMenuProps {
  onboardingProfile: OnboardingProfile | null;
  onSave?: (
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
  ) => Promise<void>;
  onViewProfile?: (username: string) => void;
  onViewSaved?: () => void;
  onEditPreferences?: (section?: "profile" | "preferences") => void;
  onClose?: () => void;
  onViewAdminDashboard?: () => void;
  onRequestDeletion?: () => void;
}

export const UserProfileMenu: React.FC<UserProfileMenuProps> = ({
  onboardingProfile,
  onSave,
  onViewProfile,
  onViewSaved,
  onClose,
  onViewAdminDashboard,
  onRequestDeletion,
}) => {
  const { theme, setTheme } = useTheme();
  const { user, signOut } = useAuth();

  const [currentView, setCurrentView] = useState<"main" | "profile" | "preferences">("main");
  const [linkCopied, setLinkCopied] = useState(false);
  const [saving, setSaving] = useState<"profile" | "preferences" | null>(null);

  const parsedMeta = useMemo(
    () => parseProfileMeta(onboardingProfile?.referralSource),
    [onboardingProfile?.referralSource],
  );

  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [github, setGithub] = useState("");
  const [linkedin, setLinkedin] = useState("");
  const [medium, setMedium] = useState("");
  const [devto, setDevto] = useState("");
  const [portfolio, setPortfolio] = useState("");
  const [role, setRole] = useState<UserRole | null>(null);
  const [interests, setInterests] = useState<OnboardingInterest[]>([]);

  const username = parsedMeta?.username || (user?.user_metadata?.username as string) || "";
  const email = user?.email || "";
  const avatarUrl = parsedMeta?.avatarUrl || getOAuthAvatarUrl(user);
  const firstName = parsedMeta?.displayName || (user?.user_metadata?.firstName as string) || "";
  const displayName = firstName || email.split("@")[0] || "User";
  const initials = displayName
    ? (displayName.split(/\s+/).map((n: string) => n[0]).slice(0, 2).join("")).toUpperCase()
    : (email ? email[0] : "U").toUpperCase();

  const [socialsExpanded, setSocialsExpanded] = useState(false);
  const [showDeletionModal, setShowDeletionModal] = useState(false);
  const metaRecord = parsedMeta as { deletionRequested?: boolean; deletion_requested?: boolean } | null;
  const userMetaRecord = user?.user_metadata as { deletionRequested?: boolean } | undefined;
  const derivedDeletionRequested = Boolean(
    metaRecord?.deletionRequested ||
    metaRecord?.deletion_requested ||
    userMetaRecord?.deletionRequested
  );
  const [localDeletionRequested, setLocalDeletionRequested] = useState<boolean | null>(null);
  const deletionRequested = localDeletionRequested ?? derivedDeletionRequested;

  const [deletionFeedback, setDeletionFeedback] = useState<{
    type: "success" | "error" | "info";
    message: string;
  } | null>(null);

  const wrapperCls = (readOnly: boolean) =>
    `relative flex items-center rounded-md border transition-colors w-full ${
      readOnly
        ? "bg-neutral-50 dark:bg-white/[0.03] border-neutral-200 dark:border-white/[0.08] opacity-75"
        : "bg-white dark:bg-[#121212] border-neutral-300 dark:border-white/15 hover:border-neutral-400 dark:hover:border-white/25 focus-within:border-indigo-500 focus-within:ring-2 focus-within:ring-indigo-500/15"
    }`;

  const dividerCls = "border-r border-neutral-200 dark:border-white/[0.08] text-neutral-500 dark:text-neutral-400";

  const innerInputCls =
    "w-full bg-transparent px-3 py-2 text-xs font-normal outline-none border-none focus:ring-0 focus:outline-none text-neutral-950 dark:text-white placeholder:text-neutral-400 dark:placeholder:text-neutral-500";

  const innerTextareaCls =
    "w-full bg-transparent px-3 py-2 text-xs font-normal outline-none border-none focus:ring-0 focus:outline-none resize-none text-neutral-950 dark:text-white placeholder:text-neutral-400 dark:placeholder:text-neutral-500";

  const renderInputWrapper = (
    icon: React.ComponentType<{ size?: number; className?: string }>,
    label: string,
    children: React.ReactNode,
    readOnly = false,
    extraHeader?: React.ReactNode
  ) => {
    const Icon = icon;
    return (
      <div className="flex flex-col gap-1.5 w-full">
        <div className="flex items-center justify-between">
          <label className="block text-[11px] font-medium text-neutral-700 dark:text-neutral-300">{label}</label>
          {extraHeader}
        </div>
        <div className={wrapperCls(readOnly)}>
          <div className={`pl-2.5 pr-2 py-2 flex items-center justify-center self-stretch ${dividerCls}`}>
            <Icon size={13} className="shrink-0" />
          </div>
          <div className="flex-1 flex items-center min-w-0">
            {children}
          </div>
        </div>
      </div>
    );
  };

  useEffect(() => {
    const meta = user?.user_metadata;
    setName(parsedMeta?.displayName || (meta?.firstName as string) || "");
    setDescription(parsedMeta?.description || (meta?.description as string) || "");
    setGithub(parsedMeta?.github || (meta?.github as string) || "");
    setLinkedin(parsedMeta?.linkedin || (meta?.linkedin as string) || "");
    setMedium(parsedMeta?.medium || (meta?.medium as string) || "");
    setDevto(parsedMeta?.devto || (meta?.devto as string) || "");
    setPortfolio(parsedMeta?.portfolio || (meta?.portfolio as string) || "");
    setRole(onboardingProfile?.role ?? null);
    setInterests(onboardingProfile?.interests ?? []);
  }, [user, parsedMeta, onboardingProfile]);

  const handleCopyLink = () => {
    if (!username) return;
    navigator.clipboard.writeText(shareUrlForProfile(username));
    setLinkCopied(true);
    setTimeout(() => setLinkCopied(false), 2000);
  };

  const buildProfilePayload = (): OnboardingProfile | null => {
    const baseRole = role ?? onboardingProfile?.role;
    if (!baseRole || !onboardingProfile) return null;

    let source: ReferralSource = "other";
    try {
      const parsed = JSON.parse(onboardingProfile.referralSource);
      source = (parsed?.source as ReferralSource) || "other";
    } catch {
      if (onboardingProfile.referralSource) {
        source = onboardingProfile.referralSource as ReferralSource;
      }
    }

    return {
      interests: interests.length > 0 ? interests : onboardingProfile.interests,
      role: baseRole,
      referralSource: JSON.stringify({
        source,
        displayName: name.trim(),
        username,
        description: description.trim(),
        github: github.trim(),
        linkedin: linkedin.trim(),
        medium: medium.trim(),
        devto: devto.trim(),
        portfolio: portfolio.trim(),
        avatarUrl: avatarUrl || undefined,
      }),
      completedAt: new Date().toISOString(),
    };
  };

  const profileMeta = () => ({
    displayName: name.trim(),
    username,
    description: description.trim(),
    github: github.trim(),
    linkedin: linkedin.trim(),
    medium: medium.trim(),
    devto: devto.trim(),
    portfolio: portfolio.trim(),
    avatarUrl: avatarUrl || undefined,
  });

  const saveProfile = async () => {
    if (!onSave) return;
    const profile = buildProfilePayload();
    if (!profile || !name.trim()) return;
    setSaving("profile");
    try {
      await onSave(profile, profileMeta());
      setCurrentView("main");
    } finally {
      setSaving(null);
    }
  };

  const savePreferences = async () => {
    if (!onSave) return;
    const profile = buildProfilePayload();
    if (!profile || !role) return;
    setSaving("preferences");
    try {
      await onSave({ ...profile, role, interests }, profileMeta());
      setCurrentView("main");
    } finally {
      setSaving(null);
    }
  };

  const toggleInterest = (id: OnboardingInterest) => {
    setInterests((prev) =>
      prev.includes(id) ? prev.filter((i) => i !== id) : [...prev, id],
    );
  };

  const menuItemCls =
    "group w-full flex items-center gap-2.5 px-2.5 py-2 rounded-md text-[13px] font-medium text-left cursor-pointer transition-colors text-neutral-700 dark:text-neutral-300 hover:text-neutral-950 dark:hover:text-white hover:bg-neutral-100 dark:hover:bg-white/[0.06]";

  const menuIconCls =
    "text-neutral-500 dark:text-neutral-400 group-hover:text-neutral-950 dark:group-hover:text-white transition-colors shrink-0";

  const primaryBtnCls =
    "w-full py-2 px-3 rounded-md text-xs font-semibold cursor-pointer transition-colors disabled:opacity-40 disabled:cursor-not-allowed bg-neutral-950 hover:bg-neutral-800 text-white dark:bg-white dark:hover:bg-neutral-200 dark:text-neutral-950";

  const themeLabel =
    theme === "amoled" ? "Dark" : theme === "light" ? "Light" : "System";

  // ---------------------------------------------------------------------------
  // Profile View
  // ---------------------------------------------------------------------------
  if (currentView === "profile") {
    const charCounter = (
      <span
        className={`text-[11px] font-mono tabular-nums ${
          description.length > 140
            ? "text-amber-600 dark:text-amber-400"
            : "text-neutral-500 dark:text-neutral-400"
        }`}
      >
        {description.length}/160
      </span>
    );

    const socialConfigs = [
      {
        id: "github",
        name: "GitHub",
        placeholder: "https://github.com/username",
        value: github,
        onChange: setGithub,
        icon: GithubLogo,
      },
      {
        id: "linkedin",
        name: "LinkedIn",
        placeholder: "https://linkedin.com/in/username",
        value: linkedin,
        onChange: setLinkedin,
        icon: LinkedinLogo,
      },
      {
        id: "medium",
        name: "Medium",
        placeholder: "https://medium.com/@username",
        value: medium,
        onChange: setMedium,
        icon: MediumLogo,
      },
      {
        id: "devto",
        name: "Dev.to",
        placeholder: "https://dev.to/username",
        value: devto,
        onChange: setDevto,
        icon: DevToLogo,
      },
      {
        id: "portfolio",
        name: "Portfolio",
        placeholder: "https://yourwebsite.com",
        value: portfolio,
        onChange: setPortfolio,
        icon: Globe,
      },
    ];

    const connectedSocialsCount = socialConfigs.filter((s) => Boolean(s.value?.trim())).length;

    return (
      <div className="flex flex-col text-left">
        {/* Header */}
        <div className="flex items-center gap-2 px-3 py-2.5 border-b border-neutral-200 dark:border-white/[0.08]">
          <button
            type="button"
            onClick={() => setCurrentView("main")}
            className="w-7 h-7 rounded-md flex items-center justify-center text-neutral-600 dark:text-neutral-400 hover:text-neutral-950 dark:hover:text-white hover:bg-neutral-100 dark:hover:bg-white/[0.06] transition-colors cursor-pointer shrink-0"
            aria-label="Back to account menu"
          >
            <ChevronLeft size={16} />
          </button>
          <div className="min-w-0">
            <h3 className="text-sm font-semibold tracking-[-0.02em] text-neutral-950 dark:text-white leading-tight">
              Edit profile
            </h3>
          </div>
        </div>

        {/* Body */}
        <div className="px-3.5 py-3.5 space-y-4 max-h-[min(66dvh,470px)] overflow-y-auto no-scrollbar">
          {/* Profile Photo (Read-Only - Synced with OAuth provider) */}
          <div className="p-3 rounded-lg border border-neutral-200 dark:border-white/10 bg-neutral-50 dark:bg-[#191919] flex items-center gap-3">
            <div className="relative shrink-0 w-11 h-11 rounded-full overflow-hidden border border-neutral-200 dark:border-white/15">
              {avatarUrl ? (
                <img
                  src={avatarUrl}
                  alt={displayName}
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center font-semibold text-sm bg-neutral-950 text-white dark:bg-white dark:text-neutral-950">
                  {initials}
                </div>
              )}
            </div>

            <div className="flex flex-col min-w-0">
              <div className="flex items-center gap-1.5 flex-wrap">
                <span className="text-xs font-semibold text-neutral-950 dark:text-white">
                  Profile photo
                </span>
                <span className="text-[10px] font-mono px-1.5 py-0.5 rounded border border-neutral-200 dark:border-white/10 bg-white dark:bg-[#121212] text-neutral-600 dark:text-neutral-400">
                  {avatarUrl ? "OAuth" : "Initials"}
                </span>
              </div>
              <p className="text-[11px] leading-snug mt-0.5 text-neutral-500 dark:text-neutral-400">
                {avatarUrl
                  ? "Synced automatically from your linked account."
                  : "Shown when signed in without a linked photo."}
              </p>
            </div>
          </div>

          {/* Form Fields */}
          <div className="space-y-3">
            {renderInputWrapper(User, "Name", (
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className={innerInputCls}
                maxLength={50}
                placeholder="Your name"
              />
            ))}

            {renderInputWrapper(Lock, "Username (read-only)", (
              <input
                type="text"
                value={username}
                readOnly
                disabled
                className={`${innerInputCls} opacity-60 cursor-not-allowed font-mono`}
              />
            ), true)}

            {renderInputWrapper(Sparkles, "Bio", (
              <textarea
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                rows={2}
                maxLength={160}
                className={innerTextareaCls}
                placeholder="Tell other builders about yourself..."
              />
            ), false, charCounter)}
          </div>

          {/* Social Profiles Accordion */}
          <div className="rounded-lg border border-neutral-200 dark:border-white/10 bg-neutral-50/70 dark:bg-[#191919] overflow-hidden">
            <button
              type="button"
              onClick={() => setSocialsExpanded(!socialsExpanded)}
              aria-expanded={socialsExpanded}
              className="w-full flex items-center justify-between gap-2 p-2.5 text-left cursor-pointer hover:bg-neutral-100/80 dark:hover:bg-white/[0.04] transition-colors"
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-7 h-7 rounded-md border border-neutral-200 dark:border-white/10 bg-white dark:bg-[#121212] text-neutral-700 dark:text-neutral-300 flex items-center justify-center shrink-0">
                  <Link2 size={13} />
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <span className="text-xs font-semibold text-neutral-950 dark:text-white truncate">
                      Links on the web
                    </span>
                    {connectedSocialsCount > 0 ? (
                      <span className="text-[10px] font-mono px-1.5 py-0.5 rounded border border-emerald-500/25 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 tabular-nums shrink-0">
                        {connectedSocialsCount} linked
                      </span>
                    ) : (
                      <span className="text-[10px] font-mono px-1.5 py-0.5 rounded border border-neutral-200 dark:border-white/10 bg-white dark:bg-[#121212] text-neutral-500 dark:text-neutral-400 shrink-0">
                        Optional
                      </span>
                    )}
                  </div>
                  <p className="text-[11px] text-neutral-500 dark:text-neutral-400 truncate mt-0.5">
                    GitHub, LinkedIn, Medium, Dev.to &amp; site
                  </p>
                </div>
              </div>
              <span className="text-neutral-500 dark:text-neutral-400 shrink-0 pr-0.5">
                {socialsExpanded ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
              </span>
            </button>

            {socialsExpanded && (
              <div className="p-2.5 border-t border-neutral-200 dark:border-white/[0.08] space-y-2.5 bg-white dark:bg-[#121212]">
                {socialConfigs.map((soc) => {
                  const Icon = soc.icon;
                  const hasVal = Boolean(soc.value?.trim());
                  return (
                    <div key={soc.id} className="space-y-1">
                      <div className="flex items-center justify-between text-[11px] px-0.5">
                        <span className="font-medium text-neutral-700 dark:text-neutral-300">
                          {soc.name}
                        </span>
                        {hasVal && (
                          <a
                            href={soc.value.startsWith("http") ? soc.value : `https://${soc.value}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-0.5 text-neutral-600 dark:text-neutral-400 hover:text-neutral-950 dark:hover:text-white hover:underline underline-offset-2"
                            title={`Open ${soc.name} profile in new tab`}
                          >
                            <span>Open</span>
                            <ArrowUpRight size={11} />
                          </a>
                        )}
                      </div>
                      <div className="flex items-center gap-2 rounded-md border border-neutral-300 dark:border-white/15 bg-white dark:bg-[#121212] px-2 py-1.5 focus-within:border-indigo-500 focus-within:ring-2 focus-within:ring-indigo-500/15 transition-colors">
                        <div className="w-5 h-5 rounded border border-neutral-200 dark:border-white/10 bg-neutral-50 dark:bg-[#191919] text-neutral-700 dark:text-neutral-300 flex items-center justify-center shrink-0">
                          <Icon className="w-3 h-3" />
                        </div>
                        <input
                          type="url"
                          value={soc.value}
                          onChange={(e) => soc.onChange(e.target.value)}
                          placeholder={soc.placeholder}
                          className="flex-1 min-w-0 bg-transparent border-none outline-none text-xs font-normal text-neutral-950 dark:text-white placeholder:text-neutral-400 dark:placeholder:text-neutral-500 focus:ring-0 p-0"
                        />
                        {hasVal && (
                          <button
                            type="button"
                            onClick={() => soc.onChange("")}
                            className="p-0.5 rounded text-neutral-400 hover:text-neutral-950 dark:hover:text-white cursor-pointer"
                            aria-label={`Clear ${soc.name}`}
                            title="Clear input"
                          >
                            <X size={12} />
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* Footer Action */}
        <div className="px-3.5 py-3 border-t border-neutral-200 dark:border-white/[0.08]">
          <button
            type="button"
            onClick={() => void saveProfile()}
            disabled={saving === "profile" || !name.trim()}
            className={primaryBtnCls}
          >
            {saving === "profile" ? "Saving profile…" : "Save changes"}
          </button>
        </div>
      </div>
    );
  }

  // ---------------------------------------------------------------------------
  // Preferences View
  // ---------------------------------------------------------------------------
  if (currentView === "preferences") {
    return (
      <div className="flex flex-col text-left">
        {/* Header */}
        <div className="flex items-center gap-2 px-3 py-2.5 border-b border-neutral-200 dark:border-white/[0.08]">
          <button
            type="button"
            onClick={() => setCurrentView("main")}
            className="w-7 h-7 rounded-md flex items-center justify-center text-neutral-600 dark:text-neutral-400 hover:text-neutral-950 dark:hover:text-white hover:bg-neutral-100 dark:hover:bg-white/[0.06] transition-colors cursor-pointer shrink-0"
            aria-label="Back to account menu"
          >
            <ChevronLeft size={16} />
          </button>
          <div className="min-w-0">
            <h3 className="text-sm font-semibold tracking-[-0.02em] text-neutral-950 dark:text-white leading-tight">
              Feed preferences
            </h3>
            <p className="text-[11px] text-neutral-500 dark:text-neutral-400 truncate">
              Personalize recommendations &amp; topics
            </p>
          </div>
        </div>

        {/* Body */}
        <div className="px-3.5 py-3.5 space-y-4 max-h-[min(64dvh,450px)] overflow-y-auto no-scrollbar">
          {/* Role Selector */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label className="text-[11px] font-medium text-neutral-700 dark:text-neutral-300">
                Primary persona
              </label>
              <span className="text-[11px] font-mono text-neutral-500 dark:text-neutral-400">
                Single select
              </span>
            </div>
            <div className="grid grid-cols-1 gap-1.5 max-h-[205px] overflow-y-auto pr-0.5 no-scrollbar">
              {Object.entries(ROLE_DETAILS).map(([roleId, details]) => {
                const isSelected = role === roleId;
                const RoleIcon = details.icon;

                return (
                  <button
                    key={roleId}
                    type="button"
                    onClick={() => setRole(roleId as UserRole)}
                    aria-pressed={isSelected}
                    className={`flex items-start gap-2.5 p-2.5 rounded-lg border text-left cursor-pointer transition-colors ${
                      isSelected
                        ? "border-neutral-950 dark:border-white bg-neutral-50 dark:bg-[#191919]"
                        : "border-neutral-200 dark:border-white/10 bg-white dark:bg-[#121212] hover:border-neutral-300 dark:hover:border-white/20 hover:bg-neutral-50/60 dark:hover:bg-white/[0.04]"
                    }`}
                  >
                    <div
                      className={`w-7 h-7 rounded-md flex items-center justify-center shrink-0 transition-colors ${
                        isSelected
                          ? "bg-neutral-950 text-white dark:bg-white dark:text-neutral-950"
                          : "bg-neutral-100 dark:bg-white/[0.06] text-neutral-600 dark:text-neutral-400"
                      }`}
                    >
                      <RoleIcon size={14} />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-xs font-semibold text-neutral-950 dark:text-white truncate">
                          {details.label}
                        </p>
                        <div
                          className={`w-3.5 h-3.5 rounded-full border flex items-center justify-center shrink-0 ${
                            isSelected
                              ? "border-neutral-950 dark:border-white"
                              : "border-neutral-300 dark:border-neutral-600"
                          }`}
                        >
                          {isSelected && (
                            <div className="w-2 h-2 rounded-full bg-neutral-950 dark:bg-white" />
                          )}
                        </div>
                      </div>
                      <p className="text-[11px] leading-snug text-neutral-500 dark:text-neutral-400 mt-0.5">
                        {details.description}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Focus Area Chips */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <p className="text-[11px] font-medium text-neutral-700 dark:text-neutral-300">
                Focus areas &amp; topics
              </p>
              <span className="text-[11px] font-mono tabular-nums text-neutral-500 dark:text-neutral-400">
                {interests.length} selected
              </span>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {onboardingOptions.interests.map((item) => {
                const selected = interests.includes(item.id);
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => toggleInterest(item.id)}
                    aria-pressed={selected}
                    className={`text-[11px] font-medium px-2.5 py-1 rounded-md border transition-colors cursor-pointer inline-flex items-center gap-1 ${
                      selected
                        ? "bg-neutral-950 text-white border-neutral-950 dark:bg-white dark:text-neutral-950 dark:border-white"
                        : "bg-white dark:bg-[#121212] text-neutral-700 dark:text-neutral-300 border-neutral-200 dark:border-white/10 hover:border-neutral-400 dark:hover:border-white/25 hover:text-neutral-950 dark:hover:text-white"
                    }`}
                  >
                    {selected && <Check size={11} className="stroke-[2.5]" />}
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Footer Action */}
        <div className="px-3.5 py-3 border-t border-neutral-200 dark:border-white/[0.08]">
          <button
            type="button"
            onClick={() => void savePreferences()}
            disabled={saving === "preferences" || !role}
            className={primaryBtnCls}
          >
            {saving === "preferences" ? "Saving preferences…" : "Save preferences"}
          </button>
        </div>
      </div>
    );
  }

  // ---------------------------------------------------------------------------
  // Main View
  // ---------------------------------------------------------------------------
  return (
    <div className="flex flex-col text-left">
      {/* Status Feedback Banner */}
      {deletionFeedback && (
        <div
          className={`mx-3 mt-3 p-2.5 rounded-md border text-xs flex items-center justify-between gap-2 animate-[fadeIn_0.15s_ease-out] ${
            deletionFeedback.type === "success"
              ? "bg-emerald-500/10 border-emerald-500/25 text-emerald-700 dark:text-emerald-300"
              : deletionFeedback.type === "error"
              ? "bg-rose-500/10 border-rose-500/25 text-rose-600 dark:text-rose-400"
              : "bg-neutral-100 dark:bg-white/[0.05] border-neutral-200 dark:border-white/10 text-neutral-700 dark:text-neutral-300"
          }`}
        >
          <div className="flex items-center gap-2 min-w-0">
            <ShieldAlert size={14} className="shrink-0" />
            <span className="truncate">{deletionFeedback.message}</span>
          </div>
          <button
            type="button"
            onClick={() => setDeletionFeedback(null)}
            className="p-0.5 hover:opacity-70 cursor-pointer shrink-0"
            aria-label="Dismiss message"
          >
            <X size={12} />
          </button>
        </div>
      )}

      {/* Account Header */}
      <div className="px-4 pt-4 pb-3.5 border-b border-neutral-200 dark:border-white/[0.08]">
        <div className="flex items-center gap-3">
          <div className="relative shrink-0">
            <div className="w-11 h-11 rounded-full overflow-hidden border border-neutral-200 dark:border-white/15 bg-neutral-100 dark:bg-[#191919]">
              {avatarUrl ? (
                <img src={avatarUrl} alt="" className="w-full h-full object-cover" />
              ) : (
                <div className="w-full h-full flex items-center justify-center font-semibold text-sm bg-neutral-950 text-white dark:bg-white dark:text-neutral-950">
                  {initials}
                </div>
              )}
            </div>
            <span
              className="absolute -bottom-0.5 -right-0.5 w-3 h-3 rounded-full bg-emerald-500 border-2 border-white dark:border-[#121212]"
              title="Active"
            />
          </div>

          <div className="min-w-0 flex-1">
            <p className="text-sm font-semibold tracking-[-0.02em] text-neutral-950 dark:text-white truncate leading-snug">
              {displayName}
            </p>
            {username && (
              <p className="text-xs font-mono text-neutral-500 dark:text-neutral-400 truncate leading-snug">
                {username}
              </p>
            )}
            <p className="text-[11px] text-neutral-500 dark:text-neutral-400 truncate leading-snug mt-0.5">
              {email}
            </p>
          </div>
        </div>

        {deletionRequested && (
          <button
            type="button"
            onClick={() => {
              if (onRequestDeletion) {
                onRequestDeletion();
              } else {
                setShowDeletionModal(true);
              }
            }}
            className="mt-3 w-full px-2.5 py-1.5 rounded-md bg-amber-500/10 border border-amber-500/25 text-amber-700 dark:text-amber-300 text-[11px] font-medium flex items-center gap-1.5 cursor-pointer hover:bg-amber-500/15 transition-colors text-left"
            title="Click to view or cancel deletion request"
          >
            <Clock size={12} className="shrink-0" />
            <span className="truncate">Deletion pending admin approval</span>
          </button>
        )}

        <button
          type="button"
          onClick={() => {
            const targetUsername =
              username ||
              parsedMeta?.username ||
              (user?.user_metadata?.username as string) ||
              (user?.user_metadata?.user_name as string) ||
              (user?.user_metadata?.preferred_username as string) ||
              (email ? email.split("@")[0] : "") ||
              "user";

            if (onViewProfile) {
              onViewProfile(targetUsername);
            }
            if (onClose) onClose();
          }}
          className="mt-3.5 w-full py-2 px-3 rounded-md border border-neutral-300 dark:border-white/15 bg-neutral-50 dark:bg-[#191919] text-xs font-medium text-neutral-900 dark:text-neutral-100 hover:bg-neutral-100 dark:hover:bg-white/[0.08] hover:border-neutral-400 dark:hover:border-white/25 transition-colors inline-flex items-center justify-center gap-1.5 cursor-pointer"
        >
          <span>Manage your AiVerze Profile</span>
          <ArrowUpRight size={13} className="text-neutral-500 dark:text-neutral-400" />
        </button>
      </div>

      {/* Menu Items */}
      <div className="p-1.5 space-y-0.5">
        <button
          type="button"
          onClick={() => setCurrentView("profile")}
          className={menuItemCls}
        >
          <User size={15} className={menuIconCls} />
          <span className="flex-1 truncate">Edit profile details</span>
          <ChevronRight size={14} className="text-neutral-400 opacity-60 group-hover:opacity-100 transition-opacity shrink-0" />
        </button>

        <button
          type="button"
          onClick={() => {
            if (onViewSaved) onViewSaved();
            if (onClose) onClose();
          }}
          className={menuItemCls}
        >
          <Bookmark size={15} className={menuIconCls} />
          <span className="flex-1 truncate">Saved AI entries</span>
        </button>

        <button
          type="button"
          onClick={() => setCurrentView("preferences")}
          className={menuItemCls}
        >
          <SlidersHorizontal size={15} className={menuIconCls} />
          <span className="flex-1 truncate">Feed preferences</span>
          <ChevronRight size={14} className="text-neutral-400 opacity-60 group-hover:opacity-100 transition-opacity shrink-0" />
        </button>

        {username && (
          <button
            type="button"
            onClick={handleCopyLink}
            className={`${menuItemCls} ${
              linkCopied ? "text-emerald-600 dark:text-emerald-400!" : ""
            }`}
          >
            {linkCopied ? (
              <Check size={15} className="text-emerald-600 dark:text-emerald-400 shrink-0" />
            ) : (
              <Link2 size={15} className={menuIconCls} />
            )}
            <span className="flex-1 truncate">
              {linkCopied ? "Profile link copied" : "Share profile link"}
            </span>
          </button>
        )}

        {isAdminUser(user) && (
          <button
            type="button"
            onClick={() => {
              onViewAdminDashboard?.();
              onClose?.();
            }}
            className={menuItemCls}
          >
            <Shield size={15} className={menuIconCls} />
            <span className="flex-1 truncate">Admin Console</span>
            <span className="px-1.5 py-0.5 rounded text-[10px] font-mono font-medium border border-neutral-200 dark:border-white/15 bg-neutral-50 dark:bg-[#191919] text-neutral-600 dark:text-neutral-300 shrink-0">
              Admin
            </span>
          </button>
        )}
      </div>

      {/* Appearance Switcher */}
      <div className="px-3.5 py-3 border-t border-neutral-200 dark:border-white/[0.08]">
        <div className="flex items-center justify-between text-[11px] mb-2">
          <span className="font-medium text-neutral-500 dark:text-neutral-400">
            Appearance
          </span>
          <span className="font-mono text-neutral-700 dark:text-neutral-300">
            {themeLabel}
          </span>
        </div>
        <div
          role="radiogroup"
          aria-label="Appearance"
          className="grid grid-cols-3 gap-0.5 p-0.5 rounded-lg border border-neutral-200 dark:border-white/10 bg-neutral-100 dark:bg-[#191919]"
        >
          {(
            [
              { id: "system", label: "System", icon: Monitor },
              { id: "light", label: "Light", icon: Sun },
              { id: "amoled", label: "Dark", icon: Moon },
            ] as const
          ).map(({ id, label, icon: Icon }) => {
            const active = theme === id;
            return (
              <button
                key={id}
                type="button"
                role="radio"
                aria-checked={active}
                onClick={() => setTheme(id)}
                className={`flex items-center justify-center gap-1.5 py-1.5 px-2 rounded-md text-[11px] font-medium transition-colors cursor-pointer ${
                  active
                    ? "bg-neutral-950 text-white dark:bg-white dark:text-neutral-950"
                    : "text-neutral-600 dark:text-neutral-400 hover:text-neutral-950 dark:hover:text-white"
                }`}
              >
                <Icon size={12} />
                <span>{label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Sign Out & Footer Links */}
      <div className="px-3.5 pt-3 pb-3.5 border-t border-neutral-200 dark:border-white/[0.08]">
        <button
          type="button"
          onClick={async () => {
            onClose?.();
            await signOut("/dashboard");
          }}
          className="w-full flex items-center justify-center gap-2 py-2 px-3 rounded-md border border-neutral-200 dark:border-white/10 bg-transparent text-xs font-medium text-neutral-800 dark:text-neutral-200 hover:bg-neutral-100 dark:hover:bg-white/[0.06] hover:border-neutral-300 dark:hover:border-white/20 transition-colors cursor-pointer"
        >
          <LogOut size={13} className="text-neutral-500 dark:text-neutral-400" />
          <span>Sign out of AiVerze</span>
        </button>

        <div className="flex items-center justify-center flex-wrap gap-x-2 gap-y-1 mt-2.5 text-[11px] text-neutral-500 dark:text-neutral-400">
          <a
            href="/privacy"
            onClick={(e) => {
              e.preventDefault();
              onClose?.();
              navigateTo("/privacy");
            }}
            className="hover:text-neutral-950 dark:hover:text-white hover:underline underline-offset-2 transition-colors"
          >
            Privacy
          </a>
          <span aria-hidden="true" className="text-neutral-300 dark:text-neutral-700">·</span>
          <a
            href="/terms"
            onClick={(e) => {
              e.preventDefault();
              onClose?.();
              navigateTo("/terms");
            }}
            className="hover:text-neutral-950 dark:hover:text-white hover:underline underline-offset-2 transition-colors"
          >
            Terms
          </a>
          <span aria-hidden="true" className="text-neutral-300 dark:text-neutral-700">·</span>
          {deletionRequested ? (
            <button
              type="button"
              onClick={() => {
                if (onRequestDeletion) {
                  onRequestDeletion();
                } else {
                  setShowDeletionModal(true);
                }
              }}
              className="text-amber-600 dark:text-amber-400 hover:underline underline-offset-2 cursor-pointer inline-flex items-center gap-1 font-medium"
            >
              <Clock size={11} />
              <span>Deletion requested</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => {
                if (onRequestDeletion) {
                  onRequestDeletion();
                } else {
                  setShowDeletionModal(true);
                }
              }}
              className="hover:text-neutral-950 dark:hover:text-white hover:underline underline-offset-2 cursor-pointer transition-colors"
            >
              Request account deletion
            </button>
          )}
        </div>
      </div>

      {/* Account Deletion Request Modal (Portaled) */}
      <AccountDeletionModal
        isOpen={showDeletionModal}
        onClose={() => setShowDeletionModal(false)}
        onboardingProfile={onboardingProfile}
        onStatusChange={(req) => setLocalDeletionRequested(req)}
      />
    </div>
  );
};

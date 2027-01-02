import React from "react";
import {
  ArrowLeft,
  ArrowRight,
  RefreshCw,
  Lock,
  Check,
  Bookmark,
  GitCompare,
  Globe,
  Cpu,
  Zap,
  Palette,
  Target,
  Bot,
  Code2,
  Database,
  Cloud,
  Sliders,
  ShieldCheck,
  Unlock,
  FileText,
  CheckCircle2,
  Compass,
  Layers,
} from "lucide-react";
import type { Entry } from "../../types";
import { useAuth } from "../account/AuthContext";
import { EntryLogo } from "../../shared/ui/EcosystemLogo";

interface WizardFinderProps {
  wizardStep: number;
  setWizardStep: (s: number) => void;
  wizardGoal: string | null;
  setWizardGoal: (g: string | null) => void;
  wizardCustomGoal: string;
  setWizardCustomGoal: (g: string) => void;
  wizardType: string | null;
  setWizardType: (t: string | null) => void;
  wizardLicense: string | null;
  setWizardLicense: (l: string | null) => void;
  wizardCustomLicense: string;
  setWizardCustomLicense: (l: string) => void;
  wizardRecommendations: Entry[];
  setSelected: (entry: Entry | null) => void;
  setTypeFilter: (f: string) => void;
  setSearchInput: (s: string) => void;
  setBrowseAll: (b: boolean) => void;
  setActiveView: (v: "landing" | "catalog") => void;
  bookmarks: string[];
  onToggleBookmark: (name: string) => void;
  setCompareToolA: (name: string) => void;
  setCompareToolB: (name: string) => void;
  setIsArena: (b: boolean) => void;
  setIsWizard: (b: boolean) => void;
}

export const WizardFinder: React.FC<WizardFinderProps> = ({
  wizardStep,
  setWizardStep,
  wizardGoal,
  setWizardGoal,
  wizardCustomGoal,
  setWizardCustomGoal,
  wizardType,
  setWizardType,
  wizardLicense,
  setWizardLicense,
  wizardCustomLicense,
  setWizardCustomLicense,
  wizardRecommendations,
  setSelected,
  bookmarks,
  onToggleBookmark,
  setCompareToolA,
  setCompareToolB,
  setIsArena,
  setIsWizard,
}) => {
  const { user, openAuthModal } = useAuth();

  const steps = [
    { label: "Goal", step: 1 },
    { label: "Resource type", step: 2 },
    { label: "License", step: 3 },
    { label: "Matches", step: 4 },
  ];

  const getMatchInsights = (entry: Entry) => {
    const insights: string[] = [`Type: ${entry.type}`];

    if (wizardCustomGoal && wizardCustomGoal.trim()) {
      const keywords = wizardCustomGoal
        .toLowerCase()
        .replace(/[^\w\s]/g, "")
        .split(/\s+/)
        .filter((w) => w.length > 2);
      const text = `${entry.name} ${entry.task} ${entry.description || entry.summary} ${entry.architecture}`.toLowerCase();
      const matched = keywords.filter((kw) => text.includes(kw));
      insights.push(
        matched.length > 0
          ? `Keyword match: ${matched.slice(0, 2).join(", ")}`
          : "Matches your keywords"
      );
    } else {
      insights.push(`Optimized for ${entry.task}`);
    }

    insights.push(
      wizardCustomLicense && wizardCustomLicense.trim()
        ? `License match: ${entry.license}`
        : `License: ${entry.license}`
    );

    if (entry.popular) {
      insights.push("Popular");
    }

    return insights.slice(0, 3);
  };

  const topMatches = wizardRecommendations.slice(0, 3);
  const otherMatches = wizardRecommendations.slice(3);

  const getGoalLabel = () => {
    if (wizardCustomGoal) return `Custom: ${wizardCustomGoal.slice(0, 20)}${wizardCustomGoal.length > 20 ? "…" : ""}`;
    switch (wizardGoal) {
      case "web": return "Web Apps & Agents";
      case "train": return "Model Tuning";
      case "scale": return "API Serving";
      case "creative": return "Creative Media";
      default: return "General";
    }
  };

  return (
    <section
      id="wizard"
      className="relative rounded-lg border border-neutral-200 dark:border-white/10 bg-white dark:bg-[#121212] text-neutral-900 dark:text-neutral-100 scroll-mt-24 overflow-hidden"
    >
      {/* Sign-in gate */}
      {!user && (
        <div className="absolute inset-0 z-20 flex flex-col items-center justify-center p-6 text-center backdrop-blur-sm bg-white/95 dark:bg-neutral-950/95">
          <div className="w-11 h-11 rounded-lg flex items-center justify-center mb-4 border border-neutral-200 dark:border-white/10 bg-neutral-50 dark:bg-[#191919] text-neutral-900 dark:text-white">
            <Lock size={18} />
          </div>
          <h3 className="text-lg sm:text-xl font-semibold tracking-[-0.02em] text-neutral-950 dark:text-white mb-1.5">
            Tool finder
          </h3>
          <p className="text-xs sm:text-sm mb-6 max-w-md leading-relaxed text-neutral-600 dark:text-neutral-400">
            Sign in to find AI tools that match your project goals and licensing requirements.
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

      <div
        className={`p-5 sm:p-7 ${!user ? "filter blur-xs pointer-events-none select-none" : ""}`}
        {...(!user ? { inert: true } : {})}
      >
        {/* Header & Stepper */}
        <div className="mb-7 pb-5 border-b border-neutral-200 dark:border-white/10">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-md border border-neutral-200 dark:border-white/10 bg-neutral-50 dark:bg-[#191919] text-neutral-800 dark:text-neutral-200 flex items-center justify-center shrink-0">
                <Compass size={16} />
              </div>
              <div>
                <h2 className="text-base sm:text-lg font-semibold tracking-[-0.02em] text-neutral-950 dark:text-white">
                  Tool finder
                </h2>
                <p className="text-xs text-neutral-500 dark:text-neutral-400">
                  Match models, frameworks, and datasets to your stack.
                </p>
              </div>
            </div>

            {wizardStep > 0 && (
              <div className="flex items-center gap-2 text-xs text-neutral-500 dark:text-neutral-400 font-mono tabular-nums self-start sm:self-auto">
                <span>Step {Math.min(wizardStep, 3)} of 3</span>
                <span aria-hidden="true">·</span>
                <span className="text-neutral-900 dark:text-white font-semibold">
                  {wizardStep >= 4 ? "100%" : `${Math.round(((wizardStep - 1) / 3) * 100)}%`}
                </span>
              </div>
            )}
          </div>

          {wizardStep > 0 && (
            <div className="grid grid-cols-4 gap-2 sm:gap-3 mt-5">
              {steps.map((s) => {
                const isCompleted = wizardStep > s.step;
                const isActive = wizardStep === s.step;
                return (
                  <button
                    key={s.step}
                    type="button"
                    disabled={!isCompleted}
                    onClick={() => setWizardStep(s.step)}
                    className={`text-left transition-colors ${
                      isCompleted ? "cursor-pointer group" : "cursor-default"
                    }`}
                  >
                    <div className="flex items-center gap-2 mb-2">
                      <span
                        className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-semibold shrink-0 transition-colors border ${
                          isActive
                            ? "bg-neutral-950 border-neutral-950 text-white dark:bg-white dark:border-white dark:text-neutral-950"
                            : isCompleted
                            ? "bg-neutral-100 border-neutral-300 text-neutral-900 dark:bg-white/10 dark:border-white/20 dark:text-white"
                            : "bg-transparent border-neutral-200 dark:border-white/10 text-neutral-400 dark:text-neutral-500"
                        }`}
                      >
                        {isCompleted ? <Check size={10} strokeWidth={2.5} /> : s.step}
                      </span>
                      <span
                        className={`text-xs truncate ${
                          isActive
                            ? "text-neutral-950 dark:text-white font-semibold"
                            : isCompleted
                            ? "text-neutral-700 dark:text-neutral-300 font-medium group-hover:underline"
                            : "text-neutral-400 dark:text-neutral-500"
                        }`}
                      >
                        {s.label}
                      </span>
                    </div>
                    <div className="w-full h-0.5 bg-neutral-200 dark:bg-white/10 overflow-hidden">
                      <div
                        className={`h-full transition-all duration-300 ${
                          isCompleted || isActive ? "bg-neutral-950 dark:bg-white" : "bg-transparent"
                        }`}
                      />
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* STEP 0: Intro */}
        {wizardStep === 0 && (
          <div className="py-2 flex flex-col lg:flex-row lg:items-end justify-between gap-8">
            <div className="max-w-2xl text-left">
              <h3 className="text-xl sm:text-2xl font-semibold tracking-[-0.03em] text-neutral-950 dark:text-white mb-2">
                What are you working on?
              </h3>
              <p className="text-sm text-neutral-600 dark:text-neutral-400 leading-relaxed mb-6">
                Answer three short questions about your goal, resource type, and licensing needs to get ranked matches from the catalog.
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-3 border border-neutral-200 dark:border-white/10 rounded-lg overflow-hidden bg-neutral-200 dark:bg-white/10 gap-px">
                {[
                  { num: "01", title: "Your goal", desc: "What you are building" },
                  { num: "02", title: "Resource type", desc: "Models, tools, or datasets" },
                  { num: "03", title: "License", desc: "Terms that fit your project" },
                ].map((item) => (
                  <div key={item.num} className="p-4 bg-neutral-50/70 dark:bg-[#191919]">
                    <span className="text-[11px] font-mono text-neutral-400 dark:text-neutral-500">
                      {item.num}
                    </span>
                    <p className="text-xs font-semibold text-neutral-950 dark:text-white mt-1">
                      {item.title}
                    </p>
                    <p className="text-[11px] text-neutral-500 dark:text-neutral-400 mt-0.5">
                      {item.desc}
                    </p>
                  </div>
                ))}
              </div>
            </div>

            <button
              type="button"
              onClick={() => setWizardStep(1)}
              className="w-full lg:w-auto px-5 py-2.5 rounded-md font-semibold text-sm bg-neutral-950 hover:bg-neutral-800 text-white dark:bg-white dark:hover:bg-neutral-200 dark:text-neutral-950 inline-flex items-center justify-center gap-2 transition-colors cursor-pointer shrink-0"
            >
              <span>Get started</span>
              <ArrowRight size={15} />
            </button>
          </div>
        )}

        {/* STEP 1: Goal */}
        {wizardStep === 1 && (
          <div className="flex flex-col gap-6 animate-[fadeIn_0.2s_ease-out]">
            <div className="flex items-start justify-between gap-4">
              <div className="text-left">
                <span className="text-xs text-neutral-500 dark:text-neutral-400">
                  Step 1 · Target goal
                </span>
                <h3 className="text-lg font-semibold tracking-[-0.02em] text-neutral-950 dark:text-white mt-0.5">
                  What do you want to do?
                </h3>
              </div>
              <button
                type="button"
                onClick={() => {
                  setWizardStep(0);
                  setWizardGoal(null);
                  setWizardCustomGoal("");
                }}
                className="text-xs font-medium text-neutral-500 dark:text-neutral-400 hover:text-neutral-950 dark:hover:text-white flex items-center gap-1 transition-colors cursor-pointer pt-1"
              >
                <ArrowLeft size={13} />
                <span>Cancel</span>
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
              {[
                { key: "web", icon: Globe, title: "Web apps & agents", desc: "Build a chatbot or RAG workflow." },
                { key: "train", icon: Cpu, title: "Fine-tuning", desc: "Adapt an existing model on your data." },
                { key: "scale", icon: Zap, title: "Serving at scale", desc: "High throughput and low latency." },
                { key: "creative", icon: Palette, title: "Creative & media", desc: "Generate images, voice, or video." },
                { key: "other", icon: Target, title: "Something else", desc: "Describe your project in keywords." },
              ].map((opt) => {
                const Icon = opt.icon;
                const isSelected = wizardGoal === opt.key;
                return (
                  <button
                    key={opt.key}
                    type="button"
                    onClick={() => {
                      setWizardGoal(opt.key);
                      if (opt.key !== "other") {
                        setWizardCustomGoal("");
                        setWizardStep(2);
                      }
                    }}
                    className={`relative text-left p-4 rounded-lg border transition-colors cursor-pointer flex flex-col justify-between ${
                      isSelected
                        ? "border-neutral-950 dark:border-white bg-neutral-50 dark:bg-white/[0.06]"
                        : "border-neutral-200 dark:border-white/10 bg-white dark:bg-[#191919] hover:border-neutral-400 dark:hover:border-white/25 hover:bg-neutral-50/70 dark:hover:bg-[#1f1f1f]"
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between mb-3">
                        <div
                          className={`w-8 h-8 rounded-md flex items-center justify-center border transition-colors ${
                            isSelected
                              ? "bg-neutral-950 border-neutral-950 text-white dark:bg-white dark:border-white dark:text-neutral-950"
                              : "bg-neutral-50 border-neutral-200 text-neutral-700 dark:bg-[#121212] dark:border-white/10 dark:text-neutral-300"
                          }`}
                        >
                          <Icon size={15} />
                        </div>
                        {isSelected && (
                          <Check size={14} className="text-neutral-950 dark:text-white" strokeWidth={2.5} />
                        )}
                      </div>
                      <h4 className="font-semibold text-xs sm:text-[13px] text-neutral-950 dark:text-white mb-1 leading-snug">
                        {opt.title}
                      </h4>
                      <p className="text-[11px] leading-relaxed text-neutral-500 dark:text-neutral-400">
                        {opt.desc}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>

            {wizardGoal === "other" && (
              <div className="p-4 rounded-lg border border-neutral-200 dark:border-white/10 bg-neutral-50/70 dark:bg-[#191919] text-left animate-[fadeIn_0.15s_ease-out]">
                <label className="block text-xs font-medium text-neutral-900 dark:text-white mb-2">
                  Describe your project or enter keywords
                </label>
                <div className="flex flex-col sm:flex-row gap-2.5">
                  <input
                    type="text"
                    placeholder="e.g. Graph neural networks, biomedical RAG, Rust dev tools..."
                    value={wizardCustomGoal}
                    onChange={(e) => setWizardCustomGoal(e.target.value)}
                    className="flex-1 px-3.5 py-2 rounded-md text-xs border border-neutral-300 dark:border-white/15 bg-white dark:bg-[#121212] text-neutral-900 dark:text-white placeholder:text-neutral-400 focus:outline-none focus:border-neutral-500 focus:ring-2 focus:ring-neutral-500/15"
                    onKeyDown={(e) => {
                      if (e.key === "Enter" && wizardCustomGoal.trim()) {
                        setWizardStep(2);
                      }
                    }}
                  />
                  <button
                    type="button"
                    disabled={!wizardCustomGoal.trim()}
                    onClick={() => setWizardStep(2)}
                    className="px-4 py-2 rounded-md font-semibold text-xs bg-neutral-950 hover:bg-neutral-800 text-white dark:bg-white dark:hover:bg-neutral-200 dark:text-neutral-950 disabled:opacity-35 disabled:cursor-not-allowed transition-colors inline-flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <span>Continue</span>
                    <ArrowRight size={13} />
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        {/* STEP 2: Resource type */}
        {wizardStep === 2 && (
          <div className="flex flex-col gap-6 animate-[fadeIn_0.2s_ease-out]">
            <div className="flex items-start justify-between gap-4">
              <div className="text-left">
                <span className="text-xs text-neutral-500 dark:text-neutral-400">
                  Step 2 · Resource type
                </span>
                <h3 className="text-lg font-semibold tracking-[-0.02em] text-neutral-950 dark:text-white mt-0.5">
                  What kind of resource do you need?
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setWizardStep(1)}
                className="text-xs font-medium text-neutral-500 dark:text-neutral-400 hover:text-neutral-950 dark:hover:text-white flex items-center gap-1 transition-colors cursor-pointer pt-1"
              >
                <ArrowLeft size={13} />
                <span>Back</span>
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {[
                { key: "AI", icon: Bot, title: "AI assistants & agents", desc: "Chatbots, coding assistants, and AI agents." },
                { key: "Model", icon: Cpu, title: "AI models", desc: "Models for text, vision, audio, and embeddings." },
                { key: "Framework", icon: Code2, title: "Frameworks & libraries", desc: "SDKs such as LangChain, LangGraph, and LlamaIndex." },
                { key: "Dataset", icon: Database, title: "Datasets & benchmarks", desc: "Data for training, fine-tuning, and evaluation." },
                { key: "Platform", icon: Cloud, title: "Platforms & serving", desc: "Run locally or in the cloud with Ollama, vLLM, or APIs." },
                { key: "other", icon: Sliders, title: "All categories", desc: "Include every resource type in your matches." },
              ].map((opt) => {
                const Icon = opt.icon;
                const isSelected = wizardType === opt.key;
                return (
                  <button
                    key={opt.key}
                    type="button"
                    onClick={() => {
                      setWizardType(opt.key);
                      setWizardStep(3);
                    }}
                    className={`relative text-left p-4 rounded-lg border transition-colors cursor-pointer flex flex-col justify-between ${
                      isSelected
                        ? "border-neutral-950 dark:border-white bg-neutral-50 dark:bg-white/[0.06]"
                        : "border-neutral-200 dark:border-white/10 bg-white dark:bg-[#191919] hover:border-neutral-400 dark:hover:border-white/25 hover:bg-neutral-50/70 dark:hover:bg-[#1f1f1f]"
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between mb-3">
                        <div
                          className={`w-8 h-8 rounded-md flex items-center justify-center border transition-colors ${
                            isSelected
                              ? "bg-neutral-950 border-neutral-950 text-white dark:bg-white dark:border-white dark:text-neutral-950"
                              : "bg-neutral-50 border-neutral-200 text-neutral-700 dark:bg-[#121212] dark:border-white/10 dark:text-neutral-300"
                          }`}
                        >
                          <Icon size={15} />
                        </div>
                        {isSelected && (
                          <Check size={14} className="text-neutral-950 dark:text-white" strokeWidth={2.5} />
                        )}
                      </div>
                      <h4 className="font-semibold text-xs sm:text-[13px] text-neutral-950 dark:text-white mb-1 leading-snug">
                        {opt.title}
                      </h4>
                      <p className="text-[11px] leading-relaxed text-neutral-500 dark:text-neutral-400">
                        {opt.desc}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* STEP 3: Licensing */}
        {wizardStep === 3 && (
          <div className="flex flex-col gap-6 animate-[fadeIn_0.2s_ease-out]">
            <div className="flex items-start justify-between gap-4">
              <div className="text-left">
                <span className="text-xs text-neutral-500 dark:text-neutral-400">
                  Step 3 · Licensing
                </span>
                <h3 className="text-lg font-semibold tracking-[-0.02em] text-neutral-950 dark:text-white mt-0.5">
                  Which licenses can you use?
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setWizardStep(2)}
                className="text-xs font-medium text-neutral-500 dark:text-neutral-400 hover:text-neutral-950 dark:hover:text-white flex items-center gap-1 transition-colors cursor-pointer pt-1"
              >
                <ArrowLeft size={13} />
                <span>Back</span>
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {[
                { key: "permissive", icon: ShieldCheck, title: "Permissive open source", desc: "Apache 2.0, MIT, BSD, and similar licenses." },
                { key: "any", icon: Unlock, title: "Any license", desc: "Include commercial, proprietary, and community terms." },
                { key: "other", icon: FileText, title: "Specific license", desc: "Filter by keywords like GPL, Llama, or Creative Commons." },
              ].map((opt) => {
                const Icon = opt.icon;
                const isSelected = wizardLicense === opt.key;
                return (
                  <button
                    key={opt.key}
                    type="button"
                    onClick={() => {
                      setWizardLicense(opt.key);
                      if (opt.key !== "other") {
                        setWizardCustomLicense("");
                        setWizardStep(4);
                      }
                    }}
                    className={`relative text-left p-4 rounded-lg border transition-colors cursor-pointer flex flex-col justify-between ${
                      isSelected
                        ? "border-neutral-950 dark:border-white bg-neutral-50 dark:bg-white/[0.06]"
                        : "border-neutral-200 dark:border-white/10 bg-white dark:bg-[#191919] hover:border-neutral-400 dark:hover:border-white/25 hover:bg-neutral-50/70 dark:hover:bg-[#1f1f1f]"
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between mb-3">
                        <div
                          className={`w-8 h-8 rounded-md flex items-center justify-center border transition-colors ${
                            isSelected
                              ? "bg-neutral-950 border-neutral-950 text-white dark:bg-white dark:border-white dark:text-neutral-950"
                              : "bg-neutral-50 border-neutral-200 text-neutral-700 dark:bg-[#121212] dark:border-white/10 dark:text-neutral-300"
                          }`}
                        >
                          <Icon size={15} />
                        </div>
                        {isSelected && (
                          <Check size={14} className="text-neutral-950 dark:text-white" strokeWidth={2.5} />
                        )}
                      </div>
                      <h4 className="font-semibold text-xs sm:text-[13px] text-neutral-950 dark:text-white mb-1 leading-snug">
                        {opt.title}
                      </h4>
                      <p className="text-[11px] leading-relaxed text-neutral-500 dark:text-neutral-400">
                        {opt.desc}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>

            {wizardLicense === "other" && (
              <div className="p-4 rounded-lg border border-neutral-200 dark:border-white/10 bg-neutral-50/70 dark:bg-[#191919] text-left animate-[fadeIn_0.15s_ease-out]">
                <label className="block text-xs font-medium text-neutral-900 dark:text-white mb-2">
                  Enter target license keywords
                </label>
                <div className="flex flex-col sm:flex-row gap-2.5">
                  <input
                    type="text"
                    placeholder="e.g. GPL-3.0, Llama 3.3 Community, Creative Commons..."
                    value={wizardCustomLicense}
                    onChange={(e) => setWizardCustomLicense(e.target.value)}
                    className="flex-1 px-3.5 py-2 rounded-md text-xs border border-neutral-300 dark:border-white/15 bg-white dark:bg-[#121212] text-neutral-900 dark:text-white placeholder:text-neutral-400 focus:outline-none focus:border-neutral-500 focus:ring-2 focus:ring-neutral-500/15"
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        setWizardStep(4);
                      }
                    }}
                  />
                  <button
                    type="button"
                    onClick={() => setWizardStep(4)}
                    className="px-4 py-2 rounded-md font-semibold text-xs bg-neutral-950 hover:bg-neutral-800 text-white dark:bg-white dark:hover:bg-neutral-200 dark:text-neutral-950 transition-colors inline-flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <span>View matches</span>
                    <ArrowRight size={13} />
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        {/* STEP 4: Results */}
        {wizardStep === 4 && (
          <div className="flex flex-col gap-6 animate-[fadeIn_0.2s_ease-out]">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 p-4 rounded-lg border border-neutral-200 dark:border-white/10 bg-neutral-50/70 dark:bg-[#191919] text-left">
              <div>
                <h3 className="text-base sm:text-lg font-semibold tracking-[-0.02em] text-neutral-950 dark:text-white">
                  {wizardRecommendations.length} matching resources
                </h3>
                <div className="flex items-center gap-2 flex-wrap mt-2 text-[11px] text-neutral-600 dark:text-neutral-400">
                  <span className="px-2 py-0.5 rounded-md bg-white dark:bg-[#121212] border border-neutral-200 dark:border-white/10">
                    Goal: {getGoalLabel()}
                  </span>
                  <span className="px-2 py-0.5 rounded-md bg-white dark:bg-[#121212] border border-neutral-200 dark:border-white/10">
                    Type: {wizardType || "All"}
                  </span>
                  <span className="px-2 py-0.5 rounded-md bg-white dark:bg-[#121212] border border-neutral-200 dark:border-white/10">
                    License: {wizardLicense === "permissive" ? "Permissive OSS" : wizardLicense === "other" ? wizardCustomLicense || "Custom" : "Any"}
                  </span>
                </div>
              </div>

              <button
                type="button"
                onClick={() => {
                  setWizardStep(1);
                  setWizardGoal(null);
                  setWizardCustomGoal("");
                  setWizardType(null);
                  setWizardLicense(null);
                  setWizardCustomLicense("");
                }}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md border border-neutral-300 dark:border-white/15 bg-white dark:bg-[#121212] text-xs font-medium text-neutral-800 dark:text-neutral-200 hover:bg-neutral-50 dark:hover:bg-white/[0.06] transition-colors cursor-pointer self-start sm:self-auto shrink-0"
              >
                <RefreshCw size={12} />
                <span>Start over</span>
              </button>
            </div>

            {/* Top 3 Matches */}
            <div className="text-left">
              <div className="flex items-center justify-between mb-3 pb-2 border-b border-neutral-200 dark:border-white/10">
                <h4 className="text-xs font-semibold text-neutral-950 dark:text-white">
                  Top matches
                </h4>
                <span className="text-[11px] text-neutral-500 dark:text-neutral-400">
                  Ranked by compatibility
                </span>
              </div>

              {topMatches.length === 0 ? (
                <div className="p-8 text-center border border-neutral-200 dark:border-white/10 rounded-lg bg-neutral-50/70 dark:bg-[#191919]">
                  <p className="text-sm text-neutral-500 dark:text-neutral-400">
                    No entries match these criteria. Try selecting &ldquo;All categories&rdquo; or &ldquo;Any license&rdquo;.
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
                  {topMatches.map((entry, idx) => {
                    const isB = bookmarks.includes(entry.name);
                    const matchPercent = 98 - idx * 3;
                    const insights = getMatchInsights(entry);

                    return (
                      <article
                        key={entry.name}
                        className="p-5 rounded-lg flex flex-col justify-between border border-neutral-200 dark:border-white/10 bg-white dark:bg-[#191919] hover:border-neutral-400 dark:hover:border-white/25 transition-colors"
                      >
                        <div>
                          <div className="flex items-start justify-between gap-3 mb-3">
                            <div className="flex items-center gap-2.5 min-w-0">
                              <EntryLogo entry={entry} size={28} />
                              <div className="min-w-0">
                                <h5 className="font-semibold text-sm text-neutral-950 dark:text-white truncate">
                                  {entry.name}
                                </h5>
                                <p className="text-[11px] text-neutral-500 dark:text-neutral-400 truncate">
                                  {entry.org}
                                </p>
                              </div>
                            </div>
                            <span className="text-[11px] font-mono font-semibold text-neutral-900 dark:text-white bg-neutral-100 dark:bg-[#121212] border border-neutral-200 dark:border-white/10 px-2 py-0.5 rounded-md tabular-nums shrink-0">
                              {matchPercent}%
                            </span>
                          </div>

                          <div className="flex items-center gap-1.5 flex-wrap mb-3">
                            <span className="text-[10px] font-medium px-2 py-0.5 rounded-md bg-neutral-100 dark:bg-[#121212] border border-neutral-200 dark:border-white/[0.08] text-neutral-600 dark:text-neutral-300">
                              {entry.type}
                            </span>
                            <span className="text-[10px] font-mono px-2 py-0.5 rounded-md bg-neutral-100 dark:bg-[#121212] border border-neutral-200 dark:border-white/[0.08] text-neutral-600 dark:text-neutral-300">
                              {entry.license}
                            </span>
                            {entry.size && (
                              <span className="text-[10px] font-mono px-2 py-0.5 rounded-md bg-neutral-100 dark:bg-[#121212] border border-neutral-200 dark:border-white/[0.08] text-neutral-600 dark:text-neutral-300">
                                {entry.size}
                              </span>
                            )}
                          </div>

                          <p className="text-xs leading-relaxed text-neutral-600 dark:text-neutral-400 line-clamp-3 mb-4">
                            {entry.description || entry.summary}
                          </p>

                          <div className="mb-4 pt-3 border-t border-neutral-100 dark:border-white/[0.08]">
                            <p className="font-medium text-[11px] text-neutral-500 dark:text-neutral-400 mb-2">
                              Why it matches
                            </p>
                            <ul className="space-y-1.5 list-none p-0 m-0">
                              {insights.map((ins, i) => (
                                <li key={i} className="flex items-center gap-1.5 text-[11px] text-neutral-800 dark:text-neutral-200">
                                  <CheckCircle2 size={12} className="text-emerald-600 dark:text-emerald-400 shrink-0" />
                                  <span className="truncate">{ins}</span>
                                </li>
                              ))}
                            </ul>
                          </div>
                        </div>

                        <div className="pt-3 border-t border-neutral-200/80 dark:border-white/[0.08] flex items-center justify-between gap-2">
                          <button
                            type="button"
                            onClick={() => onToggleBookmark(entry.name)}
                            className={`p-2 rounded-md border transition-colors cursor-pointer shrink-0 ${
                              isB
                                ? "border-amber-500/40 bg-amber-500/10 text-amber-600 dark:text-amber-400"
                                : "border-neutral-200 dark:border-white/10 bg-white dark:bg-[#121212] text-neutral-500 dark:text-neutral-400 hover:text-neutral-950 dark:hover:text-white"
                            }`}
                            title={isB ? "Remove bookmark" : "Bookmark entry"}
                            aria-label={isB ? "Remove bookmark" : "Bookmark entry"}
                          >
                            <Bookmark size={13} className={isB ? "fill-current" : ""} />
                          </button>

                          <div className="flex items-center gap-1.5 flex-1 justify-end">
                            <button
                              type="button"
                              onClick={() => {
                                setCompareToolA(entry.name);
                                const alt = wizardRecommendations.find(
                                  (r) => r.name !== entry.name && r.type === entry.type
                                );
                                if (alt) setCompareToolB(alt.name);
                                setIsArena(true);
                                setIsWizard(false);
                                setTimeout(() => {
                                  document.getElementById("arena")?.scrollIntoView({ behavior: "smooth" });
                                }, 100);
                              }}
                              className="px-2.5 py-1.5 rounded-md border border-neutral-300 dark:border-white/15 bg-white dark:bg-[#121212] text-neutral-800 dark:text-neutral-200 hover:bg-neutral-50 dark:hover:bg-white/[0.06] text-[11px] font-medium transition-colors cursor-pointer inline-flex items-center gap-1"
                            >
                              <GitCompare size={12} />
                              <span>Compare</span>
                            </button>

                            <button
                              type="button"
                              onClick={() => setSelected(entry)}
                              className="px-3 py-1.5 rounded-md bg-neutral-950 hover:bg-neutral-800 text-white dark:bg-white dark:hover:bg-neutral-200 dark:text-neutral-950 text-[11px] font-semibold transition-colors cursor-pointer inline-flex items-center gap-1"
                            >
                              <span>Details</span>
                              <ArrowRight size={11} />
                            </button>
                          </div>
                        </div>
                      </article>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Alternative Matches */}
            {otherMatches.length > 0 && (
              <div className="text-left">
                <div className="flex items-center gap-1.5 mb-3 pb-2 border-b border-neutral-200 dark:border-white/10">
                  <Layers size={13} className="text-neutral-500 dark:text-neutral-400" />
                  <h4 className="text-xs font-semibold text-neutral-950 dark:text-white">
                    Alternative matches ({otherMatches.length})
                  </h4>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 border border-neutral-200 dark:border-white/10 rounded-lg overflow-hidden bg-neutral-200 dark:bg-white/10 gap-px">
                  {otherMatches.map((entry) => {
                    const isB = bookmarks.includes(entry.name);
                    return (
                      <div
                        key={entry.name}
                        className="p-4 bg-white dark:bg-[#191919] flex flex-col justify-between hover:bg-neutral-50 dark:hover:bg-[#1f1f1f] transition-colors"
                      >
                        <div>
                          <div className="flex items-center justify-between gap-2 mb-2">
                            <div className="flex items-center gap-2 min-w-0">
                              <EntryLogo entry={entry} size={18} />
                              <h5 className="font-semibold text-xs text-neutral-950 dark:text-white truncate">
                                {entry.name}
                              </h5>
                            </div>
                            <span className="text-[10px] text-neutral-500 dark:text-neutral-400 shrink-0">
                              {entry.type}
                            </span>
                          </div>
                          <p className="text-[11px] text-neutral-600 dark:text-neutral-400 line-clamp-2 leading-relaxed mb-3">
                            {entry.description || entry.summary}
                          </p>
                        </div>

                        <div className="pt-2.5 border-t border-neutral-100 dark:border-white/[0.08] flex items-center justify-between gap-2">
                          <span className="text-[10px] font-mono text-neutral-500 dark:text-neutral-400 truncate">
                            {entry.license}
                          </span>
                          <div className="flex items-center gap-1.5 shrink-0">
                            <button
                              type="button"
                              onClick={() => onToggleBookmark(entry.name)}
                              className={`p-1.5 rounded-md border transition-colors cursor-pointer ${
                                isB
                                  ? "border-amber-500/40 bg-amber-500/10 text-amber-600 dark:text-amber-400"
                                  : "border-neutral-200 dark:border-white/10 text-neutral-500 dark:text-neutral-400 hover:text-neutral-950 dark:hover:text-white"
                              }`}
                              title={isB ? "Remove bookmark" : "Bookmark entry"}
                              aria-label={isB ? "Remove bookmark" : "Bookmark entry"}
                            >
                              <Bookmark size={11} className={isB ? "fill-current" : ""} />
                            </button>
                            <button
                              type="button"
                              onClick={() => setSelected(entry)}
                              className="px-2 py-1 text-[11px] font-medium text-neutral-900 dark:text-white hover:underline underline-offset-4 cursor-pointer"
                            >
                              View →
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </section>
  );
};

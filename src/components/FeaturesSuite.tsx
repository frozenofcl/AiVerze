import React, { useEffect, useState } from "react";
import { LayoutGrid, Sparkles, ArrowLeftRight, Terminal } from "lucide-react";
import type { Entry, EntryRatingSummary } from "../types";

import { FeatureHeader } from "./features/FeatureHeader";
import { CategoryDashboard } from "./features/CategoryDashboard";
import { MetricsBar } from "./features/MetricsBar";
import { SpotlightGrid } from "./features/SpotlightGrid";
import { WizardFinder } from "./features/WizardFinder";
import { CompareArena } from "./features/CompareArena";
import { Playground } from "./features/Playground";

interface FeaturesSuiteProps {
  initialTab?: "overview" | "wizard" | "arena" | "playground";
  entries: Entry[];
  typeCounts: {
    AI: number;
    Model: number;
    Dataset: number;
    Framework: number;
    Platform: number;
    Popular: number;
  };
  setSelected: (entry: Entry | null) => void;
  setTypeFilter: (filter: string) => void;
  setSearchInput: (input: string) => void;
  setBrowseAll: (browse: boolean) => void;
  setActiveView: (view: "landing" | "catalog") => void;
  setSavedOnly: (saved: boolean) => void;
  setPopularOnly: (popular: boolean) => void;
  onBackToHome: () => void;
  onCloseFeatures: () => void;
  onTabChange?: (tab: "overview" | "wizard" | "arena" | "playground") => void;

  // Wizard Props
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

  // Compare models Props
  compareToolA: string;
  setCompareToolA: (t: string) => void;
  compareToolB: string;
  setCompareToolB: (t: string) => void;

  // User / Feedback props
  bookmarks: string[];
  onToggleBookmark: (name: string) => void;
  ratingSummaries: Record<string, EntryRatingSummary>;
}

export const FeaturesSuite: React.FC<FeaturesSuiteProps> = (props) => {
  const [activeTab, setActiveTab] = useState<"overview" | "wizard" | "arena" | "playground">(
    props.initialTab || "overview"
  );
  const [trackedInitialTab, setTrackedInitialTab] = useState(props.initialTab);
  if (props.initialTab && props.initialTab !== trackedInitialTab) {
    setTrackedInitialTab(props.initialTab);
    setActiveTab(props.initialTab);
  }

  const handleBrowseAll = (browse: boolean) => {
    if (browse) {
      props.onCloseFeatures();
    }
    props.setBrowseAll(browse);
  };

  const handleActiveView = (view: "landing" | "catalog") => {
    if (view === "catalog") {
      props.onCloseFeatures();
    }
    props.setActiveView(view);
  };

  // Handle deep-linked scroll on mount if a hash is present
  useEffect(() => {
    const hash = window.location.hash;
    if (hash) {
      const el = document.getElementById(hash.replace("#", ""));
      if (el) {
        setTimeout(() => {
          const offset = 80;
          const top = el.getBoundingClientRect().top + window.pageYOffset - offset;
          window.scrollTo({ top, behavior: "smooth" });
        }, 100);
      }
    }
  }, []);

  const tabs = [
    { id: "overview", label: "Overview", icon: LayoutGrid },
    { id: "wizard", label: "Tool finder", icon: Sparkles },
    { id: "arena", label: "Compare models", icon: ArrowLeftRight },
    { id: "playground", label: "Model Playground", icon: Terminal },
  ] as const;

  return (
    <div className="w-full bg-white text-neutral-950 dark:bg-neutral-950 dark:text-neutral-50 min-h-[calc(100vh-4rem)]">
      <div className="w-full max-w-7xl mx-auto px-5 sm:px-8 py-8 sm:py-10 flex flex-col gap-8 text-left animate-[fadeUp_0.2s_ease-out]">
        <FeatureHeader onBackToHome={props.onBackToHome} />

        {/* Editorial Underline Tab Navigation */}
        <div
          role="tablist"
          aria-label="AI tools sections"
          className="flex items-center gap-6 border-b border-neutral-200 dark:border-white/10 overflow-x-auto no-scrollbar -mt-2"
        >
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => {
                  setActiveTab(tab.id);
                  props.onTabChange?.(tab.id);
                }}
                className={`relative flex items-center gap-2 pb-3 pt-1 text-sm whitespace-nowrap shrink-0 cursor-pointer select-none border-b-2 -mb-px transition-colors ${
                  isActive
                    ? "border-neutral-950 dark:border-white text-neutral-950 dark:text-white font-semibold"
                    : "border-transparent text-neutral-500 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-white font-medium"
                }`}
              >
                <Icon size={15} className={isActive ? "opacity-100" : "opacity-65"} />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        {/* Tab Contents */}
        {activeTab === "overview" && (
          <div className="flex flex-col gap-10 animate-[fadeIn_0.2s_ease-out]">
            <MetricsBar
              entries={props.entries}
              typeCounts={props.typeCounts}
            />

            <CategoryDashboard
              entries={props.entries}
              typeCounts={props.typeCounts}
              setTypeFilter={props.setTypeFilter}
              setSearchInput={props.setSearchInput}
              setBrowseAll={handleBrowseAll}
              setActiveView={handleActiveView}
              setSavedOnly={props.setSavedOnly}
              setPopularOnly={props.setPopularOnly}
            />

            <SpotlightGrid
              entries={props.entries}
              setSelected={props.setSelected}
              setBrowseAll={handleBrowseAll}
              setActiveView={handleActiveView}
            />
          </div>
        )}

        {activeTab === "wizard" && (
          <div className="animate-[fadeIn_0.2s_ease-out]">
            <WizardFinder
              wizardStep={props.wizardStep}
              setWizardStep={props.setWizardStep}
              wizardGoal={props.wizardGoal}
              setWizardGoal={props.setWizardGoal}
              wizardCustomGoal={props.wizardCustomGoal}
              setWizardCustomGoal={props.setWizardCustomGoal}
              wizardType={props.wizardType}
              setWizardType={props.setWizardType}
              wizardLicense={props.wizardLicense}
              setWizardLicense={props.setWizardLicense}
              wizardCustomLicense={props.wizardCustomLicense}
              setWizardCustomLicense={props.setWizardCustomLicense}
              wizardRecommendations={props.wizardRecommendations}
              setSelected={props.setSelected}
              setTypeFilter={props.setTypeFilter}
              setSearchInput={props.setSearchInput}
              setBrowseAll={handleBrowseAll}
              setActiveView={handleActiveView}
              bookmarks={props.bookmarks}
              onToggleBookmark={props.onToggleBookmark}
              setCompareToolA={props.setCompareToolA}
              setCompareToolB={props.setCompareToolB}
              setIsArena={() => {
                setActiveTab("arena");
              }}
              setIsWizard={() => {}}
            />
          </div>
        )}

        {activeTab === "arena" && (
          <div className="animate-[fadeIn_0.2s_ease-out]">
            <CompareArena
              entries={props.entries}
              compareToolA={props.compareToolA}
              setCompareToolA={props.setCompareToolA}
              compareToolB={props.compareToolB}
              setCompareToolB={props.setCompareToolB}
              setSelected={props.setSelected}
              ratingSummaries={props.ratingSummaries}
              bookmarks={props.bookmarks}
            />
          </div>
        )}

        {activeTab === "playground" && (
          <div className="animate-[fadeIn_0.2s_ease-out]">
            <Playground />
          </div>
        )}

        {/* Footer link */}
        <div className="pt-6 border-t border-neutral-200 dark:border-white/10 flex items-center justify-between text-xs text-neutral-500 dark:text-neutral-400">
          <span>AiVerze Tools</span>
          <button
            type="button"
            onClick={props.onBackToHome}
            className="font-medium text-neutral-700 dark:text-neutral-300 hover:text-neutral-950 dark:hover:text-white hover:underline underline-offset-4 transition-colors cursor-pointer"
          >
            Back to home
          </button>
        </div>
      </div>
    </div>
  );
};

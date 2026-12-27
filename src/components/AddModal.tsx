import React, { useState, useLayoutEffect, useRef } from "react";
import { X, Plus, Server, HelpCircle } from "lucide-react";
import { useTheme } from "../lib/theme";
import type { Entry } from "../types";
import { useAuth } from "./AuthContext";
import { TurnstileWidget } from "./TurnstileWidget";
import { isSessionHumanVerified } from "../lib/turnstile";

type PartialEntry = Partial<Entry>;

interface AddModalProps {
  typeFilters: string[];
  taskFilters: string[];
  onClose: () => void;
  onSubmit: (e: PartialEntry) => void;
}

const emptyEntry = (): PartialEntry => ({
  name: "",
  type: "Model",
  task: "NLP",
  summary: "",
  license: "Open Source",
  year: new Date().getFullYear(),
  org: "",
  size: "Unknown",
  architecture: "",
  usage: "",
  benchmarks: "N/A",
  limitations: "",
  url: "",
  citations: [],
  popular: false,
});

export const AddModal: React.FC<AddModalProps> = ({ typeFilters, taskFilters, onClose, onSubmit: _onSubmit }) => {
  const [closing, setClosing] = useState(false);
  const dismiss = () => setClosing(true);
  const { resolvedTheme } = useTheme();
  const isAmoled = resolvedTheme === "amoled";
  const { user } = useAuth();

  const [entry, setEntry] = useState<PartialEntry>(emptyEntry());
  const [showBackendMsg, setShowBackendMsg] = useState(false);
  const [turnstileToken, setTurnstileToken] = useState<string | null>(() =>
    isSessionHumanVerified() ? "session_verified" : null
  );

  const panelRef = useRef<HTMLDivElement>(null);
  const slide = useRef<Animation | null>(null);

  useLayoutEffect(() => {
    const panel = panelRef.current!;
    const root = document.documentElement;
    const previousGutter = root.style.scrollbarGutter;
    const previousOverflow = document.body.style.overflow;
    const trigger = document.activeElement;
    if (window.innerWidth > root.clientWidth) root.style.scrollbarGutter = "stable";
    document.body.style.overflow = "hidden";
    panel.focus({ preventScroll: true });

    if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches && panel.animate) {
      slide.current = panel.animate(
        [{ transform: "translate3d(100%, 0, 0)" }, { transform: "translate3d(0, 0, 0)" }],
        { duration: 240, easing: "cubic-bezier(0.22, 0.8, 0.3, 1)", fill: "both" },
      );
    }
    const handleKey = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      event.stopPropagation();
      setClosing(true);
    };
    window.addEventListener("keydown", handleKey, true);
    return () => {
      window.removeEventListener("keydown", handleKey, true);
      slide.current?.cancel();
      slide.current = null;
      document.body.style.overflow = previousOverflow;
      root.style.scrollbarGutter = previousGutter;
      if (trigger instanceof HTMLElement) trigger.focus({ preventScroll: true });
    };
  }, []);

  useLayoutEffect(() => {
    if (!closing) return;
    const animation = slide.current;
    if (!animation || animation.currentTime === 0) {
      onClose();
      return;
    }
    animation.onfinish = onClose;
    if (animation.playbackRate > 0) animation.reverse();
    return () => { animation.onfinish = null; };
  }, [closing, onClose]);

  const inputCls = `w-full px-3.5 py-2.5 rounded-md text-[13px] border transition-all ${
    isAmoled
      ? "bg-[#191919] border-white/[0.1] text-white placeholder:text-neutral-500 focus:border-neutral-500 focus:ring-2 focus:ring-neutral-500/20"
      : "bg-white border-neutral-200 text-neutral-900 placeholder:text-neutral-400 focus:border-neutral-500 focus:ring-2 focus:ring-neutral-500/20"
  } focus:outline-none`;

  const labelCls = "text-xs font-medium text-neutral-700 dark:text-neutral-300 mb-1.5 block";


  const set = (patch: Partial<PartialEntry>) => setEntry((p) => ({ ...p, ...patch }));

  const addCitation = () =>
    set({ citations: [...(entry.citations ?? []), { text: "", url: "" }] });

  const removeCitation = (i: number) =>
    set({ citations: (entry.citations ?? []).filter((_, idx) => idx !== i) });

  const updateCitation = (i: number, field: "text" | "url", value: string) => {
    const updated = [...(entry.citations ?? [])];
    updated[i] = { ...updated[i], [field]: value };
    set({ citations: updated });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!entry.name || !entry.summary) return;
    if (!turnstileToken) return;
    
    setShowBackendMsg(true);
    try {
      const { insertEntry } = await import('../lib/supabase');
      
      const toSubmit = { ...entry };
      const userKey = user ? (user.id.startsWith("supabase_") ? user.id : `supabase_${user.id}`) : null;
      
      const inserted = (await insertEntry(toSubmit, userKey || undefined)) as PartialEntry[] | null;
      
      if (inserted && inserted.length > 0) {
        _onSubmit(inserted[0]);
      } else {
        _onSubmit(entry);
      }
    } catch (err) {
      console.error("Failed to insert entry:", err);
      _onSubmit(entry);
    } finally {
      setShowBackendMsg(false);
      onClose();
    }
  };

  return (
    <div
      className="submit-overlay fixed inset-0 z-[110] flex justify-end overflow-clip bg-black/50"
      data-closing={closing}
      onClick={(e) => { if (e.target === e.currentTarget) dismiss(); }}
    >
      <div ref={panelRef} tabIndex={-1} role="dialog" aria-modal="true" aria-labelledby="add-title" className={`relative flex outline-none h-full w-full max-w-xl flex-col overflow-hidden border-l shadow-xl ${
        isAmoled
          ? "bg-[#121212] border-white/[0.08] text-white"
          : "bg-white border-neutral-200/90 text-neutral-900"
      }`}>

        <header className="flex shrink-0 items-start justify-between border-b border-neutral-200 px-5 py-5 sm:px-7 dark:border-white/10">
          <div>
            <h2 id="add-title" className="text-xl font-semibold tracking-tight">Submit a resource</h2>
            <p className="mt-1 text-sm text-neutral-600 dark:text-neutral-400">Only the name and description are required.</p>
          </div>
          <button
            type="button"
            onClick={dismiss}
            className="w-8 h-8 flex items-center justify-center rounded-md hover:bg-neutral-200/70 dark:hover:bg-white/[0.08] text-neutral-500 hover:text-neutral-900 dark:hover:text-white transition-colors cursor-pointer"
            aria-label="Close submission form"
          >
            <X size={16} />
          </button>
        </header>

        {/* ── Form Body ── */}
        <form
          onSubmit={handleSubmit}
          className="flex min-h-0 flex-1 flex-col"
        >
          <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 py-5 sm:px-7">
            <div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="resource-name" className={labelCls}>Resource name *</label>
                <input required type="text" id="resource-name" value={entry.name ?? ""} onChange={(e) => set({ name: e.target.value })} className={inputCls} placeholder="e.g. DeepSeek-V3" />

              </div>
              <div>
                <label htmlFor="resource-org" className={labelCls}>Creator or organization</label>
                <input type="text" id="resource-org" value={entry.org ?? ""} onChange={(e) => set({ org: e.target.value })} className={inputCls} placeholder="e.g. Mistral AI" />

              </div>
              <div>
                <label htmlFor="resource-type" className={labelCls}>Resource type</label>
                <select id="resource-type" value={entry.type ?? "Model"} onChange={(e) => set({ type: e.target.value as Entry["type"] })} className={inputCls}>
                  {typeFilters.filter((f) => f !== "All").map((f) => <option key={f} className="bg-white dark:bg-[#191919] text-neutral-900 dark:text-white">{f}</option>)}
                </select>
              </div>
              <div>
                <label htmlFor="resource-task" className={labelCls}>Main task</label>
                <select id="resource-task" value={entry.task ?? "NLP"} onChange={(e) => set({ task: e.target.value as Entry["task"] })} className={inputCls}>
                  {taskFilters.filter((f) => f !== "All Tasks").map((f) => <option key={f} className="bg-white dark:bg-[#191919] text-neutral-900 dark:text-white">{f}</option>)}
                </select>
              </div>
            </div>
              <div className="mt-4">
                <label htmlFor="resource-summary" className={labelCls}>Description *</label>
                <textarea required rows={2} id="resource-summary" value={entry.summary ?? ""} onChange={(e) => set({ summary: e.target.value })} className={`${inputCls} resize-none`} placeholder="What does it do?" />
              </div>
          </div>

          {/* Section 2: Technical Specifications */}
            <div className="mt-6 border-t border-neutral-200 pt-5 dark:border-white/10">
              <h3 className="mb-4 text-base font-semibold">Technical details</h3>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label htmlFor="resource-size" className={labelCls}>Size</label>
                <input type="text" id="resource-size" value={entry.size ?? ""} onChange={(e) => set({ size: e.target.value })} className={inputCls} placeholder="e.g. 70B params" />
              </div>
              <div>
                <label htmlFor="resource-license" className={labelCls}>License</label>
                <input type="text" id="resource-license" value={entry.license ?? ""} onChange={(e) => set({ license: e.target.value })} className={inputCls} placeholder="e.g. Apache-2.0" />
              </div>
              <div>
                <label htmlFor="resource-year" className={labelCls}>Release year</label>
                <input type="number" id="resource-year" value={entry.year ?? new Date().getFullYear()} onChange={(e) => set({ year: parseInt(e.target.value, 10) || new Date().getFullYear() })} className={inputCls} min={1990} max={2099} />
              </div>
            </div>

            <div className="mt-4">
              <label htmlFor="resource-architecture" className={labelCls}>Architecture</label>
              <input type="text" id="resource-architecture" value={entry.architecture ?? ""} onChange={(e) => set({ architecture: e.target.value })} className={inputCls} placeholder="How does it work?" />

            </div>
          </div>

          {/* Section 3: Documentation & Overview */}
            <div className="mt-6 border-t border-neutral-200 pt-5 dark:border-white/10">
              <h3 className="mb-4 text-base font-semibold">Documentation and usage</h3>

            <div className="space-y-4">

              <div>
                <label htmlFor="resource-url" className={labelCls}>Documentation or project link</label>
                <input type="url" id="resource-url" value={entry.url ?? ""} onChange={(e) => set({ url: e.target.value })} className={inputCls} placeholder="https://github.com/..." />
              </div>

              <div>
                <label htmlFor="resource-usage" className={labelCls}>Code example</label>
                <textarea rows={3} id="resource-usage" value={entry.usage ?? ""} onChange={(e) => set({ usage: e.target.value })} className={`${inputCls} font-mono resize-none text-xs`} placeholder="# Code snippet or API request..." />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="resource-benchmarks" className={labelCls}>Benchmarks</label>
                  <input type="text" id="resource-benchmarks" value={entry.benchmarks ?? ""} onChange={(e) => set({ benchmarks: e.target.value })} className={inputCls} placeholder="e.g. MMLU: 88.5%, HumanEval: 91%" />
                </div>
                <div>
                  <label htmlFor="resource-limitations" className={labelCls}>Limitations</label>
                  <input type="text" id="resource-limitations" value={entry.limitations ?? ""} onChange={(e) => set({ limitations: e.target.value })} className={inputCls} placeholder="e.g. High VRAM requirement (48GB+)" />
                </div>
              </div>
            </div>
          </div>

          {/* Section 4: Citations & Spotlight */}
            <div className="mt-6 border-t border-neutral-200 pt-5 dark:border-white/10">
            <div className="flex items-center justify-between mb-3.5">
              <div className="flex items-center gap-2">

                <h3 className="text-sm font-semibold text-neutral-900 dark:text-white">Sources</h3>
              </div>
              <button 
                type="button" 
                onClick={addCitation} 
                className="inline-flex items-center gap-1.5 text-xs font-medium px-3 py-1.5 rounded-md border border-neutral-200 dark:border-white/[0.1] bg-white dark:bg-white/[0.04] text-neutral-700 dark:text-neutral-200 hover:bg-neutral-100 dark:hover:bg-white/[0.08] transition-all cursor-pointer"
              >
                <Plus size={11} /> Add source
              </button>
            </div>

            {(entry.citations ?? []).length === 0 ? (
              <p className="text-xs text-neutral-500 dark:text-neutral-400 italic mb-4">Add links to research papers or other references.</p>
            ) : (
              <div className="space-y-2 mb-4">
                {(entry.citations ?? []).map((c, i) => (
                  <div key={i} className="flex gap-2 items-start">
                    <div className="flex-1 space-y-1.5">
                      <input type="text" aria-label="Source title" value={c.text} onChange={(e) => updateCitation(i, "text", e.target.value)} className={inputCls} placeholder="Paper title / Authors (e.g. Vaswani et al.)" />
                      <input type="url" aria-label="Source URL" value={c.url} onChange={(e) => updateCitation(i, "url", e.target.value)} className={inputCls} placeholder="https://arxiv.org/abs/..." />
                    </div>
                    <button type="button" aria-label="Remove source" onClick={() => removeCitation(i)} className="mt-1 w-7 h-7 flex items-center justify-center rounded-md bg-rose-500/10 text-rose-500 hover:bg-rose-500/20 transition-colors shrink-0 cursor-pointer">
                      <X size={12} />
                    </button>
                  </div>
                ))}
              </div>
            )}

            {/* Spotlight Switch */}
            <div className="pt-3.5 border-t border-neutral-200/80 dark:border-white/[0.08] flex items-center justify-between gap-4">
              <div>
                <span className="text-xs font-medium text-neutral-800 dark:text-neutral-200 block">Feature this resource</span>
                <span className="text-[11px] text-neutral-500 dark:text-neutral-400 block">Include it in featured search results.</span>
              </div>
              <label className="relative inline-flex items-center cursor-pointer shrink-0">
                <input type="checkbox" aria-label="Feature this resource" checked={!!entry.popular} onChange={(e) => set({ popular: e.target.checked })} className="sr-only peer" />
                <div className="w-11 h-6 bg-neutral-200 peer-focus:outline-none rounded-full peer dark:bg-white/10 peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-neutral-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all dark:border-neutral-600 peer-checked:bg-black dark:peer-checked:bg-white dark:peer-checked:after:bg-black peer-focus-visible:ring-2 peer-focus-visible:ring-neutral-400"></div>
              </label>
            </div>
          </div>

          {/* Cloudflare Turnstile Human Verification */}
          {!turnstileToken && (
            <div className="p-4 rounded-2xl border border-neutral-200/80 dark:border-white/[0.08] bg-neutral-50/70 dark:bg-[#191919]">
              <div className="text-xs font-semibold text-neutral-800 dark:text-neutral-200 mb-2 text-center">
                Cloudflare Security Verification
              </div>
              <TurnstileWidget
                action="submit_resource"
                onVerify={(token) => setTurnstileToken(token)}
                onExpire={() => setTurnstileToken(null)}
              />
            </div>
          )}

          {/* Backend Progress Message */}
          {showBackendMsg && (
            <div className="mt-4 flex items-center gap-2 text-sm">
              <Server size={16} className="shrink-0 animate-pulse" />
              <span>Sending your submission…</span>
            </div>
          )}

          </div>
          <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-t border-neutral-200 px-5 py-4 sm:px-7 dark:border-white/10">
            <a 
              href="https://github.com/frozenofcl/AiVerse#contributing" 
              target="_blank" 
              rel="noreferrer" 
              className="inline-flex items-center gap-1 text-xs font-medium text-neutral-600 dark:text-neutral-300 hover:text-black dark:hover:text-white hover:underline"
            >
              <HelpCircle size={13} />
              <span>Guidelines</span>
            </a>
            <div className="flex items-center gap-2">
              <button 
                type="button" 
                onClick={dismiss}
                className="px-4 py-2 rounded-md text-xs font-medium border border-neutral-200 dark:border-white/[0.08] text-neutral-700 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-white/[0.06] transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button 
                type="submit" 
                disabled={closing || showBackendMsg || !turnstileToken}
                className="account-primary"
              >
                {showBackendMsg ? "Submitting…" : "Submit"}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};

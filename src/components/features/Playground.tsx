import React, { useState } from "react";
import { useAuth } from "../AuthContext";
import { getSessionTurnstileToken } from "../../lib/turnstile";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import {
  Lock,
  Play,
  ChevronDown,
  ChevronUp,
  Check,
  Copy,
  Clock,
  Sparkles,
  Info,
  Trash2,
  Terminal,
  Sliders,
} from "lucide-react";

interface ModelResponse {
  modelId: string;
  modelLabel: string;
  output: string;
  loading: boolean;
  error: string | null;
  latencyMs: number | null;
}

const MODELS = [
  { id: "openai/gpt-oss-20b", label: "GPT OSS 20B", badge: "Fast", org: "OpenAI OSS" },
  { id: "openai/gpt-oss-120b", label: "GPT OSS 120B", badge: "Frontier", org: "OpenAI OSS" },
  { id: "qwen/qwen3.6-27b", label: "Qwen 3.6 27B", badge: "Reasoning", org: "Alibaba" },
  { id: "groq/compound", label: "Groq Compound", badge: "LPU", org: "Groq" },
];

const TEMPLATES = [
  {
    title: "Refactor & explain code",
    system: "You are an expert software engineer. Refactor the provided code to be concise and performant, then explain the changes.",
    prompt: "function bubbleSort(arr) {\n  let len = arr.length;\n  for (let i = 0; i < len; i++) {\n    for (let j = 0; j < len - 1 - i; j++) {\n      if (arr[j] > arr[j + 1]) {\n        let temp = arr[j];\n        arr[j] = arr[j + 1];\n        arr[j + 1] = temp;\n      }\n    }\n  }\n  return arr;\n}",
  },
  {
    title: "SQL query to English",
    system: "You are a database administrator. Translate the SQL query into plain English, step by step.",
    prompt: "SELECT u.id, u.username, COUNT(b.id) AS total_bookmarks\nFROM users u\nLEFT JOIN user_bookmarks b ON u.user_key = b.user_key\nWHERE b.created_at > NOW() - INTERVAL '30 days'\nGROUP BY u.id, u.username\nHAVING COUNT(b.id) > 5\nORDER BY total_bookmarks DESC;",
  },
  {
    title: "Generate structured JSON",
    system: "You are a structured data generator. Return ONLY a valid JSON array of objects. Do not include any explanation or extra text. Each object must have fields: 'name', 'developer', and 'primaryUse'.",
    prompt: "Create JSON data for the 3 most popular machine learning frameworks.",
  },
  {
    title: "AI model comparison",
    system: "You are an AI research consultant. Compare PyTorch and TensorFlow in terms of debugging experience, production deployment, and community adoption.",
    prompt: "Provide a brief comparative summary of PyTorch and TensorFlow.",
  },
];

export const Playground: React.FC = () => {
  const { user, openAuthModal } = useAuth();

  const [prompt, setPrompt] = useState("");
  const [systemInstruction, setSystemInstruction] = useState("");
  const [selectedModels, setSelectedModels] = useState<string[]>([
    "openai/gpt-oss-20b",
    "openai/gpt-oss-120b",
  ]);
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [openTemplates, setOpenTemplates] = useState(false);
  const [copiedIndex, setCopiedIndex] = useState<string | null>(null);

  const [responses, setResponses] = useState<Record<string, ModelResponse>>({});

  const toggleModel = (id: string) => {
    setSelectedModels((prev) => {
      if (prev.includes(id)) {
        if (prev.length === 1) return prev;
        return prev.filter((m) => m !== id);
      }
      if (prev.length === 3) return prev;
      return [...prev, id];
    });
  };

  const applyTemplate = (tpl: (typeof TEMPLATES)[number]) => {
    setSystemInstruction(tpl.system);
    setPrompt(tpl.prompt);
    setOpenTemplates(false);
  };

  const handleCopy = (text: string, modelId: string) => {
    navigator.clipboard.writeText(text);
    setCopiedIndex(modelId);
    setTimeout(() => setCopiedIndex(null), 1500);
  };

  const handleRun = async () => {
    if (!prompt.trim()) return;

    const initialResponses: Record<string, ModelResponse> = {};
    selectedModels.forEach((modelId) => {
      const modelInfo = MODELS.find((m) => m.id === modelId);
      initialResponses[modelId] = {
        modelId,
        modelLabel: modelInfo?.label || modelId,
        output: "",
        loading: true,
        error: null,
        latencyMs: null,
      };
    });
    setResponses(initialResponses);

    selectedModels.forEach(async (modelId) => {
      const startTime = performance.now();
      try {
        const res = await fetch("/api/chat", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            messages: [{ role: "user", content: prompt }],
            model: modelId,
            systemInstruction: systemInstruction.trim() || undefined,
            turnstileToken: getSessionTurnstileToken() || undefined,
          }),
        });

        const endTime = performance.now();
        const data = await res.json();

        if (!res.ok) {
          throw new Error(data.content || data.error || "Failed to generate response");
        }

        setResponses((prev) => ({
          ...prev,
          [modelId]: {
            ...prev[modelId],
            loading: false,
            output: data.content,
            latencyMs: Math.round(endTime - startTime),
          },
        }));
      } catch (err: unknown) {
        const message = err instanceof Error ? err.message : "An unexpected error occurred";
        setResponses((prev) => ({
          ...prev,
          [modelId]: {
            ...prev[modelId],
            loading: false,
            error: message,
          },
        }));
      }
    });
  };

  const isAnyLoading = Object.values(responses).some((r) => r.loading);

  return (
    <section
      id="playground"
      className="relative rounded-lg border border-neutral-200 dark:border-white/10 bg-white dark:bg-[#121212] text-neutral-900 dark:text-neutral-100 scroll-mt-24 overflow-hidden"
    >
      {/* Sign-in gate */}
      {!user && (
        <div className="absolute inset-0 z-20 flex flex-col items-center justify-center p-6 text-center backdrop-blur-sm bg-white/95 dark:bg-neutral-950/95">
          <div className="w-11 h-11 rounded-lg flex items-center justify-center mb-4 border border-neutral-200 dark:border-white/10 bg-neutral-50 dark:bg-[#191919] text-neutral-900 dark:text-white">
            <Lock size={18} />
          </div>
          <h3 className="text-lg sm:text-xl font-semibold tracking-[-0.02em] text-neutral-950 dark:text-white mb-1.5">
            Model Playground
          </h3>
          <p className="text-xs sm:text-sm mb-6 max-w-md leading-relaxed text-neutral-600 dark:text-neutral-400">
            Sign in to run the same prompt across multiple models and compare outputs and latency.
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
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-6 pb-5 border-b border-neutral-200 dark:border-white/10 text-left">
          <div className="flex items-start gap-3">
            <div className="w-8 h-8 rounded-md border border-neutral-200 dark:border-white/10 bg-neutral-50 dark:bg-[#191919] text-neutral-800 dark:text-neutral-200 flex items-center justify-center shrink-0 mt-0.5">
              <Terminal size={16} />
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-semibold tracking-[-0.02em] text-neutral-950 dark:text-white">
                Model Playground
              </h2>
              <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-0.5">
                Send one prompt to up to three models and compare their responses and timing.
              </p>
            </div>
          </div>

          <div className="relative self-start sm:self-auto">
            <button
              type="button"
              onClick={() => setOpenTemplates((prev) => !prev)}
              className="flex items-center gap-2 px-3 py-2 rounded-md text-xs font-medium border border-neutral-300 dark:border-white/15 bg-white dark:bg-[#191919] text-neutral-800 dark:text-neutral-200 hover:bg-neutral-50 dark:hover:bg-white/[0.06] transition-colors cursor-pointer"
            >
              <Sparkles size={13} className="text-neutral-500 dark:text-neutral-400" />
              <span>Templates</span>
              <ChevronDown size={13} className={`text-neutral-400 transition-transform ${openTemplates ? "rotate-180" : ""}`} />
            </button>
            {openTemplates && (
              <>
                <div
                  className="fixed inset-0 z-20"
                  onClick={() => setOpenTemplates(false)}
                />
                <div className="absolute right-0 mt-1.5 w-60 rounded-lg border border-neutral-200 dark:border-white/15 bg-white dark:bg-[#141414] p-1.5 z-30 shadow-xl">
                  <p className="text-[10px] font-medium uppercase tracking-wider px-2.5 py-1 text-neutral-400">
                    Prompt templates
                  </p>
                  <ul className="space-y-0.5 list-none p-0 m-0">
                    {TEMPLATES.map((tpl) => (
                      <li key={tpl.title}>
                        <button
                          type="button"
                          onClick={() => applyTemplate(tpl)}
                          className="w-full text-left px-2.5 py-2 text-xs font-medium rounded-md text-neutral-800 dark:text-neutral-200 hover:bg-neutral-100 dark:hover:bg-white/[0.06] transition-colors cursor-pointer"
                        >
                          {tpl.title}
                        </button>
                      </li>
                    ))}
                  </ul>
                </div>
              </>
            )}
          </div>
        </div>

        {/* Workspace */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Controls Column */}
          <div className="lg:col-span-4 xl:col-span-3 space-y-5 text-left">
            {/* Active models */}
            <div>
              <div className="flex items-center justify-between mb-2">
                <label className="text-[11px] font-medium text-neutral-600 dark:text-neutral-400">
                  Models (select 1–3)
                </label>
                <span className="text-[11px] font-mono text-neutral-500 tabular-nums">
                  {selectedModels.length}/3
                </span>
              </div>
              <div className="flex flex-col gap-1.5">
                {MODELS.map((model) => {
                  const isSelected = selectedModels.includes(model.id);
                  return (
                    <button
                      key={model.id}
                      type="button"
                      onClick={() => toggleModel(model.id)}
                      className={`flex items-center justify-between w-full px-3 py-2 rounded-md border text-xs font-medium text-left cursor-pointer transition-colors ${
                        isSelected
                          ? "bg-neutral-950 border-neutral-950 text-white dark:bg-white dark:border-white dark:text-neutral-950 font-semibold"
                          : "border-neutral-200 dark:border-white/10 bg-neutral-50/70 dark:bg-[#191919] text-neutral-700 dark:text-neutral-300 hover:border-neutral-400 dark:hover:border-white/25"
                      }`}
                    >
                      <span className="truncate pr-2">{model.label}</span>
                      <span
                        className={`text-[10px] font-mono px-1.5 py-0.5 rounded shrink-0 ${
                          isSelected
                            ? "bg-white/15 text-white dark:bg-black/10 dark:text-neutral-900"
                            : "bg-white dark:bg-[#121212] text-neutral-500 dark:text-neutral-400 border border-neutral-200 dark:border-white/[0.06]"
                        }`}
                      >
                        {model.badge}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Prompt */}
            <div className="flex flex-col">
              <div className="flex items-center justify-between mb-2">
                <label className="text-[11px] font-medium text-neutral-600 dark:text-neutral-400">
                  Prompt
                </label>
                {prompt && (
                  <button
                    type="button"
                    onClick={() => setPrompt("")}
                    className="text-[11px] text-neutral-500 hover:text-rose-600 dark:hover:text-rose-400 transition-colors flex items-center gap-0.5 cursor-pointer"
                  >
                    <Trash2 size={11} /> Clear
                  </button>
                )}
              </div>
              <textarea
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
                placeholder="Enter a prompt to test across selected models..."
                rows={5}
                className="w-full px-3 py-2.5 rounded-md border border-neutral-300 dark:border-white/15 bg-white dark:bg-[#191919] text-neutral-950 dark:text-white placeholder:text-neutral-400 text-xs leading-relaxed resize-none outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/15 transition-colors"
              />
            </div>

            {/* System Instructions */}
            <div className="border border-neutral-200 dark:border-white/10 rounded-md overflow-hidden bg-neutral-50/70 dark:bg-[#191919]">
              <button
                type="button"
                onClick={() => setShowAdvanced((prev) => !prev)}
                className="flex items-center justify-between w-full px-3 py-2 text-xs font-medium text-neutral-800 dark:text-neutral-200 cursor-pointer hover:bg-neutral-100/70 dark:hover:bg-white/[0.04]"
              >
                <span className="flex items-center gap-2">
                  <Sliders size={12} className="text-neutral-500 dark:text-neutral-400" />
                  <span>System instructions</span>
                  {systemInstruction.trim() && (
                    <span className="w-1.5 h-1.5 rounded-full bg-neutral-950 dark:bg-white" />
                  )}
                </span>
                {showAdvanced ? <ChevronUp size={13} /> : <ChevronDown size={13} />}
              </button>

              {showAdvanced && (
                <div className="p-3 border-t border-neutral-200 dark:border-white/[0.08] space-y-2 animate-[fadeIn_0.15s_ease-out]">
                  <textarea
                    value={systemInstruction}
                    onChange={(e) => setSystemInstruction(e.target.value)}
                    placeholder="Describe how the model should answer…"
                    rows={3}
                    className="w-full px-3 py-2 rounded-md border border-neutral-200 dark:border-white/10 bg-white dark:bg-[#121212] text-neutral-950 dark:text-white placeholder:text-neutral-400 text-xs leading-relaxed resize-none outline-none focus:border-indigo-500"
                  />
                  <div className="flex items-start gap-1.5">
                    <Info size={11} className="mt-0.5 shrink-0 text-neutral-400" />
                    <p className="text-[10.5px] leading-relaxed text-neutral-500 dark:text-neutral-400">
                      Guides tone and constraints before the prompt is processed.
                    </p>
                  </div>
                </div>
              )}
            </div>

            {/* Run button */}
            <button
              type="button"
              onClick={handleRun}
              disabled={!prompt.trim() || selectedModels.length === 0 || isAnyLoading}
              className="w-full flex items-center justify-center gap-2 py-2.5 rounded-md text-xs font-semibold bg-neutral-950 hover:bg-neutral-800 text-white dark:bg-white dark:hover:bg-neutral-200 dark:text-neutral-950 disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer transition-colors"
            >
              <Play size={12} fill="currentColor" />
              <span>{isAnyLoading ? "Running..." : "Run prompt"}</span>
            </button>
          </div>

          {/* Outputs Grid */}
          <div className="lg:col-span-8 xl:col-span-9">
            {Object.keys(responses).length === 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 h-full min-h-64">
                {selectedModels.map((modelId) => {
                  const mInfo = MODELS.find((m) => m.id === modelId);
                  return (
                    <div
                      key={modelId}
                      className="flex flex-col justify-between rounded-lg border border-dashed border-neutral-300 dark:border-white/15 p-5 text-left bg-neutral-50/50 dark:bg-[#161616]"
                    >
                      <div>
                        <div className="flex items-center justify-between gap-2 mb-1.5">
                          <h3 className="text-sm font-semibold text-neutral-950 dark:text-white">
                            {mInfo?.label || modelId}
                          </h3>
                          <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-white dark:bg-[#121212] border border-neutral-200 dark:border-white/10 text-neutral-500 dark:text-neutral-400">
                            {mInfo?.badge}
                          </span>
                        </div>
                        <p className="text-xs text-neutral-500 dark:text-neutral-400">
                          {mInfo?.org} · Ready for execution
                        </p>
                      </div>
                      <span className="text-[11px] font-mono text-neutral-400 dark:text-neutral-500">
                        Waiting for prompt…
                      </span>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div
                className="grid gap-4 h-full"
                style={{
                  gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))",
                }}
              >
                {selectedModels.map((modelId) => {
                  const resp = responses[modelId];
                  if (!resp) return null;

                  return (
                    <div
                      key={modelId}
                      className="flex flex-col rounded-lg border border-neutral-200 dark:border-white/10 overflow-hidden text-left bg-white dark:bg-[#0d0d0d]"
                    >
                      <header className="px-4 py-3 border-b border-neutral-200 dark:border-white/[0.08] bg-neutral-50 dark:bg-[#191919] flex items-center justify-between shrink-0">
                        <div className="min-w-0 pr-2">
                          <h3 className="text-xs sm:text-sm font-semibold text-neutral-950 dark:text-white truncate">
                            {resp.modelLabel}
                          </h3>
                          {resp.latencyMs !== null && (
                            <div className="flex items-center gap-2 mt-0.5 text-[10px] font-mono text-neutral-500 dark:text-neutral-400 tabular-nums">
                              <span className="inline-flex items-center gap-1 text-neutral-800 dark:text-neutral-200">
                                <Clock size={10} />
                                {(resp.latencyMs / 1000).toFixed(2)}s
                              </span>
                              <span>·</span>
                              <span>{resp.output.length} chars</span>
                            </div>
                          )}
                        </div>

                        {resp.output && (
                          <button
                            type="button"
                            onClick={() => handleCopy(resp.output, modelId)}
                            className="p-1.5 rounded-md border border-neutral-200 dark:border-white/10 bg-white dark:bg-[#121212] text-neutral-500 dark:text-neutral-300 hover:text-neutral-950 dark:hover:text-white transition-colors cursor-pointer shrink-0"
                            title="Copy response"
                            aria-label="Copy response"
                          >
                            {copiedIndex === modelId ? (
                              <Check size={13} className="text-emerald-600 dark:text-emerald-400" />
                            ) : (
                              <Copy size={13} />
                            )}
                          </button>
                        )}
                      </header>

                      <div className="p-4 flex-1 overflow-y-auto max-h-125 min-h-64 no-scrollbar">
                        {resp.loading ? (
                          <div className="space-y-3 animate-pulse">
                            <div className="h-3 bg-neutral-200/70 dark:bg-white/[0.07] rounded w-full" />
                            <div className="h-3 bg-neutral-200/70 dark:bg-white/[0.07] rounded w-[85%]" />
                            <div className="h-3 bg-neutral-200/70 dark:bg-white/[0.07] rounded w-[70%]" />
                          </div>
                        ) : resp.error ? (
                          <div className="p-3 rounded-md border border-rose-200 dark:border-rose-500/25 bg-rose-50 dark:bg-rose-500/10 text-rose-700 dark:text-rose-300 text-xs">
                            {resp.error}
                          </div>
                        ) : (
                          <div className="prose prose-sm dark:prose-invert max-w-none text-xs leading-relaxed text-neutral-800 dark:text-neutral-200">
                            <ReactMarkdown remarkPlugins={[remarkGfm]}>
                              {resp.output}
                            </ReactMarkdown>
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
};

import { safeHttpUrl } from '../../shared/lib/safeHttpUrl';
import { EntryLogo } from "../../shared/ui/EcosystemLogo";
import React, { useState, useEffect, useMemo, useRef } from "react";
import {
  Star,
  ExternalLink,
  Copy,
  Check,
  Bookmark,
  ChevronDown,
  AlertTriangle,
  Sparkles,
  BarChart3,
  Code2,
  MessageSquare,
  ShieldCheck,
  Cpu,
  Terminal,
  ShieldAlert,
  ArrowLeft,
  ArrowRight,
  Globe,
  Share2,
} from "lucide-react";
import { shareUrlForEntry } from "./entryUrl";
import { useAuth } from "../account/AuthContext";
import { useTokens } from "../../shared/lib/theme";
import type { Entry, EntryRatingSummary } from "../../types";
import { EntryFeedback } from "./EntryFeedback";

export interface DetailModalProps {
  entry: Entry;
  onClose: () => void;
  onRatingSummaryChange?: (entryName: string, summary: EntryRatingSummary) => void;
  relatedEntries?: Entry[];
  onSelectRelated?: (entry: Entry) => void;
  isBookmarked?: boolean;
  onToggleBookmark?: () => void;
  compareCandidates?: Entry[];
  onViewProfile?: (username: string) => void;
  onOpenPlayground?: (modelName?: string) => void;
  onViewEcosystem?: (orgName: string) => void;
}

type TabType = "overview" | "specs" | "code" | "reviews";
type CodeLang = "python" | "javascript" | "curl";

const COMPARE_ROWS: { label: string; get: (e: Entry) => string }[] = [
  { label: "Type", get: (e) => e.type },
  { label: "Task", get: (e) => e.task },
  { label: "License", get: (e) => e.license },
  { label: "Year", get: (e) => String(e.year) },
  { label: "Size", get: (e) => e.size },
  { label: "Organization", get: (e) => e.org },
  { label: "Benchmarks", get: (e) => e.benchmarks },
];

function CompareSelect({
  value,
  onChange,
  candidates,
  placeholder,
  className,
}: {
  value: string;
  onChange: (name: string) => void;
  candidates: Entry[];
  placeholder: string;
  className: string;
}) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const selected = candidates.find((c) => c.name === value);

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (e: PointerEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener("pointerdown", onPointerDown);
    return () => document.removeEventListener("pointerdown", onPointerDown);
  }, [open]);

  return (
    <div ref={containerRef} className="relative">
      <button
        id="compare-with"
        type="button"
        onClick={() => setOpen((o) => !o)}
        className={`${className} flex items-center justify-between gap-2 text-left cursor-pointer`}
        aria-expanded={open}
        aria-haspopup="listbox"
      >
        <span className={selected ? "text-neutral-900 dark:text-white" : "text-neutral-500 dark:text-neutral-400"}>
          {selected && <EntryLogo entry={selected} size={20} />}{selected?.name ?? placeholder}
        </span>
        <ChevronDown
          size={15}
          className={`shrink-0 opacity-60 transition-transform ${open ? "rotate-180" : ""}`}
        />
      </button>
      {open && (
        <ul
          role="listbox"
          className="absolute z-30 left-0 right-0 mt-1 max-h-52 overflow-y-auto overscroll-contain rounded-xl border border-neutral-200/90 dark:border-white/[0.1] bg-white dark:bg-[#121212] shadow-2xl"
        >
          <li>
            <button
              type="button"
              role="option"
              aria-selected={!value}
              onClick={() => {
                onChange("");
                setOpen(false);
              }}
              className={`w-full px-3.5 py-2 text-left text-xs transition-colors cursor-pointer ${
                !value
                  ? "bg-neutral-50 dark:bg-neutral-500/15 text-neutral-600 dark:text-neutral-300 font-semibold"
                  : "text-neutral-500 dark:text-neutral-400 hover:bg-neutral-100 dark:hover:bg-white/[0.06]"
              }`}
            >
              {placeholder}
            </button>
          </li>
          {candidates.map((c) => (
            <li key={c.name}>
              <button
                type="button"
                role="option"
                aria-selected={c.name === value}
                onClick={() => {
                  onChange(c.name);
                  setOpen(false);
                }}
                className={`w-full px-3.5 py-2 text-left text-xs transition-colors cursor-pointer ${
                  c.name === value
                    ? "bg-neutral-50 dark:bg-neutral-500/15 text-neutral-600 dark:text-neutral-300 font-semibold"
                    : "text-neutral-700 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-white/[0.06]"
                }`}
              >
                <EntryLogo entry={c} size={20} />{c.name}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function CompareTable({
  left,
  right,
}: {
  left: Entry;
  right: Entry;
}) {
  return (
    <div className="overflow-hidden rounded-lg border border-neutral-200 dark:border-white/10">
      <table className="w-full table-fixed text-left text-sm wrap-anywhere">
        <thead className="bg-neutral-100 dark:bg-white/5">
          <tr>
            <th className="w-1/4 p-2 sm:p-4">Details</th>
            {[left, right].map(item => (
              <th key={item.name} scope="col" className="p-2 sm:p-4">
                <EntryLogo entry={item} size={22} />{item.name}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {COMPARE_ROWS.map(({ label, get }) => (
            <tr key={label} className="border-t border-neutral-200 align-top dark:border-white/10">
              <th scope="row" className="p-2 font-medium text-neutral-600 sm:p-4 dark:text-neutral-400">{label}</th>
              {[left, right].map(item => (
                <td key={item.name} className="p-2 leading-relaxed sm:p-4">{get(item) || "—"}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function generateCodeSnippets(source: Entry): Record<CodeLang, string> {
  // These identifiers appear in JS, Python, shell and JSON literals.
  const identifier = (value: string) => value.replace(/[^a-zA-Z0-9._ /-]/g, '').trim();
  const entry = {
    ...source, name: identifier(source.name), org: identifier(source.org || ''),
    url: safeHttpUrl(source.url).replaceAll("'", '%27'),
  };
  const slug = entry.name.toLowerCase().replace(/[^a-z0-9]+/g, "-");
  const nameLower = entry.name.toLowerCase();
  const orgLower = (entry.org || "").toLowerCase();

  const isOpenAI = orgLower.includes("openai") || nameLower.includes("gpt") || nameLower.includes("o1") || nameLower.includes("o3") || nameLower.includes("whisper") || nameLower.includes("dall-e");
  const isAnthropic = orgLower.includes("anthropic") || nameLower.includes("claude");
  const isDeepSeek = orgLower.includes("deepseek");
  const isGoogle = orgLower.includes("google") || nameLower.includes("gemini") || nameLower.includes("gemma");
  const isMistral = orgLower.includes("mistral");
  const isDataset = entry.type === "Dataset";
  const isFramework = entry.type === "Framework" || entry.type === "Platform";

  let pythonSnippet = entry.usage?.trim() || "";
  const isRealPython =
    pythonSnippet.includes("import ") ||
    pythonSnippet.includes("from ") ||
    pythonSnippet.includes("def ") ||
    pythonSnippet.includes("print(") ||
    pythonSnippet.includes("client =");

  if (!isRealPython) {
    if (isOpenAI) {
      pythonSnippet = `# Python Quickstart with OpenAI SDK
from openai import OpenAI

client = OpenAI()
response = client.chat.completions.create(
    model="${nameLower}",
    messages=[{"role": "user", "content": "Explain core intuition behind this architecture."}]
)
print(response.choices[0].message.content)`;
    } else if (isAnthropic) {
      pythonSnippet = `# Python Quickstart with Anthropic SDK
import anthropic

client = anthropic.Anthropic()
message = client.messages.create(
    model="${nameLower}",
    max_tokens=1024,
    messages=[{"role": "user", "content": "Explain core intuition behind this architecture."}]
)
print(message.content[0].text)`;
    } else if (isDeepSeek) {
      pythonSnippet = `# Python Quickstart with DeepSeek API
from openai import OpenAI
import os

client = OpenAI(
    api_key=os.environ.get("DEEPSEEK_API_KEY"),
    base_url="https://api.deepseek.com"
)
response = client.chat.completions.create(
    model="${nameLower.includes("r1") ? "deepseek-reasoner" : "deepseek-chat"}",
    messages=[{"role": "user", "content": "Explain core intuition behind this architecture."}]
)
print(response.choices[0].message.content)`;
    } else if (isGoogle) {
      pythonSnippet = `# Python Quickstart with Google GenAI SDK
from google import genai

client = genai.Client()
response = client.models.generate_content(
    model="${nameLower.includes("gemini") ? nameLower : "gemini-2.0-flash"}",
    contents="Explain core intuition behind this architecture."
)
print(response.text)`;
    } else if (isMistral) {
      pythonSnippet = `# Python Quickstart with Mistral SDK
from mistralai import Mistral
import os

client = Mistral(api_key=os.environ.get("MISTRAL_API_KEY"))
response = client.chat.complete(
    model="${nameLower.includes("mistral") ? nameLower : "mistral-large-latest"}",
    messages=[{"role": "user", "content": "Explain core intuition behind this architecture."}]
)
print(response.choices[0].message.content)`;
    } else if (isDataset) {
      pythonSnippet = `# Python Quickstart for Dataset: ${entry.name}
from datasets import load_dataset

dataset = load_dataset("${entry.org ? `${entry.org}/${slug}` : slug}")
print(dataset)`;
    } else if (isFramework) {
      pythonSnippet = `# Python Quickstart for ${entry.name}
# Install package: pip install ${slug.replace(/-/g, "_")}
import ${slug.replace(/-/g, "_")}
print("${entry.name} initialized successfully.")`;
    } else {
      pythonSnippet = `# Python Quickstart with Transformers
from transformers import AutoModelForCausalLM, AutoTokenizer
import torch

model_id = "${entry.org ? `${entry.org}/${entry.name}` : entry.name}"
tokenizer = AutoTokenizer.from_pretrained(model_id)
model = AutoModelForCausalLM.from_pretrained(
    model_id,
    torch_dtype=torch.bfloat16,
    device_map="auto"
)
print(f"Loaded {model_id} model.")`;
    }
  }

  let jsSnippet: string;
  if (isOpenAI) {
    jsSnippet = `// Node.js Quickstart with OpenAI SDK
import OpenAI from "openai";

const openai = new OpenAI();
const completion = await openai.chat.completions.create({
  model: "${nameLower}",
  messages: [{ role: "user", content: "Explain core intuition behind this architecture." }],
});
console.log(completion.choices[0].message.content);`;
  } else if (isAnthropic) {
    jsSnippet = `// Node.js Quickstart with Anthropic SDK
import Anthropic from "@anthropic-ai/sdk";

const anthropic = new Anthropic();
const message = await anthropic.messages.create({
  model: "${nameLower}",
  max_tokens: 1024,
  messages: [{ role: "user", content: "Explain core intuition behind this architecture." }],
});
console.log(message.content[0].text);`;
  } else if (isDeepSeek) {
    jsSnippet = `// Node.js Quickstart with DeepSeek API
import OpenAI from "openai";

const openai = new OpenAI({
  baseURL: "https://api.deepseek.com",
  apiKey: process.env.DEEPSEEK_API_KEY,
});

const completion = await openai.chat.completions.create({
  model: "${nameLower.includes("r1") ? "deepseek-reasoner" : "deepseek-chat"}",
  messages: [{ role: "user", content: "Explain core intuition behind this architecture." }],
});
console.log(completion.choices[0].message.content);`;
  } else if (isGoogle) {
    jsSnippet = `// Node.js Quickstart with Google Generative AI
import { GoogleGenerativeAI } from "@google/generative-ai";

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
const model = genAI.getGenerativeModel({ model: "${nameLower.includes("gemini") ? nameLower : "gemini-2.0-flash"}" });
const result = await model.generateContent("Explain core intuition behind this architecture.");
console.log(result.response.text());`;
  } else if (isMistral) {
    jsSnippet = `// Node.js Quickstart with Mistral Client
import { Mistral } from "@mistralai/mistralai";

const client = new Mistral({ apiKey: process.env.MISTRAL_API_KEY });
const response = await client.chat.complete({
  model: "${nameLower.includes("mistral") ? nameLower : "mistral-large-latest"}",
  messages: [{ role: "user", content: "Explain core intuition behind this architecture." }],
});
console.log(response.choices[0].message.content);`;
  } else if (isFramework || isDataset) {
    jsSnippet = `// JavaScript / Node.js for ${entry.name}
// Package: npm install ${slug}
// Documentation: ${entry.url || "https://github.com"}
console.log(${JSON.stringify(`Explore ${entry.name} documentation at: ${entry.url || "official repository"}`)});`;
  } else {
    jsSnippet = `// Node.js Inference via Hugging Face SDK
import { HfInference } from "@huggingface/inference";

const hf = new HfInference(process.env.HF_TOKEN);
const result = await hf.textGeneration({
  model: "${entry.org ? `${entry.org}/${entry.name}` : entry.name}",
  inputs: "Explain core intuition behind this architecture.",
  parameters: { max_new_tokens: 512 },
});
console.log(result.generated_text);`;
  }

  let curlSnippet: string;
  if (isOpenAI) {
    curlSnippet = `# cURL / REST API for OpenAI
curl https://api.openai.com/v1/chat/completions \\
  -H "Content-Type: application/json" \\
  -H "Authorization: Bearer $OPENAI_API_KEY" \\
  -d '{
    "model": "${nameLower}",
    "messages": [{"role": "user", "content": "Explain core intuition behind this architecture."}]
  }'`;
  } else if (isAnthropic) {
    curlSnippet = `# cURL / REST API for Anthropic
curl https://api.anthropic.com/v1/messages \\
  -H "x-api-key: $ANTHROPIC_API_KEY" \\
  -H "anthropic-version: 2023-06-01" \\
  -H "content-type: application/json" \\
  -d '{
    "model": "${nameLower}",
    "max_tokens": 1024,
    "messages": [{"role": "user", "content": "Explain core intuition behind this architecture."}]
  }'`;
  } else if (isDeepSeek) {
    curlSnippet = `# cURL / REST API for DeepSeek
curl https://api.deepseek.com/chat/completions \\
  -H "Content-Type: application/json" \\
  -H "Authorization: Bearer $DEEPSEEK_API_KEY" \\
  -d '{
    "model": "${nameLower.includes("r1") ? "deepseek-reasoner" : "deepseek-chat"}",
    "messages": [{"role": "user", "content": "Explain core intuition behind this architecture."}]
  }'`;
  } else if (isGoogle) {
    curlSnippet = `# cURL / REST API for Google Gemini
curl "https://generativelanguage.googleapis.com/v1beta/models/${nameLower.includes("gemini") ? nameLower : "gemini-2.0-flash"}:generateContent?key=$GEMINI_API_KEY" \\
  -H "Content-Type: application/json" \\
  -d '{
    "contents": [{"parts": [{"text": "Explain core intuition behind this architecture."}]}]
  }'`;
  } else if (isMistral) {
    curlSnippet = `# cURL / REST API for Mistral
curl https://api.mistral.ai/v1/chat/completions \\
  -H "Content-Type: application/json" \\
  -H "Authorization: Bearer $MISTRAL_API_KEY" \\
  -d '{
    "model": "${nameLower.includes("mistral") ? nameLower : "mistral-large-latest"}",
    "messages": [{"role": "user", "content": "Explain core intuition behind this architecture."}]
  }'`;
  } else if (isFramework || isDataset) {
    curlSnippet = `# Check official repository & release metadata
curl -gsL --proto '=http,https' --proto-redir '=http,https' -- '${entry.url || "https://github.com"}' | head -n 30`;
  } else {
    curlSnippet = `# Hugging Face Serverless Inference Code examples
curl 'https://api-inference.huggingface.co/models/${entry.org ? `${entry.org}/${entry.name}` : entry.name}' \\
  -H "Authorization: Bearer $HF_TOKEN" \\
  -H "Content-Type: application/json" \\
  -d '{"inputs": "Explain core intuition behind this architecture."}'

# Or run locally using Ollama:
# ollama run ${slug} "Explain core intuition behind this architecture."`;
  }

  return {
    python: pythonSnippet,
    javascript: jsSnippet,
    curl: curlSnippet,
  };
}

export const DetailModal: React.FC<DetailModalProps> = ({
  entry,
  onClose,
  onRatingSummaryChange,
  relatedEntries = [],
  onSelectRelated,
  isBookmarked,
  onToggleBookmark,
  compareCandidates = [],
  onViewProfile,
  onOpenPlayground,
  onViewEcosystem,
}) => {
  const t = useTokens();
  const { user, openAuthModal } = useAuth();

  const [activeTab, setActiveTab] = useState<TabType>("overview");
  const [activeCodeLang, setActiveCodeLang] = useState<CodeLang>("python");
  const [copied, setCopied] = useState(false);
  const [linkCopied, setLinkCopied] = useState(false);
  const [compareName, setCompareName] = useState("");
  const [trackedEntryName, setTrackedEntryName] = useState(entry.name);

  if (trackedEntryName !== entry.name) {
    setTrackedEntryName(entry.name);
    setCompareName("");
    setActiveTab("overview");
  }

  const isNew = entry.created_at
    ? (new Date().getTime() - new Date(entry.created_at).getTime()) / (1000 * 60 * 60 * 24) <= 2
    : false;

  const compareEntry = useMemo(
    () => compareCandidates.find((e) => e.name === compareName),
    [compareCandidates, compareName],
  );

  const codeSnippets = useMemo(() => generateCodeSnippets(entry), [entry]);
  const selectCls =
    "w-full px-3.5 py-2.5 rounded-lg text-sm border border-neutral-200 dark:border-white/[0.1] bg-white dark:bg-[#191919] text-neutral-900 dark:text-white focus:outline-none focus:border-neutral-500 focus:ring-2 focus:ring-neutral-500/20 transition-all";

  // Keyboard shortcut: Escape to close
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        onClose();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [onClose]);

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [entry.name]);

  const handleCopyCode = () => {
    navigator.clipboard.writeText(codeSnippets[activeCodeLang]);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleShareLink = () => {
    navigator.clipboard.writeText(shareUrlForEntry(entry.name));
    setLinkCopied(true);
    setTimeout(() => setLinkCopied(false), 2000);
  };

  const sourceKey = (url: string) => url.trim().replace(/\/+$/, "");
  const seen = new Set([sourceKey(safeHttpUrl(entry.url))]);
  const sources = entry.citations.filter(({ url }) => {
    if (!safeHttpUrl(url)) return false;
    const key = sourceKey(url);
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
  const showRelated = relatedEntries.length > 0 && Boolean(onSelectRelated);
  const suggestions = compareCandidates
    .filter(candidate => candidate.task === entry.task && candidate.name !== entry.name &&
      !relatedEntries.some(related => related.name === candidate.name))
    .slice(0, 3);

  return (
    <div
      aria-label={`${entry.name} - Technical Specs & Architecture Details`}
      className="w-full flex-1 flex flex-col bg-neutral-50 dark:bg-[#0a0a0a] text-neutral-900 dark:text-neutral-100 transition-colors animate-[fadeIn_0.2s_ease-out]"
    >
      <header className="border-b border-neutral-200/80 bg-white dark:border-white/[0.08] dark:bg-neutral-950">
        <div className="mx-auto grid max-w-7xl grid-cols-[auto_minmax(0,1fr)] items-center gap-x-3 gap-y-4 px-4 py-6 sm:px-6 lg:grid-cols-[auto_minmax(0,1fr)_auto] lg:px-8">
          <div className="flex items-center gap-3">
            <button onClick={onClose} aria-label="Back to catalog" title="Back to catalog (Esc)"
              className="grid size-8 shrink-0 place-items-center rounded-lg border border-neutral-200 hover:bg-neutral-100 dark:border-white/10 dark:hover:bg-white/10">
              <ArrowLeft size={16} />
            </button>
            <EntryLogo entry={entry} size={40} />
          </div>
          <div className="flex min-w-0 flex-wrap items-center gap-2.5 wrap-anywhere">
            <h1 className="text-xl sm:text-2xl lg:text-[26px] font-bold tracking-tight text-neutral-900 dark:text-white leading-tight">
              {entry.name}
            </h1>

            {isNew && (
              <span className="inline-flex items-center text-[9px] font-black uppercase px-2.5 py-0.5 rounded-full bg-neutral-500/15 text-neutral-600 dark:text-neutral-300 border border-neutral-500/25 animate-pulse">
                NEW
              </span>
            )}

            {entry.popular && (
              <span className={`inline-flex items-center gap-1 text-[10px] font-bold px-2.5 py-0.5 rounded-full border ${t.popular}`}>
                <Star size={9} className="fill-current text-amber-400" /> Popular
              </span>
            )}
          </div>
          <div className="col-span-full flex flex-wrap items-center gap-2 lg:col-span-1 [&>a]:h-8 [&>button]:h-8">
          {safeHttpUrl(entry.url) && (
            <a
              href={safeHttpUrl(entry.url)}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl text-xs font-semibold border border-neutral-200 dark:border-white/[0.1] bg-white dark:bg-[#191919] text-neutral-700 dark:text-neutral-200 hover:bg-neutral-50 dark:hover:bg-white/[0.06] transition-all shadow-2xs"
            >
              <Globe size={13} />
              <span>Official link</span>
              <ExternalLink size={11} className="opacity-60" />
            </a>
          )}
            {onOpenPlayground && (
              <button
                onClick={() => {
                  if (!user) {
                    openAuthModal("signin");
                  } else {
                    onOpenPlayground(entry.name);
                  }
                }}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold bg-neutral-950 text-white hover:bg-neutral-800 dark:bg-white dark:text-neutral-950 dark:hover:bg-neutral-200 transition-all cursor-pointer"
                aria-label="Open in Playground"
              >
                <Terminal size={12} />
                <span className="hidden sm:inline">Open in Playground</span>
              </button>
            )}

            <button
              onClick={handleShareLink}
              aria-label={linkCopied ? "Link copied" : "Share link"}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-xs font-medium border transition-all cursor-pointer ${
                linkCopied
                  ? "bg-neutral-50 dark:bg-neutral-500/15 text-neutral-600 dark:text-neutral-300 border-neutral-200 dark:border-neutral-500/30"
                  : "border-neutral-200 dark:border-white/[0.1] bg-white dark:bg-[#191919] text-neutral-600 dark:text-neutral-300 hover:text-neutral-900 dark:hover:text-white hover:bg-neutral-50 dark:hover:bg-white/[0.06]"
              }`}
            >
              {linkCopied ? <Check size={12} /> : <Share2 size={12} />}
              <span className="hidden md:inline">{linkCopied ? "Copied" : "Share"}</span>
            </button>

            {onToggleBookmark && (
              <button
                onClick={() => {
                  if (!user) {
                    openAuthModal("signin");
                  } else {
                    onToggleBookmark();
                  }
                }}
                title={isBookmarked ? "Remove bookmark" : "Bookmark this resource"}
                className={`w-8 h-8 flex items-center justify-center rounded-xl border transition-all cursor-pointer ${
                  isBookmarked
                    ? "bg-amber-500/15 border-amber-500/40 text-amber-500"
                    : "border-neutral-200 dark:border-white/[0.1] bg-white dark:bg-[#191919] text-neutral-500 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-white hover:bg-neutral-50 dark:hover:bg-white/[0.06]"
                }`}
              >
                <Bookmark size={13} className={isBookmarked ? "fill-current" : ""} />
              </button>
            )}
          </div>
          <div className="col-span-full min-w-0 wrap-anywhere lg:col-start-2">
            <div className="mb-2 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-neutral-600 dark:text-neutral-400">
              {entry.org && (onViewEcosystem ? (
                <button className="font-medium text-neutral-900 hover:underline dark:text-neutral-100"
                  onClick={() => { onClose(); onViewEcosystem(entry.org); }}>{entry.org}</button>
              ) : <span>{entry.org}</span>)}
              <span>{entry.type} · {entry.task}</span>
              {entry.year > 0 && <span>{entry.year}</span>}
              {entry.size && !["N/A", "Unknown"].includes(entry.size) && <span>{entry.size}</span>}
              {entry.license && <span className="inline-flex items-center gap-1.5"><ShieldCheck size={14} />{entry.license}</span>}
            </div>

            <p className="text-[15px] leading-relaxed text-neutral-600 dark:text-neutral-300 max-w-3xl pt-1">
              {entry.description || entry.summary}
            </p>
          </div>
        </div>
      </header>

      {/* 3. Control Plane Tabs Bar */}
      <div className="border-b border-neutral-200/80 dark:border-white/[0.08] bg-white/95 dark:bg-[#0a0a0a] transition-colors">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-1 sm:gap-2 overflow-x-auto scrollbar-none" role="tablist">
            {[
              { id: "overview", label: "Overview", icon: Sparkles },
              { id: "specs", label: "Benchmarks", icon: BarChart3 },
              { id: "code", label: "Code examples", icon: Code2 },
              { id: "reviews", label: "Reviews", icon: MessageSquare },
            ].map(({ id, label, icon: TabIcon }) => {
              const isActive = activeTab === id;
              return (
                <button
                  key={id}
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => setActiveTab(id as TabType)}
                  className={`flex items-center gap-1.5 px-3.5 py-3 text-xs sm:text-[13px] font-medium border-b-2 transition-all cursor-pointer whitespace-nowrap ${
                    isActive
                      ? "border-neutral-600 dark:border-neutral-400 text-neutral-600 dark:text-neutral-400 font-semibold"
                      : "border-transparent text-neutral-500 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-white hover:border-neutral-300 dark:hover:border-white/20"
                  }`}
                >
                  <TabIcon size={14} className={isActive ? "text-neutral-600 dark:text-neutral-400" : "opacity-60"} />
                  <span>{label}</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* 4. Responsive Body (Balanced 2-Column Grid) */}
      <div className="flex-1 max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-8 sm:py-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8">
          {/* Left Main Content Column (8 cols on desktop) */}
          <div className={showRelated ? "lg:col-span-8 min-w-0 space-y-6" : "lg:col-span-12 space-y-6"}>
              {/* TAB 1: OVERVIEW */}
              {activeTab === "overview" && (
                <div className="space-y-6">
                  {/* Architecture & Engineering Card */}
                  <section className="p-5 sm:p-6 rounded-2xl border border-neutral-200/80 dark:border-white/[0.08] bg-white dark:bg-[#121212]">
                    <div className="flex items-center gap-2 mb-3">
                      <Cpu size={16} className="text-neutral-600 dark:text-neutral-400" />
                      <h2 className="text-sm font-bold text-neutral-900 dark:text-white">
                        How it works
                      </h2>
                    </div>
                    <p className="text-xs sm:text-[13.5px] leading-relaxed text-neutral-600 dark:text-neutral-300">
                      {entry.architecture}
                    </p>
                  </section>

                  {/* Responsible AI & Safety Limitations */}
                  <section className="p-5 sm:p-6 rounded-2xl border border-neutral-200/80 dark:border-white/[0.08] bg-white dark:bg-[#121212]">
                    <div className="flex items-center gap-2 mb-3.5">
                      <ShieldAlert size={17} className="text-amber-500" />
                      <h2 className="text-sm font-bold text-neutral-900 dark:text-white">
                        Limitations
                      </h2>
                    </div>

                    <div className="space-y-2.5">
                      {(entry.limitations.includes(";")
                        ? entry.limitations.split(";")
                        : [entry.limitations]
                      ).map((l, i) => {
                        const trimmed = l.trim();
                        if (!trimmed) return null;
                        return (
                          <div
                            key={i}
                            className="flex items-start gap-2.5 p-3 sm:p-3.5 rounded-xl bg-amber-500/8 dark:bg-amber-500/10 border border-amber-500/20 text-amber-700 dark:text-amber-300 text-xs sm:text-[13px] leading-relaxed"
                          >
                            <AlertTriangle size={15} className="shrink-0 mt-0.5 text-amber-500" />
                            <span>{trimmed}</span>
                          </div>
                        );
                      })}
                    </div>
                  </section>

                  {/* Research Citations */}
                  {sources.length > 0 && (
                    <section className="p-5 rounded-2xl border border-neutral-200/80 dark:border-white/[0.08] bg-white dark:bg-[#121212]">
                      <h2 className="text-sm font-bold text-neutral-900 dark:text-white mb-3">
                        Sources
                      </h2>
                      <div className="space-y-2">
                        {sources.map((c, i) => (
                          <a
                            key={i}
                            href={safeHttpUrl(c.url)}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="flex items-center gap-3 px-3.5 py-2.5 rounded-xl border border-neutral-200/70 dark:border-white/[0.07] bg-neutral-50/80 dark:bg-[#191919] hover:bg-neutral-100 dark:hover:bg-[#222222] hover:border-neutral-300 dark:hover:border-neutral-500/30 transition-colors group"
                          >
                            <span className="w-1.5 h-1.5 rounded-full bg-neutral-500 shrink-0" />
                            <span className="flex-1 text-xs text-neutral-700 dark:text-neutral-300">{c.text}</span>
                            <ExternalLink size={12} className="opacity-0 group-hover:opacity-100 transition-opacity text-neutral-600 dark:text-neutral-400 shrink-0" />
                          </a>
                        ))}
                      </div>
                    </section>
                  )}
                </div>
              )}

              {/* TAB 2: SPECS & BENCHMARKS */}
              {activeTab === "specs" && (
                <div className="space-y-8">
                  {!compareEntry && (
                    <section>
                      <h2 className="text-xl font-semibold tracking-tight">Benchmark results</h2>
                      <p className="mt-3 max-w-prose whitespace-pre-line text-base leading-7 text-neutral-700 dark:text-neutral-300">
                        {entry.benchmarks?.trim() || "No benchmark results available yet."}
                      </p>
                    </section>
                  )}
                  {compareCandidates.length > 0 && (
                    <section className={compareEntry ? "" : "border-t border-neutral-200 pt-6 dark:border-white/10"}>
                      <div className="mb-4 flex items-center justify-between gap-4">
                        <h2 className="text-lg font-semibold tracking-tight">Compare with {entry.name}</h2>
                        {compareEntry && <button onClick={() => setCompareName("")} className="text-sm hover:underline">Clear</button>}
                      </div>
                      <CompareSelect
                        value={compareName}
                        onChange={setCompareName}
                        candidates={compareCandidates}
                        placeholder="Select a resource…"
                        className={selectCls}
                      />
                      {!compareEntry && suggestions.length > 0 && (
                        <div className="mt-4 flex flex-wrap gap-2">
                          {suggestions.map(candidate => (
                            <button key={candidate.name} onClick={() => setCompareName(candidate.name)}
                              className="inline-flex items-center rounded-lg border border-neutral-200 px-3 py-2 text-sm hover:bg-neutral-100 dark:border-white/10 dark:hover:bg-white/5">
                              <EntryLogo entry={candidate} size={22} />{candidate.name}
                            </button>
                          ))}
                        </div>
                      )}
                      {compareEntry && (
                        <div className="mt-4">
                          <CompareTable left={entry} right={compareEntry} />
                        </div>
                      )}
                    </section>
                  )}
                </div>
              )}

              {/* TAB 3: API & CODE */}
              {activeTab === "code" && (
                <div className="space-y-5">
                  <section className="space-y-3">
                    <div className="flex items-center justify-between gap-3">
                      <div>
                        <h2 className="text-sm font-bold text-neutral-900 dark:text-white flex items-center gap-1.5">
                          <Terminal size={15} className="text-neutral-600 dark:text-neutral-400" />
                          Example code
                        </h2>
                      </div>

                      {/* Language Selector Tabs */}
                      <div className="flex items-center p-0.5 rounded-xl border border-neutral-200/80 dark:border-white/[0.08] bg-neutral-100 dark:bg-[#191919] text-xs">
                        {(["python", "javascript", "curl"] as CodeLang[]).map((lang) => {
                          const isLangActive = activeCodeLang === lang;
                          return (
                            <button
                              key={lang}
                              onClick={() => setActiveCodeLang(lang)}
                              className={`px-3 py-1 rounded-lg font-medium capitalize transition-all cursor-pointer ${
                                isLangActive
                                  ? "bg-white dark:bg-[#121212] text-neutral-600 dark:text-neutral-400 font-semibold shadow-xs"
                                  : "text-neutral-500 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-white"
                              }`}
                            >
                              {lang === "javascript" ? "Node.js" : lang}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* Code Container */}
                    <div className="rounded-2xl border border-neutral-800 dark:border-white/[0.08] overflow-hidden shadow-xs bg-[#0a0a0a]">
                      {/* Editor Toolbar */}
                      <div className="flex items-center justify-between px-4 py-2.5 border-b border-white/[0.08] bg-[#191919]">
                        <div className="flex items-center gap-2">
                          <div className="flex gap-1.5">
                            <span className="w-2.5 h-2.5 rounded-full bg-rose-500/70" />
                            <span className="w-2.5 h-2.5 rounded-full bg-amber-500/70" />
                            <span className="w-2.5 h-2.5 rounded-full bg-emerald-500/70" />
                          </div>
                          <span className="text-[11px] font-mono font-medium ml-1.5 text-neutral-400">
                            {activeCodeLang === "python"
                              ? "quickstart.py"
                              : activeCodeLang === "javascript"
                              ? "quickstart.mjs"
                              : "request.sh"}
                          </span>
                        </div>

                        <button
                          onClick={handleCopyCode}
                          className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg border border-white/[0.1] bg-[#121212] text-xs font-medium text-neutral-300 hover:text-white transition-all cursor-pointer"
                        >
                          {copied ? <Check size={12} className="text-neutral-400" /> : <Copy size={12} />}
                          <span>{copied ? "Copied" : "Copy Code"}</span>
                        </button>
                      </div>

                      {/* Code body */}
                      <pre className="p-4 text-xs font-mono overflow-x-auto leading-relaxed max-h-[380px] bg-[#0a0a0a] text-neutral-200">
                        <code>{codeSnippets[activeCodeLang]}</code>
                      </pre>
                    </div>
                  </section>

                </div>
              )}

              {/* TAB 4: REVIEWS & COMMUNITY */}
              {activeTab === "reviews" && (
                <section className="p-5 rounded-2xl border border-neutral-200/80 dark:border-white/[0.08] bg-white dark:bg-[#121212]">
                  <EntryFeedback
                    key={JSON.stringify([entry.name, user?.id])}
                    entryName={entry.name}
                    onRatingSummaryChange={onRatingSummaryChange}
                    onViewProfile={onViewProfile}
                  />
                </section>
              )}

          </div>
          {showRelated && onSelectRelated && (
            <aside className="min-w-0 border-t border-neutral-200 pt-6 dark:border-white/10 lg:col-span-4 lg:border-t-0 lg:border-l lg:pt-0 lg:pl-8">
              <h2 className="mb-2 text-base font-semibold">Related resources</h2>
              <div className="divide-y divide-neutral-200 dark:divide-white/10">
                {relatedEntries.slice(0, 5).map(related => (
                  <button key={related.name} type="button" onClick={() => onSelectRelated(related)}
                    className="group flex w-full items-center gap-2 py-4 text-left">
                    <EntryLogo entry={related} size={32} />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-medium group-hover:underline">{related.name}</span>
                      <span className="mt-0.5 block truncate text-xs text-neutral-500 dark:text-neutral-400">
                        {[related.org, related.task !== entry.task && related.task].filter(Boolean).join(" · ")}
                      </span>
                    </span>
                    <ArrowRight size={15} className="text-neutral-500 group-hover:text-neutral-400" />
                  </button>
                ))}
              </div>
            </aside>
          )}
          </div>
        </div>
      </div>
    );
};

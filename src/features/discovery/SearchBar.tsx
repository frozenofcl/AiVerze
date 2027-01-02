import { EntryLogo } from "../../shared/ui/EcosystemLogo";
import React, { useRef, useState, useMemo } from "react";
import { Search, X } from "lucide-react";
import { useTokens, typeBadge } from "../../shared/lib/theme";
import type { Entry } from "../../types";

interface SearchBarProps {
  query: string;
  onChange: (q: string) => void;
  entries: Entry[];
  onSelect: (e: Entry) => void;
  showDropdown?: boolean;
  placeholder?: string;
}

export const SearchBar: React.FC<SearchBarProps> = ({
  query,
  onChange,
  entries,
  onSelect,
  showDropdown = true,
  placeholder = "Search models, frameworks, orgs…",
}) => {
  const t = useTokens();
  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState<number>(-1);
  const [isMac] = useState(() => {
    if (typeof window === "undefined") return true;
    const platform = navigator.platform || "";
    const userAgent = navigator.userAgent || "";
    return /mac|ipod|ipad|iphone/i.test(platform) || /mac|ipod|ipad|iphone/i.test(userAgent);
  });
  const inputRef = useRef<HTMLInputElement>(null);

  const results = useMemo(() => {
    if (!query.trim()) return [];
    const q = query.toLowerCase();
    return entries
      .filter(
        (e) =>
          e.name.toLowerCase().includes(q) ||
          e.org.toLowerCase().includes(q) ||
          e.task.toLowerCase().includes(q) ||
          e.summary.toLowerCase().includes(q)
      )
      .slice(0, 7);
  }, [query, entries]);

  const handleSelect = (e: Entry) => {
    onSelect(e);
    onChange("");
    setActiveIndex(-1);
    setOpen(false);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (!showDropdown || !open || results.length === 0) {
      if (e.key === "Escape") {
        onChange("");
        inputRef.current?.blur();
      }
      return;
    }

    switch (e.key) {
      case "ArrowDown":
        e.preventDefault();
        setActiveIndex((prev) => (prev < results.length - 1 ? prev + 1 : prev));
        break;
      case "ArrowUp":
        e.preventDefault();
        setActiveIndex((prev) => (prev > -1 ? prev - 1 : -1));
        break;
      case "Enter":
        e.preventDefault();
        if (activeIndex >= 0 && activeIndex < results.length) {
          handleSelect(results[activeIndex]);
        }
        break;
      case "Escape":
        e.preventDefault();
        setOpen(false);
        onChange("");
        inputRef.current?.blur();
        break;
      default:
        break;
    }
  };

  return (
    <div className="relative w-full">
      <div className="flex items-center gap-2.5 px-3.5 py-2.5 rounded-lg border border-neutral-300 dark:border-white/15 bg-white dark:bg-[#121212] focus-within:border-neutral-500 focus-within:ring-2 focus-within:ring-neutral-500/15 transition-colors">
        <Search size={15} className="text-neutral-400 shrink-0" />
        <input
          ref={inputRef}
          data-search
          type="text"
          value={query}
          onChange={(e) => {
            onChange(e.target.value);
            setActiveIndex(-1);
            setOpen(true);
          }}
          onFocus={() => setOpen(true)}
          onBlur={() => setTimeout(() => setOpen(false), 180)}
          onKeyDown={handleKeyDown}
          placeholder={placeholder}
          className="flex-1 min-w-0 bg-transparent text-sm focus:outline-none text-neutral-950 dark:text-white placeholder:text-neutral-400"
        />
        {query && (
          <button
            type="button"
            onClick={() => {
              onChange("");
              setActiveIndex(-1);
              inputRef.current?.focus();
            }}
            aria-label="Clear search"
            className="w-5 h-5 flex items-center justify-center rounded-md text-neutral-400 hover:text-neutral-900 dark:hover:text-white hover:bg-neutral-100 dark:hover:bg-white/[0.08] transition-colors cursor-pointer"
          >
            <X size={12} />
          </button>
        )}
        <kbd className="hidden sm:inline-flex items-center text-[10px] border border-neutral-200 dark:border-white/10 rounded px-1.5 py-0.5 font-mono text-neutral-500 dark:text-neutral-400 shrink-0">
          {isMac ? "⌘K" : "Ctrl K"}
        </kbd>
      </div>

      {showDropdown && open && query && (
        <div className="absolute top-[calc(100%+6px)] left-0 right-0 z-50 rounded-lg border border-neutral-200 dark:border-white/15 bg-white dark:bg-[#141414] shadow-xl overflow-hidden">
          {results.length === 0 ? (
            <div className="px-4 py-8 text-center text-xs text-neutral-500 dark:text-neutral-400">
              No results for &ldquo;{query}&rdquo;
            </div>
          ) : (
            results.map((e, i) => {
              const isHighlighted = i === activeIndex;
              return (
                <div
                  key={e.name}
                  onMouseDown={(event) => {
                    event.preventDefault();
                    handleSelect(results[i]);
                  }}
                  onMouseEnter={() => setActiveIndex(i)}
                  className={`flex items-center gap-3 px-4 py-2.5 cursor-pointer transition-colors border-b last:border-0 border-neutral-100 dark:border-white/[0.06] ${
                    isHighlighted
                      ? "bg-neutral-100 dark:bg-white/[0.08]"
                      : "hover:bg-neutral-50 dark:hover:bg-white/[0.04]"
                  }`}
                >
                  <EntryLogo entry={e} size={26} />
                  <div className="flex-1 min-w-0 text-left">
                    <p className="text-[13px] font-semibold truncate text-neutral-950 dark:text-white">
                      {e.name}
                    </p>
                    <p className="text-[11px] truncate text-neutral-500 dark:text-neutral-400">
                      {e.org} · {e.task}
                    </p>
                  </div>
                  <span
                    className={`text-[9px] font-semibold tracking-wider uppercase px-2 py-0.5 rounded-md border shrink-0 ${typeBadge(e.type, t)}`}
                  >
                    {e.type}
                  </span>
                </div>
              );
            })
          )}
        </div>
      )}
    </div>
  );
};

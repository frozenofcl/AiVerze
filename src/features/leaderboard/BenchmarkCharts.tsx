import { useState, useMemo, type CSSProperties } from "react";
import { ArrowDown, ArrowUp, AudioLines, ChartColumn, ExternalLink, Image, MessageSquare, Video, X } from "lucide-react";
import { LabLogo } from "../../shared/ui/LabLogo";
import { buildCharts, categories, HIGHLIGHT_UPDATED_AT, type Bar, type Category, type Chart } from "./highlights";
import { formatInteger } from "./format";
import "./benchmarkCharts.css";

const categoryIcons = { "Language Models": MessageSquare, Image, Video, Speech: AudioLines };
const switchClass = "inline-flex max-w-full items-center p-1 rounded-xl border border-neutral-200 dark:border-white/10 bg-neutral-50 dark:bg-[#141414]";
const optionClass = "inline-flex items-center justify-center gap-1.5 rounded-lg px-2 sm:px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer text-neutral-600 dark:text-neutral-400 hover:text-neutral-950 dark:hover:text-white aria-pressed:bg-neutral-950 aria-pressed:text-white dark:aria-pressed:bg-white dark:aria-pressed:text-neutral-950";

function display(chart: Chart, value: number) {
  if (chart.format === "usd") return "$" + value.toFixed(chart.title === "Cost per Task" ? 2 : 0);
  if (chart.format === "wer") return value.toFixed(1) + "%";
  if (chart.format === "minutes") return value.toFixed(1);
  return formatInteger(value);
}

function ChartPanel({ chart, active, select, hover }: {
  chart: Chart;
  active?: string;
  select: (bar: Bar) => void;
  hover: (name?: string) => void;
}) {
  const max = Math.max(...chart.bars.map(bar => bar.value));
  const baseline = chart.subtitle.includes("Elo") ? 900 : 0;
  const Direction = chart.lower ? ArrowDown : ArrowUp;
  const match = chart.bars.find(bar => bar.name === active);
  return (
    <section className="benchmark-card min-w-0 rounded-2xl border border-neutral-200/85 bg-white px-4 py-5 shadow-xs dark:border-white/[0.08] dark:bg-[#121212]">
      <header className="border-b border-neutral-200/70 dark:border-white/[0.07] pb-3 mb-4">
        <div className="flex items-center justify-between gap-1">
          <h2 className="flex items-center gap-2 text-base font-bold tracking-tight">
            <ChartColumn size={16} strokeWidth={2.5} className="text-neutral-500 dark:text-neutral-400" />
            {chart.title}
          </h2>
          <span className="inline-flex items-center gap-1 shrink-0 rounded-full border border-neutral-200 dark:border-white/10 bg-neutral-50 dark:bg-white/5 px-2 py-1 text-[10px] font-semibold text-neutral-600 dark:text-neutral-300">
            <Direction size={11} /> {chart.lower ? "Lower" : "Higher"} is better
          </span>
        </div>
        <p className="mt-1.5 min-[1200px]:min-h-8 text-xs leading-4 text-neutral-500 dark:text-neutral-400">
          {chart.subtitle}
          {baseline > 0 && <span> · Baseline 900</span>}
        </p>
      </header>
      <div className="benchmark-plot">
        <div aria-hidden="true" className="benchmark-grid">
          {[0,1,2,3,4].map(i => <div key={i} className="border-t border-dashed border-neutral-200 dark:border-white/10" />)}
        </div>
        {chart.bars.map(bar => {
          const ratio = (bar.value - baseline) / (max - baseline);
          const label = display(chart, bar.value);
          return (
            <button type="button" key={bar.name} aria-label={bar.name + ", " + chart.title + ", " + label}
              onMouseEnter={() => hover(bar.name)} onMouseLeave={() => hover()}
              onFocus={() => hover(bar.name)} onBlur={() => hover()}
              onClick={() => select(bar)}
              className="benchmark-column"
              style={{ "--ratio": ratio, "--lab": bar.color, opacity: match && match !== bar ? 0.45 : 1 } as CSSProperties}>
              <span className="benchmark-track">
                <span className={bar.noApi ? "benchmark-pattern benchmark-bar" : "benchmark-bar"} />
              </span>
              <span className="benchmark-value font-mono tabular-nums">{label}</span>
              <span className="benchmark-logo"><LabLogo creator={bar.lab} size={14} /></span>
              <span className="benchmark-name">{bar.name}</span>
            </button>
          );
        })}
      </div>
      <div className="mt-2 flex min-h-6 items-center gap-2 text-[11px] text-neutral-500 dark:text-neutral-400">
        {match ? (
          <><span className="font-semibold text-neutral-900 dark:text-white">{match.name}</span><span className="ml-auto font-mono">{display(chart, match.value)}</span></>
        ) : chart.bars.some(bar => bar.noApi) ? (
          <><span className="benchmark-pattern w-3 h-3 rounded-sm bg-neutral-500" /> No publicly available API</>
        ) : (
          <span>{chart.bars.length} models</span>
        )}
      </div>
    </section>
  );
}

export function BenchmarkCharts() {
  const [category, setCategory] = useState<Category>("Language Models");
  const [highest, setHighest] = useState(true);
  const [selected, setSelected] = useState<Bar>();
  const [hovered, setHovered] = useState<string>();
  const charts = useMemo(() => buildCharts(category, highest), [category, highest]);
  function resetSelection() {
    setSelected(undefined);
    setHovered(undefined);
  }
  return (
    <div className="min-w-0">
      <div className="flex items-center justify-between gap-3 flex-wrap mb-4">
        <div role="group" aria-label="Model categories" className={switchClass}>
          {categories.map(item => {
            const Icon = categoryIcons[item];
            return (
            <button type="button" key={item} aria-pressed={category === item}
              onClick={() => { resetSelection(); setCategory(item); }}
              className={optionClass}>
              <Icon size={14} className="hidden sm:block" />{item}
            </button>
          );})}
        </div>
        {category === "Language Models" && (
          <div role="group" aria-label="Effort" className="ml-auto flex items-center text-xs gap-1">
            <span className="mr-1.5 text-neutral-500 dark:text-neutral-400">Effort</span>
            <div className={switchClass}>
            {["Highest", "API Default"].map((label, i) => (
              <button type="button" key={label} aria-pressed={highest === (i === 0)}
                onClick={() => { resetSelection(); setHighest(i === 0); }}
                className={optionClass}>
                {label}
              </button>
            ))}
            </div>
          </div>
        )}
      </div>
      <div className="grid grid-cols-1 min-[1200px]:grid-cols-3 gap-4">
        {charts.map(chart => (
          <ChartPanel key={chart.title} chart={chart} active={hovered ?? selected?.name}
            hover={setHovered} select={bar => setSelected(selected?.name === bar.name ? undefined : bar)} />
        ))}
      </div>
      {selected && (
        <div role="status" className="mt-3 flex items-center flex-wrap gap-x-6 gap-y-3 rounded-lg border border-neutral-200 dark:border-white/15 p-4 text-xs">
          <strong className="text-sm">{selected.name}</strong>
          {charts.map(chart => {
            const bar = chart.bars.find(b => b.name === selected.name);
            return bar && <span key={chart.title}>{chart.title} <strong className="ml-1">{display(chart, bar.value)}{chart.format === "minutes" && " min"}</strong></span>;
          })}
          {selected.path && <a className="inline-flex items-center gap-1 underline" target="_blank" rel="noreferrer" href={"https://artificialanalysis.ai" + selected.path}>Model details <ExternalLink size={12} /></a>}
          <button type="button" className="ml-auto cursor-pointer" aria-label="Clear selected model" onClick={resetSelection}><X size={16} /></button>
        </div>
      )}
      <p className="mt-3 text-xs text-neutral-500 dark:text-neutral-400">
        Artificial Analysis live sync ({HIGHLIGHT_UPDATED_AT.slice(0, 10)}) · Select a bar to compare the same model across charts.
      </p>
    </div>
  );
}

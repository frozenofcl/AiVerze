export type SpeechStatus = 'idle' | 'speaking' | 'paused';

export interface SpeechPreferences {
  voiceURI: string | null;
  rate: number;
  autoRead: boolean;
}

export interface SpeechPlaybackState {
  status: SpeechStatus;
  messageIdx: number | null;
  chunkIndex: number;
  totalChunks: number;
  activeText: string;
  waitingForStream: boolean;
}

export interface RankedVoice {
  voice: SpeechSynthesisVoice;
  score: number;
  quality: 'Neural' | 'Natural' | 'Enhanced' | 'Google' | 'Standard';
  label: string;
}

export const SPEECH_RATES = [0.85, 1, 1.15, 1.3, 1.5] as const;

const PREFS_STORAGE_KEY = 'vox_speech_prefs_v1';

export const DEFAULT_SPEECH_PREFS: SpeechPreferences = {
  voiceURI: null,
  rate: 1,
  autoRead: false,
};

export const IDLE_SPEECH_STATE: SpeechPlaybackState = {
  status: 'idle',
  messageIdx: null,
  chunkIndex: 0,
  totalChunks: 0,
  activeText: '',
  waitingForStream: false,
};

const ABBREVIATIONS = new Set([
  'mr',
  'mrs',
  'ms',
  'dr',
  'prof',
  'sr',
  'jr',
  'st',
  'vs',
  'etc',
  'eg',
  'ie',
  'no',
  'fig',
  'vol',
  'inc',
  'ltd',
  'co',
  'approx',
  'est',
  'dept',
  'gen',
  'gov',
  'rep',
  'sen',
  'min',
  'max',
  'avg',
  'ref',
  'sec',
  'jan',
  'feb',
  'mar',
  'apr',
  'jun',
  'jul',
  'aug',
  'sep',
  'sept',
  'oct',
  'nov',
  'dec',
]);

const NOVELTY_OR_LEGACY_PATTERNS = [
  'espeak',
  'festival',
  'mbrola',
  'pico',
  'compact',
  'albert',
  'bad news',
  'bahh',
  'bells',
  'boing',
  'bubbles',
  'cellos',
  'deranged',
  'good news',
  'hysterical',
  'pipe organ',
  'trinoids',
  'whisper',
  'zarvox',
  'wobble',
  'superstar',
  'ralph',
  'fred',
  'junior',
  'kathy',
  'organ',
  'jester',
  'microsoft david',
  'microsoft zira',
  'microsoft mark',
  'microsoft george',
  'microsoft hazel',
  'microsoft susan',
  'microsoft heera',
  'microsoft ravi',
  'microsoft james',
  'microsoft linda',
  'microsoft richard',
  'microsoft sean',
  'microsoft catherine',
];

const PREFERRED_APPLE_VOICES = [
  'ava',
  'samantha',
  'allison',
  'zoe',
  'evan',
  'nathan',
  'daniel',
  'serena',
  'karen',
  'moira',
  'tessa',
  'rishi',
  'oliver',
];

const PREFERRED_MS_NATURAL_VOICES = [
  'aria',
  'andrew',
  'ava',
  'emma',
  'brian',
  'jenny',
  'guy',
  'sonia',
  'ryan',
  'libby',
  'neerja',
  'prabhat',
  'natasha',
  'william',
  'clara',
  'liam',
];

export function loadSpeechPreferences(): SpeechPreferences {
  if (typeof window === 'undefined') return { ...DEFAULT_SPEECH_PREFS };
  try {
    const raw = window.localStorage.getItem(PREFS_STORAGE_KEY);
    if (!raw) return { ...DEFAULT_SPEECH_PREFS };
    const parsed = JSON.parse(raw) as Partial<SpeechPreferences>;
    const rate =
      typeof parsed.rate === 'number' && parsed.rate >= 0.5 && parsed.rate <= 2
        ? parsed.rate
        : DEFAULT_SPEECH_PREFS.rate;
    return {
      voiceURI: typeof parsed.voiceURI === 'string' && parsed.voiceURI ? parsed.voiceURI : null,
      rate,
      autoRead: Boolean(parsed.autoRead),
    };
  } catch {
    return { ...DEFAULT_SPEECH_PREFS };
  }
}

export function saveSpeechPreferences(prefs: SpeechPreferences): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(PREFS_STORAGE_KEY, JSON.stringify(prefs));
  } catch {
    // Ignore storage quota or privacy mode errors
  }
}

export function isSpeechSynthesisSupported(): boolean {
  return (
    typeof window !== 'undefined' &&
    typeof window.speechSynthesis !== 'undefined' &&
    typeof SpeechSynthesisUtterance !== 'undefined'
  );
}

/**
 * Removes thinking tags and (while streaming) incomplete trailing markdown constructs
 * so they are never read aloud half-formed.
 */
function stripUnsafeStreamingTail(raw: string, isFinal: boolean): string {
  let text = raw.replace(/<think>[\s\S]*?<\/think>/gi, '');
  const openThinkIdx = text.search(/<think>/i);
  if (openThinkIdx !== -1) {
    text = text.slice(0, openThinkIdx);
  }
  text = text.replace(/<\/?think>/gi, '');

  if (isFinal) return text;

  // Hide any unclosed fenced code block while streaming
  const fenceMatches = text.match(/```/g);
  if (fenceMatches && fenceMatches.length % 2 === 1) {
    const lastFenceIdx = text.lastIndexOf('```');
    if (lastFenceIdx !== -1) {
      text = text.slice(0, lastFenceIdx);
    }
  }

  // Hide an incomplete trailing markdown link like "[Docs](https://..." or "[Docs"
  const incompleteLinkIdx = text.search(/!?\[[^\]]*\]\([^)]*$/);
  if (incompleteLinkIdx !== -1) {
    text = text.slice(0, incompleteLinkIdx);
  } else {
    const openBracketIdx = text.search(/!?\[[^\]\n]{0,60}$/);
    if (openBracketIdx !== -1) {
      text = text.slice(0, openBracketIdx);
    }
  }

  // Hide an incomplete trailing HTML tag
  const openTagIdx = text.search(/<[a-z/!][^>]*$/i);
  if (openTagIdx !== -1) {
    text = text.slice(0, openTagIdx);
  }

  return text;
}

/**
 * Converts a markdown table block into readable text, skipping separator rows.
 */
function normalizeMarkdownTables(text: string): string {
  const lines = text.split('\n');
  const out: string[] = [];

  for (const line of lines) {
    const trimmed = line.trim();
    if (/^\|?[\s:-]+\|[\s|:-]+\|?$/.test(trimmed)) {
      continue;
    }
    if (trimmed.startsWith('|') && trimmed.endsWith('|') && trimmed.length > 2) {
      const cells = trimmed
        .slice(1, -1)
        .split('|')
        .map((c) => c.trim())
        .filter(Boolean);
      if (cells.length > 0) {
        const joined = cells.join(', ');
        out.push(/[.!?:]$/.test(joined) ? joined : `${joined}.`);
      }
      continue;
    }
    out.push(line);
  }

  return out.join('\n');
}

/**
 * Cleans markdown responses into natural, listenable prose without raw URLs,
 * syntax tokens, or awkward run-on headings.
 */
export function cleanMarkdownForSpeech(rawMarkdown: string): string {
  if (!rawMarkdown) return '';

  let text = stripUnsafeStreamingTail(rawMarkdown, true);

  // Replace fenced code blocks with a brief spoken note
  text = text.replace(/```([a-zA-Z0-9_+#.-]*)\s*[\s\S]*?```/g, (_match, lang: string) => {
    const cleanLang = (lang || '').trim().toLowerCase();
    const labelMap: Record<string, string> = {
      js: 'JavaScript',
      jsx: 'JavaScript',
      ts: 'TypeScript',
      tsx: 'TypeScript',
      py: 'Python',
      python: 'Python',
      sh: 'shell',
      bash: 'bash',
      json: 'JSON',
      sql: 'SQL',
      yaml: 'YAML',
      yml: 'YAML',
      html: 'HTML',
      css: 'CSS',
    };
    const spokenLang = labelMap[cleanLang] || '';
    return spokenLang ? `\n${spokenLang} code example omitted.\n` : '\nCode block omitted.\n';
  });

  // Clean unclosed fenced code block if final response truncated mid-fence
  text = text.replace(/```[\s\S]*$/, '\nCode block omitted.\n');

  // Remove HTML tags
  text = text.replace(/<[^>]+>/g, ' ');

  // Images: keep alt text if meaningful
  text = text.replace(/!\[([^\]]*)\]\([^)]+\)/g, (_m, alt: string) =>
    alt && alt.trim().length > 1 ? `${alt.trim()}.` : ''
  );

  // Links: speak the label only, never the URL
  text = text.replace(/\[([^\]]+)\]\((?:[^()\s]+|\([^()]*\))*\)/g, '$1');

  // Autolinks and bare URLs
  text = text.replace(/<https?:\/\/[^>]+>/gi, '');
  text = text.replace(/https?:\/\/[^\s)>\]]+/gi, '');
  text = text.replace(/\bwww\.[^\s)>\]]+/gi, '');

  // Tables
  text = normalizeMarkdownTables(text);

  // Horizontal rules
  text = text.replace(/^\s*(?:[-*_]\s*){3,}$/gm, '');

  // Headings: ensure pause at end
  text = text.replace(/^\s{0,3}#{1,6}\s+(.+?)\s*#*$/gm, (_m, heading: string) => {
    const h = heading.trim();
    return /[.!?:;]$/.test(h) ? `${h}\n` : `${h}.\n`;
  });

  // Blockquotes and task checkboxes
  text = text.replace(/^\s*>\s?/gm, '');
  text = text.replace(/^\s*[-*+]\s+\[[ xX]\]\s+/gm, '');

  // List items: strip bullet/number marker and ensure natural trailing pause
  text = text.replace(/^\s*(?:[-*+•]|\d+[.)])\s+(.+)$/gm, (_m, item: string) => {
    const trimmed = item.trim();
    return /[.!?:;]$/.test(trimmed) ? `${trimmed}\n` : `${trimmed}.\n`;
  });

  // Inline formatting markers
  text = text.replace(/(\*\*\*|___)(.+?)\1/g, '$2');
  text = text.replace(/(\*\*|__)(.+?)\1/g, '$2');
  text = text.replace(/(\*|_)(.+?)\1/g, '$2');
  text = text.replace(/~~(.+?)~~/g, '$1');
  text = text.replace(/`([^`]+)`/g, '$1');
  text = text.replace(/[*_`~]/g, '');

  // Natural symbol cleanup
  text = text.replace(/[↗↙↖↘✦✧★☆●◆▸▹▪▫]/g, '');
  text = text.replace(/\s*→\s*/g, ' to ');
  text = text.replace(/\s*[·•]\s*/g, ', ');
  text = text.replace(/\s*[—–]\s*/g, ', ');
  text = text.replace(/\s*&\s*/g, ' and ');
  text = text.replace(/\\([#*_`~[\]()>-])/g, '$1');

  // Remove standalone emojis / pictographs so voices don't spell out emoji names awkwardly
  text = text.replace(/\p{Extended_Pictographic}/gu, '');

  // Collapse whitespace while preserving line breaks as sentence boundaries
  text = text
    .replace(/\r/g, '')
    .split('\n')
    .map((line) => line.replace(/[ \t]+/g, ' ').trim())
    .filter(Boolean)
    .join('\n');

  // Clean stray punctuation spacing
  text = text.replace(/\s+([.,!?;:])/g, '$1');
  text = text.replace(/\.{2,}/g, '.');
  text = text.replace(/,\s*\./g, '.');

  return text.trim();
}

function isSentenceBoundaryDot(text: string, dotIndex: number): boolean {
  const prevChar = dotIndex > 0 ? text[dotIndex - 1] : '';
  const nextChar = dotIndex + 1 < text.length ? text[dotIndex + 1] : '';

  // Decimal / version numbers like 3.3, 94.6%, v2.5
  if (/\d/.test(prevChar) && /\d/.test(nextChar)) return false;

  // Must be followed by whitespace, newline, closing quote/paren, or end-of-string
  if (nextChar && !/[\s\n"')\]}]/.test(nextChar)) return false;

  // Look back at the word preceding the dot
  const before = text.slice(Math.max(0, dotIndex - 16), dotIndex);
  const wordMatch = before.match(/([A-Za-z]+)$/);
  if (wordMatch) {
    const word = wordMatch[1].toLowerCase();
    if (ABBREVIATIONS.has(word)) return false;
    // Single initial like "J." or "e.g."
    if (word.length === 1) return false;
  }

  return true;
}

function splitOversizedChunk(segment: string, maxChars: number): string[] {
  if (segment.length <= maxChars) return [segment];

  const results: string[] = [];
  let remaining = segment.trim();

  while (remaining.length > maxChars) {
    const window = remaining.slice(0, maxChars);

    // Prefer clause delimiters near the end of the window
    let splitAt = -1;
    const clauseMatches = [...window.matchAll(/[,;:]\s+/g)];
    for (let i = clauseMatches.length - 1; i >= 0; i--) {
      const idx = clauseMatches[i].index;
      if (idx !== undefined && idx >= Math.floor(maxChars * 0.45)) {
        splitAt = idx + 1;
        break;
      }
    }

    // Fall back to last whitespace
    if (splitAt === -1) {
      const lastSpace = window.lastIndexOf(' ');
      splitAt = lastSpace > Math.floor(maxChars * 0.3) ? lastSpace : maxChars;
    }

    const head = remaining.slice(0, splitAt).trim();
    if (head) results.push(head);
    remaining = remaining.slice(splitAt).trim();
  }

  if (remaining) results.push(remaining);
  return results;
}

/**
 * Splits cleaned text into low-latency, Chrome-safe speech chunks (~max 200 chars).
 * When `isFinal` is false, only emits completed sentences (unless the trailing buffer
 * grows long enough that flushing at a clause boundary keeps real-time reading snappy).
 */
export function splitIntoSpeechChunks(
  cleanText: string,
  isFinal: boolean,
  maxChunkChars = 200,
  hasTrailingWhitespace = false
): string[] {
  if (!cleanText) return [];

  const chunks: string[] = [];
  let start = 0;

  for (let i = 0; i < cleanText.length; i++) {
    const ch = cleanText[i];
    const isNewline = ch === '\n';
    const isHardStop = ch === '!' || ch === '?';
    const isPeriodStop = ch === '.' && isSentenceBoundaryDot(cleanText, i);

    if (isNewline || isHardStop || isPeriodStop) {
      // Include trailing closing quote or paren if attached directly
      let end = i + 1;
      while (end < cleanText.length && /["')\]}]/.test(cleanText[end])) {
        end++;
      }

      // While streaming, ensure a trailing period at the exact end is followed by whitespace
      // before flushing, just in case it turns out to be a decimal or ellipsis.
      if (!isFinal && !isNewline && !hasTrailingWhitespace && end >= cleanText.length) {
        break;
      }

      const sentence = cleanText.slice(start, end).trim();
      if (sentence && /[A-Za-z0-9]/.test(sentence)) {
        chunks.push(...splitOversizedChunk(sentence, maxChunkChars));
      }
      start = end;
      i = end - 1;
    }
  }

  const remainder = cleanText.slice(start).trim();
  if (remainder && /[A-Za-z0-9]/.test(remainder)) {
    if (isFinal) {
      chunks.push(...splitOversizedChunk(remainder, maxChunkChars));
    } else if (remainder.length >= 180) {
      // Flush one safe clause so streaming audio never stalls on a very long sentence
      const flushParts = splitOversizedChunk(remainder, maxChunkChars);
      if (flushParts.length > 1) {
        chunks.push(...flushParts.slice(0, -1));
      }
    }
  }

  return chunks;
}

/**
 * Extracts speakable sentence chunks directly from raw (possibly still streaming) markdown.
 */
export function extractSpeakableChunks(
  rawMarkdown: string,
  isFinal: boolean,
  maxChunkChars = 200
): string[] {
  if (!rawMarkdown) return [];
  const safeMarkdown = stripUnsafeStreamingTail(rawMarkdown, isFinal);
  if (!safeMarkdown.trim()) return [];
  const hasTrailingWhitespace = /\s$/.test(safeMarkdown);
  const cleaned = cleanMarkdownForSpeech(safeMarkdown);
  return splitIntoSpeechChunks(cleaned, isFinal, maxChunkChars, hasTrailingWhitespace);
}

function getVoiceQuality(voice: SpeechSynthesisVoice): {
  quality: RankedVoice['quality'];
  baseScore: number;
} {
  const name = voice.name.toLowerCase();

  if (NOVELTY_OR_LEGACY_PATTERNS.some((p) => name.includes(p))) {
    return { quality: 'Standard', baseScore: -40 };
  }

  if (name.includes('neural') || (name.includes('online') && name.includes('natural'))) {
    const msBonus = PREFERRED_MS_NATURAL_VOICES.some((p) => name.includes(p)) ? 12 : 0;
    return { quality: 'Neural', baseScore: 100 + msBonus };
  }

  if (name.includes('natural') || name.includes('wavenet')) {
    return { quality: 'Natural', baseScore: 88 };
  }

  if (name.includes('enhanced') || name.includes('premium') || name.includes('siri')) {
    return { quality: 'Enhanced', baseScore: 82 };
  }

  if (name.includes('google')) {
    const englishBoost = name.includes('us english') || name.includes('uk english') ? 8 : 0;
    return { quality: 'Google', baseScore: 70 + englishBoost };
  }

  if (PREFERRED_APPLE_VOICES.some((p) => name.includes(p))) {
    return { quality: 'Enhanced', baseScore: 62 };
  }

  return { quality: 'Standard', baseScore: 20 };
}

function formatVoiceLabel(voice: SpeechSynthesisVoice): string {
  return voice.name
    .replace(/^Microsoft\s+/i, '')
    .replace(/\s*-\s*English\s*\([^)]+\)/i, '')
    .replace(/\s+Online\s+\(Natural\)/i, '')
    .replace(/\s*\((Natural|Enhanced|Premium)\)/i, '')
    .trim();
}

/**
 * Ranks available browser SpeechSynthesis voices from most natural to most robotic.
 */
export function rankVoices(
  voices: SpeechSynthesisVoice[],
  preferredLang = typeof navigator !== 'undefined' ? navigator.language || 'en-US' : 'en-US'
): RankedVoice[] {
  const prefLower = preferredLang.toLowerCase();
  const prefBase = prefLower.split('-')[0];
  const targetBase = prefBase || 'en';

  const seen = new Set<string>();
  const ranked: RankedVoice[] = [];

  for (const voice of voices) {
    if (!voice || !voice.name || seen.has(voice.voiceURI || voice.name)) continue;
    seen.add(voice.voiceURI || voice.name);

    const lang = (voice.lang || '').toLowerCase();
    const isEnglish = lang.startsWith('en');
    const matchesExactLang = lang === prefLower;
    const matchesBaseLang = lang.startsWith(`${targetBase}-`) || lang === targetBase;

    const { quality, baseScore } = getVoiceQuality(voice);
    let score = baseScore;

    if (matchesExactLang) score += 20;
    else if (matchesBaseLang) score += 14;
    else if (isEnglish) score += 10;
    else score -= 35;

    if (voice.default && isEnglish) score += 2;
    if (voice.localService === false && isEnglish) score += 6;

    ranked.push({
      voice,
      score,
      quality,
      label: formatVoiceLabel(voice),
    });
  }

  ranked.sort((a, b) => b.score - a.score || a.label.localeCompare(b.label));
  return ranked;
}

export function pickBestVoice(
  voices: SpeechSynthesisVoice[],
  preferredVoiceURI: string | null,
  preferredLang?: string
): SpeechSynthesisVoice | null {
  if (!voices.length) return null;
  if (preferredVoiceURI) {
    const exact = voices.find((v) => v.voiceURI === preferredVoiceURI || v.name === preferredVoiceURI);
    if (exact) return exact;
  }
  const ranked = rankVoices(voices, preferredLang);
  return ranked[0]?.voice ?? null;
}

export type SpeechStateListener = (state: SpeechPlaybackState) => void;

/**
 * Low-latency, streaming-aware Web Speech API player.
 * Speaks sentence-by-sentence as tokens stream in, avoids Chrome's 15s cutoff bug,
 * supports live pause/resume/speed/voice switching, and ignores stale cancel events.
 */
export class RealtimeSpeechPlayer {
  private queue: string[] = [];
  private cursor = 0;
  private isStreamFinal = true;
  private status: SpeechStatus = 'idle';
  private messageIdx: number | null = null;
  private generation = 0;
  private isSpeakingUtterance = false;
  private prefs: SpeechPreferences;
  private voices: SpeechSynthesisVoice[] = [];
  private listeners = new Set<SpeechStateListener>();
  private lastKnownRaw = '';
  private currentUtterance: SpeechSynthesisUtterance | null = null;
  private keepAliveTimer: ReturnType<typeof setInterval> | null = null;

  constructor(initialPrefs: SpeechPreferences = DEFAULT_SPEECH_PREFS) {
    this.prefs = { ...initialPrefs };
  }

  subscribe(listener: SpeechStateListener): () => void {
    this.listeners.add(listener);
    listener(this.getSnapshot());
    return () => {
      this.listeners.delete(listener);
    };
  }

  setVoices(voices: SpeechSynthesisVoice[]): void {
    this.voices = voices;
  }

  updatePreferences(nextPrefs: SpeechPreferences, restartCurrentChunk = false): void {
    const voiceOrRateChanged =
      nextPrefs.voiceURI !== this.prefs.voiceURI || nextPrefs.rate !== this.prefs.rate;
    this.prefs = { ...nextPrefs };

    if (restartCurrentChunk && voiceOrRateChanged && this.status === 'speaking' && this.isSpeakingUtterance) {
      // Re-speak the current chunk cleanly with the new voice/rate without losing place
      if (isSpeechSynthesisSupported()) {
        this.generation++;
        this.isSpeakingUtterance = false;
        window.speechSynthesis.cancel();
        this.speakNext();
      }
    }
  }

  getSnapshot(): SpeechPlaybackState {
    if (this.status === 'idle' || this.messageIdx === null) {
      return IDLE_SPEECH_STATE;
    }
    const totalChunks = this.queue.length;
    const activeIdx = Math.min(this.cursor, Math.max(0, totalChunks - 1));
    return {
      status: this.status,
      messageIdx: this.messageIdx,
      chunkIndex: activeIdx,
      totalChunks,
      activeText: this.queue[activeIdx] || '',
      waitingForStream: !this.isStreamFinal && this.cursor >= totalChunks,
    };
  }

  private emit(): void {
    const snapshot = this.getSnapshot();
    for (const listener of this.listeners) {
      listener(snapshot);
    }
  }

  private startKeepAlive(): void {
    this.stopKeepAlive();
    if (!isSpeechSynthesisSupported()) return;
    this.keepAliveTimer = setInterval(() => {
      if (this.status === 'speaking' && window.speechSynthesis.speaking && !window.speechSynthesis.paused) {
        // Gentle nudge avoids Chrome pausing long synthesis sessions
        window.speechSynthesis.pause();
        window.speechSynthesis.resume();
      }
    }, 10000);
  }

  private stopKeepAlive(): void {
    if (this.keepAliveTimer !== null) {
      clearInterval(this.keepAliveTimer);
      this.keepAliveTimer = null;
    }
  }

  start(messageIdx: number, rawMarkdown: string, isFinal: boolean): void {
    if (!isSpeechSynthesisSupported()) return;

    this.generation++;
    this.stopKeepAlive();
    window.speechSynthesis.cancel();

    this.messageIdx = messageIdx;
    this.lastKnownRaw = rawMarkdown;
    this.isStreamFinal = isFinal;
    this.queue = extractSpeakableChunks(rawMarkdown, isFinal);
    this.cursor = 0;
    this.isSpeakingUtterance = false;

    if (this.queue.length === 0 && isFinal) {
      this.status = 'idle';
      this.messageIdx = null;
      this.emit();
      return;
    }

    this.status = 'speaking';
    this.startKeepAlive();
    this.emit();
    this.speakNext();
  }

  feed(messageIdx: number, rawMarkdown: string, isFinal: boolean): void {
    if (this.status === 'idle' || this.messageIdx !== messageIdx) return;
    if (!isSpeechSynthesisSupported()) return;

    this.lastKnownRaw = rawMarkdown;
    this.isStreamFinal = isFinal;

    const extracted = extractSpeakableChunks(rawMarkdown, isFinal);
    // Append only newly completed chunks beyond what is already queued
    if (extracted.length > this.queue.length) {
      for (let i = this.queue.length; i < extracted.length; i++) {
        this.queue.push(extracted[i]);
      }
    }

    if (this.status === 'speaking' && !this.isSpeakingUtterance) {
      this.speakNext();
    } else {
      this.emit();
    }
  }

  previewVoice(voiceURI: string | null, rate: number): void {
    if (!isSpeechSynthesisSupported()) return;
    this.stop();
    const utterance = new SpeechSynthesisUtterance(
      'Hi, I am Vox. Real-time reading is ready.'
    );
    const chosen = pickBestVoice(this.voices, voiceURI);
    if (chosen) {
      utterance.voice = chosen;
      utterance.lang = chosen.lang;
    }
    utterance.rate = rate;
    utterance.pitch = 1.0;
    window.speechSynthesis.speak(utterance);
  }

  pause(): void {
    if (this.status !== 'speaking' || !isSpeechSynthesisSupported()) return;
    this.status = 'paused';
    this.stopKeepAlive();
    window.speechSynthesis.pause();
    this.emit();
  }

  resume(): void {
    if (this.status !== 'paused' || !isSpeechSynthesisSupported()) return;
    this.status = 'speaking';
    this.startKeepAlive();
    if (window.speechSynthesis.paused) {
      window.speechSynthesis.resume();
    } else if (!this.isSpeakingUtterance) {
      this.speakNext();
    }
    this.emit();
  }

  stop(): void {
    this.generation++;
    this.stopKeepAlive();
    if (isSpeechSynthesisSupported()) {
      window.speechSynthesis.cancel();
    }
    this.queue = [];
    this.cursor = 0;
    this.isStreamFinal = true;
    this.isSpeakingUtterance = false;
    this.currentUtterance = null;
    this.status = 'idle';
    this.messageIdx = null;
    this.lastKnownRaw = '';
    this.emit();
  }

  getLastRaw(): string {
    return this.lastKnownRaw;
  }

  private speakNext(): void {
    if (this.status !== 'speaking' || !isSpeechSynthesisSupported()) return;

    if (this.cursor >= this.queue.length) {
      this.isSpeakingUtterance = false;
      this.currentUtterance = null;
      if (this.isStreamFinal) {
        this.stop();
      } else {
        // Still waiting for next sentence from live AI stream
        this.emit();
      }
      return;
    }

    const text = this.queue[this.cursor];
    const utterance = new SpeechSynthesisUtterance(text);
    const chosenVoice = pickBestVoice(
      this.voices.length > 0 ? this.voices : window.speechSynthesis.getVoices(),
      this.prefs.voiceURI
    );
    if (chosenVoice) {
      utterance.voice = chosenVoice;
      utterance.lang = chosenVoice.lang;
    }
    utterance.rate = this.prefs.rate;
    utterance.pitch = 1.0;

    const activeGen = this.generation;
    this.currentUtterance = utterance;
    this.isSpeakingUtterance = true;
    this.emit();

    utterance.onend = () => {
      if (activeGen !== this.generation || this.currentUtterance !== utterance) return;
      this.currentUtterance = null;
      this.isSpeakingUtterance = false;
      this.cursor++;
      this.speakNext();
    };

    utterance.onerror = (event: SpeechSynthesisErrorEvent) => {
      if (activeGen !== this.generation || this.currentUtterance !== utterance) return;
      this.currentUtterance = null;
      if (event.error === 'canceled' || event.error === 'interrupted') {
        this.isSpeakingUtterance = false;
        return;
      }
      this.isSpeakingUtterance = false;
      this.cursor++;
      this.speakNext();
    };

    try {
      window.speechSynthesis.speak(utterance);
    } catch {
      this.isSpeakingUtterance = false;
      this.stop();
    }
  }
}

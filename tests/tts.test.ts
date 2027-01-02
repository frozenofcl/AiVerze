import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  RealtimeSpeechPlayer,
  cleanMarkdownForSpeech,
  extractSpeakableChunks,
  pickBestVoice,
  rankVoices,
  splitIntoSpeechChunks,
} from '../src/shared/lib/tts';

function makeVoice(overrides: Partial<SpeechSynthesisVoice> & { name: string; lang: string }): SpeechSynthesisVoice {
  return {
    default: false,
    localService: true,
    voiceURI: overrides.name,
    ...overrides,
  };
}

describe('cleanMarkdownForSpeech', () => {
  it('unwraps markdown links, strips URLs, removes think tags and emojis', () => {
    const raw =
      '<think>internal reasoning</think>\n' +
      '## Comparison 🚀\n' +
      'Check **Llama 3.3** at [Official Website](https://llama.meta.com/) or https://example.com/raw.\n' +
      '- Fast inference\n' +
      '- Open weights ↗\n' +
      '```python\nprint("hello")\n```';

    const cleaned = cleanMarkdownForSpeech(raw);
    expect(cleaned).not.toContain('internal reasoning');
    expect(cleaned).not.toContain('https://');
    expect(cleaned).not.toContain('🚀');
    expect(cleaned).not.toContain('↗');
    expect(cleaned).not.toContain('print("hello")');
    expect(cleaned).toContain('Comparison.');
    expect(cleaned).toContain('Check Llama 3.3 at Official Website');
    expect(cleaned).toContain('Fast inference.');
    expect(cleaned).toContain('Open weights.');
    expect(cleaned).toContain('Python code example omitted.');
  });

  it('normalizes markdown tables without reading separator rows', () => {
    const table = [
      '| Model | Speed |',
      '| --- | --- |',
      '| GPT-OSS 20B | Sub-50ms |',
    ].join('\n');

    const cleaned = cleanMarkdownForSpeech(table);
    expect(cleaned).not.toContain('---');
    expect(cleaned).not.toContain('|');
    expect(cleaned).toContain('Model, Speed.');
    expect(cleaned).toContain('GPT-OSS 20B, Sub-50ms.');
  });
});

describe('splitIntoSpeechChunks & extractSpeakableChunks', () => {
  it('does not split inside decimals, version numbers, or abbreviations', () => {
    const chunks = splitIntoSpeechChunks(
      'Llama 3.3 scores 94.6% vs. Dr. Smith benchmarks, e.g. faster coding. Next sentence here.',
      true
    );
    expect(chunks).toEqual([
      'Llama 3.3 scores 94.6% vs. Dr. Smith benchmarks, e.g. faster coding.',
      'Next sentence here.',
    ]);
  });

  it('emits only completed sentences during streaming and holds partial tails', () => {
    expect(extractSpeakableChunks('First sentence is ready. Second is still', false)).toEqual([
      'First sentence is ready.',
    ]);
    expect(extractSpeakableChunks('First sentence is ready. ', false)).toEqual([
      'First sentence is ready.',
    ]);
    expect(extractSpeakableChunks('First sentence is ready. Second is still', true)).toEqual([
      'First sentence is ready.',
      'Second is still',
    ]);
  });

  it('hides incomplete code fences and markdown links while streaming', () => {
    expect(extractSpeakableChunks('Intro done. ```python\ndef foo():', false)).toEqual([
      'Intro done.',
    ]);
    expect(extractSpeakableChunks('Intro done. Read [Docs](https://exam', false)).toEqual([
      'Intro done.',
    ]);
  });

  it('splits oversized sentences cleanly under the max chunk length', () => {
    const longSentence =
      'Modern language models combine mixture of experts routing, speculative decoding, flash attention kernels, quantized KV caching, continuous batching, and tensor parallelism to deliver remarkably low latency across demanding production workloads.';
    const chunks = splitIntoSpeechChunks(longSentence, true, 120);
    expect(chunks.length).toBeGreaterThan(1);
    for (const chunk of chunks) {
      expect(chunk.length).toBeLessThanOrEqual(120);
    }
  });
});

describe('rankVoices & pickBestVoice', () => {
  it('prioritizes Neural/Natural voices over legacy robotic voices', () => {
    const david = makeVoice({ name: 'Microsoft David - English (United States)', lang: 'en-US', default: true });
    const zira = makeVoice({ name: 'Microsoft Zira - English (United States)', lang: 'en-US' });
    const google = makeVoice({ name: 'Google US English', lang: 'en-US', localService: false });
    const aria = makeVoice({
      name: 'Microsoft Aria Online (Natural) - English (United States)',
      lang: 'en-US',
      localService: false,
    });
    const french = makeVoice({ name: 'Google français', lang: 'fr-FR', localService: false });

    const ranked = rankVoices([david, zira, french, google, aria], 'en-US');
    expect(ranked[0].voice.name).toBe(aria.name);
    expect(ranked[0].quality).toBe('Neural');
    expect(ranked[1].voice.name).toBe(google.name);
    expect(pickBestVoice([david, zira, google, aria], null, 'en-US')?.name).toBe(aria.name);
    expect(pickBestVoice([david, zira, google, aria], google.name, 'en-US')?.name).toBe(google.name);
  });
});

describe('RealtimeSpeechPlayer', () => {
  class MockUtterance {
    text: string;
    rate = 1;
    pitch = 1;
    lang = '';
    voice: SpeechSynthesisVoice | null = null;
    onend: ((ev: Event) => void) | null = null;
    onerror: ((ev: SpeechSynthesisErrorEvent) => void) | null = null;
    constructor(text: string) {
      this.text = text;
    }
  }

  let spoken: MockUtterance[] = [];
  let cancelCount = 0;

  beforeEach(() => {
    spoken = [];
    cancelCount = 0;
    vi.stubGlobal('SpeechSynthesisUtterance', MockUtterance);
    vi.stubGlobal('window', {
      localStorage: {
        getItem: () => null,
        setItem: () => {},
      },
      speechSynthesis: {
        speaking: false,
        paused: false,
        getVoices: () => [
          makeVoice({ name: 'Microsoft Aria Online (Natural) - English (United States)', lang: 'en-US', localService: false }),
        ],
        speak: (u: MockUtterance) => {
          spoken.push(u);
        },
        cancel: () => {
          cancelCount++;
        },
        pause: () => {},
        resume: () => {},
      },
    });
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('streams sentences in real time, waits for more tokens, and ignores stale cancel callbacks', () => {
    const player = new RealtimeSpeechPlayer({ voiceURI: null, rate: 1.15, autoRead: true });
    const snapshots: ReturnType<RealtimeSpeechPlayer['getSnapshot']>[] = [];
    player.subscribe((s) => snapshots.push(s));

    // Start while stream has produced zero completed sentences
    player.start(1, 'Generating first', false);
    expect(spoken).toHaveLength(0);
    expect(player.getSnapshot().waitingForStream).toBe(true);
    expect(player.getSnapshot().status).toBe('speaking');

    // Stream finishes first sentence
    player.feed(1, 'Generating first sentence. Starting next', false);
    expect(spoken).toHaveLength(1);
    expect(spoken[0].text).toBe('Generating first sentence.');
    expect(spoken[0].rate).toBe(1.15);

    const firstUtterance = spoken[0];
    // Complete first sentence while still streaming -> waits for next sentence
    firstUtterance.onend?.(new Event('end'));
    expect(player.getSnapshot().waitingForStream).toBe(true);
    expect(player.getSnapshot().status).toBe('speaking');

    // Finalize stream -> speaks second sentence immediately
    player.feed(1, 'Generating first sentence. Starting next one.', true);
    expect(spoken).toHaveLength(2);
    expect(spoken[1].text).toBe('Starting next one.');

    // Stale callback from first utterance must not advance the second utterance
    firstUtterance.onend?.(new Event('end'));
    expect(player.getSnapshot().status).toBe('speaking');
    expect(player.getSnapshot().chunkIndex).toBe(1);

    // Finish second utterance -> returns cleanly to idle
    spoken[1].onend?.(new Event('end'));
    expect(player.getSnapshot().status).toBe('idle');
    expect(cancelCount).toBeGreaterThanOrEqual(1);
  });
});

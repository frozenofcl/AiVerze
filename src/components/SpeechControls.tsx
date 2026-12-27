import React, { useEffect, useRef } from 'react';
import { Pause, Play, SlidersHorizontal, Square, Volume2, VolumeX } from 'lucide-react';
import {
  SPEECH_RATES,
  type RankedVoice,
  type SpeechPlaybackState,
  type SpeechPreferences,
} from '../lib/tts';

interface SpeechSettingsPopoverProps {
  open: boolean;
  onClose: () => void;
  prefs: SpeechPreferences;
  rankedVoices: RankedVoice[];
  supported: boolean;
  onUpdatePrefs: (patch: Partial<SpeechPreferences>) => void;
  onPreview: () => void;
  compact?: boolean;
}

export const SpeechSettingsPopover: React.FC<SpeechSettingsPopoverProps> = ({
  open,
  onClose,
  prefs,
  rankedVoices,
  supported,
  onUpdatePrefs,
  onPreview,
  compact = false,
}) => {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const handlePointerDown = (e: PointerEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        onClose();
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        onClose();
      }
    };
    document.addEventListener('pointerdown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown, true);
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown, true);
    };
  }, [open, onClose]);

  if (!open) return null;

  const autoVoice = rankedVoices[0];

  return (
    <div
      ref={ref}
      role="dialog"
      aria-label="Voice reading settings"
      className={`absolute right-0 top-full mt-2 z-50 rounded-2xl border border-neutral-200/90 dark:border-white/[0.1] bg-white dark:bg-[#121212] shadow-2xl p-3.5 text-left animate-[fadeUp_0.15s_ease-out] ${
        compact ? 'w-[264px]' : 'w-[292px]'
      }`}
    >
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-1.5 text-xs font-semibold text-neutral-900 dark:text-white">
          <SlidersHorizontal size={13} className="text-indigo-500" />
          <span>Voice Reading</span>
        </div>
        {supported && (
          <button
            type="button"
            onClick={onPreview}
            className="inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[11px] font-medium bg-indigo-50 dark:bg-indigo-500/15 text-indigo-600 dark:text-indigo-300 hover:bg-indigo-100 dark:hover:bg-indigo-500/25 transition-colors cursor-pointer"
          >
            <Volume2 size={11} />
            <span>Preview</span>
          </button>
        )}
      </div>

      {!supported ? (
        <p className="text-xs text-neutral-500 dark:text-neutral-400 leading-relaxed">
          Speech synthesis is not supported in this browser.
        </p>
      ) : (
        <div className="space-y-3">
          {/* Auto-read live toggle */}
          <label className="flex items-center justify-between gap-2 p-2.5 rounded-xl bg-neutral-50 dark:bg-[#191919] border border-neutral-200/70 dark:border-white/[0.06] cursor-pointer">
            <div>
              <div className="text-xs font-medium text-neutral-900 dark:text-white">
                Auto-read replies live
              </div>
              <div className="text-[11px] text-neutral-500 dark:text-neutral-400">
                Speaks sentence by sentence as Vox streams
              </div>
            </div>
            <input
              type="checkbox"
              checked={prefs.autoRead}
              onChange={(e) => onUpdatePrefs({ autoRead: e.target.checked })}
              className="h-4 w-4 rounded accent-indigo-600 cursor-pointer shrink-0"
            />
          </label>

          {/* Voice picker */}
          <div>
            <label
              htmlFor="vox-voice-select"
              className="block text-[11px] font-medium text-neutral-500 dark:text-neutral-400 mb-1"
            >
              Voice
            </label>
            <select
              id="vox-voice-select"
              value={prefs.voiceURI ?? ''}
              onChange={(e) => onUpdatePrefs({ voiceURI: e.target.value || null })}
              className="w-full px-2.5 py-1.5 rounded-xl border border-neutral-200 dark:border-white/[0.1] bg-white dark:bg-[#191919] text-xs text-neutral-900 dark:text-white outline-none focus:border-indigo-500"
            >
              <option value="">
                Auto{autoVoice ? ` · ${autoVoice.label} (${autoVoice.quality})` : ''}
              </option>
              {rankedVoices.slice(0, 24).map((rv) => (
                <option key={rv.voice.voiceURI || rv.voice.name} value={rv.voice.voiceURI || rv.voice.name}>
                  {rv.label} · {rv.quality} ({rv.voice.lang})
                </option>
              ))}
            </select>
          </div>

          {/* Speed selector */}
          <div>
            <div className="flex items-center justify-between text-[11px] font-medium text-neutral-500 dark:text-neutral-400 mb-1.5">
              <span>Speed</span>
              <span className="font-mono text-neutral-700 dark:text-neutral-300">{prefs.rate}x</span>
            </div>
            <div className="grid grid-cols-5 gap-1">
              {SPEECH_RATES.map((rate) => {
                const active = Math.abs(prefs.rate - rate) < 0.01;
                return (
                  <button
                    key={rate}
                    type="button"
                    onClick={() => onUpdatePrefs({ rate })}
                    className={`py-1 rounded-lg text-[11px] font-mono transition-colors cursor-pointer border ${
                      active
                        ? 'bg-indigo-600 text-white border-indigo-600 font-semibold'
                        : 'bg-neutral-50 dark:bg-[#191919] text-neutral-600 dark:text-neutral-300 border-neutral-200/80 dark:border-white/[0.08] hover:border-indigo-400'
                    }`}
                  >
                    {rate}x
                  </button>
                );
              })}
            </div>
          </div>

          {rankedVoices.length > 0 && rankedVoices[0].quality === 'Standard' && (
            <p className="text-[10.5px] text-neutral-500 dark:text-neutral-400 leading-snug">
              Tip: Microsoft Edge or Chrome desktop provide higher-quality Natural/Neural voices.
            </p>
          )}
        </div>
      )}
    </div>
  );
};

interface LiveReadingBarProps {
  state: SpeechPlaybackState;
  onPause: () => void;
  onResume: () => void;
  onStop: () => void;
  compact?: boolean;
}

export const LiveReadingBar: React.FC<LiveReadingBarProps> = ({
  state,
  onPause,
  onResume,
  onStop,
  compact = false,
}) => {
  if (state.status === 'idle') return null;

  const isPaused = state.status === 'paused';
  const progressPct =
    state.totalChunks > 0
      ? Math.min(100, Math.round(((state.chunkIndex + 1) / state.totalChunks) * 100))
      : 0;

  return (
    <div
      className={`mt-2.5 rounded-xl border border-indigo-200/80 dark:border-indigo-500/30 bg-indigo-50/70 dark:bg-indigo-500/10 ${
        compact ? 'px-2.5 py-1.5' : 'px-3 py-2'
      } flex flex-col gap-1.5`}
      aria-live="off"
    >
      <div className="flex items-center gap-2 min-w-0">
        <span
          className={`shrink-0 inline-flex items-center gap-1 font-semibold text-indigo-700 dark:text-indigo-300 ${
            compact ? 'text-[10px]' : 'text-[11px]'
          }`}
        >
          {isPaused ? (
            <VolumeX size={compact ? 11 : 12} />
          ) : (
            <Volume2 size={compact ? 11 : 12} className="animate-pulse" />
          )}
          <span>
            {isPaused
              ? 'Paused'
              : state.waitingForStream
              ? 'Listening for stream…'
              : `Reading ${state.chunkIndex + 1}/${Math.max(1, state.totalChunks)}`}
          </span>
        </span>

        {state.activeText && !state.waitingForStream && (
          <span
            className={`flex-1 min-w-0 truncate text-neutral-600 dark:text-neutral-300 ${
              compact ? 'text-[10.5px]' : 'text-xs'
            }`}
            title={state.activeText}
          >
            {state.activeText}
          </span>
        )}

        <div className="flex items-center gap-1 shrink-0 ml-auto">
          <button
            type="button"
            onClick={isPaused ? onResume : onPause}
            className="p-1 rounded-md text-indigo-700 dark:text-indigo-200 hover:bg-indigo-200/60 dark:hover:bg-indigo-500/20 transition-colors cursor-pointer"
            title={isPaused ? 'Resume reading' : 'Pause reading'}
            aria-label={isPaused ? 'Resume reading' : 'Pause reading'}
          >
            {isPaused ? <Play size={compact ? 11 : 12} /> : <Pause size={compact ? 11 : 12} />}
          </button>
          <button
            type="button"
            onClick={onStop}
            className="p-1 rounded-md text-indigo-700 dark:text-indigo-200 hover:bg-indigo-200/60 dark:hover:bg-indigo-500/20 transition-colors cursor-pointer"
            title="Stop reading"
            aria-label="Stop reading"
          >
            <Square size={compact ? 10 : 11} fill="currentColor" />
          </button>
        </div>
      </div>

      <div className="h-1 w-full rounded-full bg-indigo-200/60 dark:bg-white/[0.08] overflow-hidden">
        <div
          className={`h-full rounded-full bg-indigo-600 dark:bg-indigo-400 transition-all duration-300 ${
            state.waitingForStream ? 'animate-pulse' : ''
          }`}
          style={{ width: `${state.waitingForStream ? 100 : progressPct}%` }}
        />
      </div>
    </div>
  );
};

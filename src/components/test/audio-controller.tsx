"use client";

import { Loader2, Pause, Play, RotateCcw, RotateCw, Volume2 } from "lucide-react";
import { cn, formatClock } from "@/lib/utils";
import type { AudioEngine } from "@/hooks/use-audio-engine";

const SPEEDS = [0.75, 1, 1.25];

/** Sticky player: play/pause, −10s/+10s, scrubber and playback speed. */
export function AudioController({ engine }: { engine: AudioEngine }) {
  const { mode, playing, currentTime, duration, rate } = engine;
  const disabled = mode === "loading" || mode === "unsupported";

  return (
    <div className="sticky top-14 z-20 border-b border-border bg-white/95 backdrop-blur">
      <div className="mx-auto flex max-w-5xl flex-wrap items-center gap-2 px-3 py-2 sm:flex-nowrap sm:gap-3 sm:px-4">
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => engine.skip(-10)}
            disabled={disabled}
            className="relative flex h-9 w-9 items-center justify-center rounded-full text-ink hover:bg-slate-100 disabled:opacity-40"
            aria-label="Back 10 seconds"
            title="−10s"
          >
            <RotateCcw className="h-5 w-5" />
            <span className="absolute text-[8px] font-bold">10</span>
          </button>
          <button
            type="button"
            onClick={engine.toggle}
            disabled={disabled}
            className="flex h-11 w-11 items-center justify-center rounded-full bg-brand text-white shadow-sm hover:bg-brand-700 disabled:opacity-40"
            aria-label={playing ? "Pause" : "Play"}
          >
            {mode === "loading" ? <Loader2 className="h-5 w-5 animate-spin" /> : playing ? <Pause className="h-5 w-5" /> : <Play className="ml-0.5 h-5 w-5" />}
          </button>
          <button
            type="button"
            onClick={() => engine.skip(10)}
            disabled={disabled}
            className="relative flex h-9 w-9 items-center justify-center rounded-full text-ink hover:bg-slate-100 disabled:opacity-40"
            aria-label="Forward 10 seconds"
            title="+10s"
          >
            <RotateCw className="h-5 w-5" />
            <span className="absolute text-[8px] font-bold">10</span>
          </button>
        </div>

        <div className="order-last flex w-full min-w-0 items-center gap-2 sm:order-none sm:flex-1">
          <span className="w-11 shrink-0 text-right font-mono text-xs tabular-nums text-muted">{formatClock(currentTime)}</span>
          <input
            type="range"
            min={0}
            max={Math.max(1, duration)}
            step={0.1}
            value={Math.min(currentTime, duration)}
            onChange={(e) => engine.seek(Number(e.target.value))}
            disabled={disabled}
            className="h-1.5 w-full cursor-pointer accent-brand"
            aria-label="Seek"
          />
          <span className="w-11 shrink-0 font-mono text-xs tabular-nums text-muted">{formatClock(duration)}</span>
        </div>

        <div className="ml-auto flex items-center gap-1 rounded-md border border-border p-0.5" role="group" aria-label="Playback speed">
          {SPEEDS.map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => engine.setRate(s)}
              disabled={disabled}
              className={cn(
                "rounded px-2 py-1 text-xs font-semibold tabular-nums",
                rate === s ? "bg-brand text-white" : "text-muted hover:text-ink",
              )}
            >
              {s}×
            </button>
          ))}
        </div>
        {mode === "tts" && (
          <span className="hidden items-center gap-1 text-[11px] text-muted lg:inline-flex" title="No recording attached — the transcript is narrated by your browser's text-to-speech voices.">
            <Volume2 className="h-3.5 w-3.5" /> Synthesized narration
          </span>
        )}
      </div>
      {(engine.error || mode === "unsupported") && (
        <p className="border-t border-amber-200 bg-warning-soft px-4 py-1.5 text-center text-xs text-amber-800">
          {mode === "unsupported"
            ? "Your browser cannot play this section (no audio file and no speech synthesis). Please use Chrome, Edge or Safari."
            : engine.error}
        </p>
      )}
    </div>
  );
}

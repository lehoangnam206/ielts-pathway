"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { TranscriptLine } from "@/lib/types";
import { pickEnglishVoice, useVoices } from "./use-speech-synthesis";

export type AudioMode = "loading" | "file" | "tts" | "unsupported";

export interface AudioEngine {
  mode: AudioMode;
  playing: boolean;
  currentTime: number;
  duration: number;
  rate: number;
  error: string | null;
  play: () => void;
  pause: () => void;
  toggle: () => void;
  seek: (time: number) => void;
  skip: (delta: number) => void;
  setRate: (rate: number) => void;
}

/**
 * Unified audio player for the Listening room.
 *  - "file" mode plays a real recording (audioUrl) through an HTMLAudioElement.
 *  - "tts" mode is the built-in fallback: the timestamped transcript is narrated line by line
 *    with the Web Speech API (a different voice per speaker), driven by a virtual clock so that
 *    play/pause, ±10s, seeking, the scrubber and 0.75×–1.25× speed all behave like a real track.
 */
export function useAudioEngine({ audioUrl, transcript }: { audioUrl: string | null; transcript: TranscriptLine[] }): AudioEngine {
  const [mode, setMode] = useState<AudioMode>("loading");
  const [playing, setPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [fileDuration, setFileDuration] = useState(0);
  const [rate, setRateState] = useState(1);
  const [error, setError] = useState<string | null>(null);
  const { voices } = useVoices();

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const tokenRef = useRef(0);
  const clockRef = useRef<{ base: number; wall: number; segEnd: number } | null>(null);
  const timeRef = useRef(0);
  const rateRef = useRef(1);
  timeRef.current = currentTime;
  rateRef.current = rate;

  const ttsDuration = transcript.length ? transcript[transcript.length - 1].end : 0;
  const speakers = useMemo(() => Array.from(new Set(transcript.map((l) => l.speaker))), [transcript]);

  // ── Choose the mode ──────────────────────────────────────────────────────
  useEffect(() => {
    const ttsAvailable = typeof window !== "undefined" && "speechSynthesis" in window;
    const fallback = () => setMode(ttsAvailable && transcript.length > 0 ? "tts" : "unsupported");
    if (!audioUrl) {
      fallback();
      return;
    }
    const audio = new Audio();
    audio.preload = "metadata";
    audioRef.current = audio;
    const onMeta = () => {
      setFileDuration(audio.duration || 0);
      setMode("file");
    };
    const onTime = () => setCurrentTime(audio.currentTime);
    const onPlay = () => setPlaying(true);
    const onPause = () => setPlaying(false);
    const onEnded = () => setPlaying(false);
    const onError = () => {
      setError("The audio file could not be loaded — using synthesized narration instead.");
      audioRef.current = null;
      fallback();
    };
    audio.addEventListener("loadedmetadata", onMeta);
    audio.addEventListener("timeupdate", onTime);
    audio.addEventListener("play", onPlay);
    audio.addEventListener("pause", onPause);
    audio.addEventListener("ended", onEnded);
    audio.addEventListener("error", onError);
    audio.src = audioUrl;
    return () => {
      audio.pause();
      audio.removeEventListener("loadedmetadata", onMeta);
      audio.removeEventListener("timeupdate", onTime);
      audio.removeEventListener("play", onPlay);
      audio.removeEventListener("pause", onPause);
      audio.removeEventListener("ended", onEnded);
      audio.removeEventListener("error", onError);
      audio.src = "";
      audioRef.current = null;
    };
  }, [audioUrl, transcript.length]);

  // ── TTS engine ───────────────────────────────────────────────────────────
  const stopTts = useCallback(() => {
    tokenRef.current += 1;
    clockRef.current = null;
    if (typeof window !== "undefined" && "speechSynthesis" in window) window.speechSynthesis.cancel();
  }, []);

  const speakFrom = useCallback(
    (index: number) => {
      stopTts();
      const token = tokenRef.current;
      if (index >= transcript.length) {
        setPlaying(false);
        setCurrentTime(ttsDuration);
        return;
      }
      const line = transcript[index];
      const utterance = new SpeechSynthesisUtterance(line.text);
      const speakerIndex = Math.max(0, speakers.indexOf(line.speaker));
      const voice = pickEnglishVoice(voices, speakerIndex);
      if (voice) {
        utterance.voice = voice;
        utterance.lang = voice.lang;
      } else {
        utterance.lang = "en-GB";
      }
      utterance.pitch = speakerIndex % 2 === 0 ? 1 : 1.15;
      utterance.rate = rateRef.current;
      const advance = () => {
        if (token !== tokenRef.current) return;
        speakFrom(index + 1);
      };
      utterance.onend = advance;
      utterance.onerror = (e) => {
        if (token !== tokenRef.current) return;
        if (e.error === "interrupted" || e.error === "canceled") return;
        setError(`Speech synthesis error: ${e.error}`);
        advance();
      };
      clockRef.current = { base: line.start, wall: Date.now(), segEnd: line.end };
      setCurrentTime(line.start);
      setPlaying(true);
      window.speechSynthesis.speak(utterance);
    },
    [speakers, stopTts, transcript, ttsDuration, voices],
  );

  // Virtual clock for TTS mode.
  useEffect(() => {
    if (mode !== "tts" || !playing) return;
    const id = window.setInterval(() => {
      const c = clockRef.current;
      if (!c) return;
      const t = c.base + ((Date.now() - c.wall) / 1000) * rateRef.current;
      setCurrentTime(Math.min(t, c.segEnd));
    }, 150);
    return () => window.clearInterval(id);
  }, [mode, playing]);

  const lineIndexAt = useCallback(
    (time: number) => {
      const idx = transcript.findIndex((l) => l.end > time + 0.05);
      return idx === -1 ? transcript.length : idx;
    },
    [transcript],
  );

  // Stop narration when leaving the page.
  useEffect(() => () => stopTts(), [stopTts]);

  // ── Public controls ──────────────────────────────────────────────────────
  const duration = mode === "file" ? fileDuration : ttsDuration;

  const play = useCallback(() => {
    setError(null);
    if (mode === "file" && audioRef.current) {
      void audioRef.current.play().catch(() => setError("Playback was blocked by the browser. Press play again."));
    } else if (mode === "tts") {
      const start = timeRef.current >= ttsDuration - 0.1 ? 0 : timeRef.current;
      speakFrom(lineIndexAt(start));
    }
  }, [mode, ttsDuration, speakFrom, lineIndexAt]);

  const pause = useCallback(() => {
    if (mode === "file") audioRef.current?.pause();
    else if (mode === "tts") {
      stopTts();
      setPlaying(false);
    }
  }, [mode, stopTts]);

  const seek = useCallback(
    (time: number) => {
      const t = Math.max(0, Math.min(duration, time));
      timeRef.current = t;
      if (mode === "file" && audioRef.current) {
        audioRef.current.currentTime = t;
        setCurrentTime(t);
      } else if (mode === "tts") {
        if (playing) {
          speakFrom(lineIndexAt(t));
        } else {
          setCurrentTime(t);
        }
      }
    },
    [duration, mode, playing, speakFrom, lineIndexAt],
  );

  const setRate = useCallback(
    (next: number) => {
      setRateState(next);
      rateRef.current = next;
      if (mode === "file" && audioRef.current) audioRef.current.playbackRate = next;
      else if (mode === "tts" && playing) speakFrom(lineIndexAt(timeRef.current));
    },
    [mode, playing, speakFrom, lineIndexAt],
  );

  return {
    mode,
    playing,
    currentTime,
    duration,
    rate,
    error,
    play,
    pause,
    toggle: () => (playing ? pause() : play()),
    seek,
    skip: (delta: number) => seek(timeRef.current + delta),
    setRate,
  };
}

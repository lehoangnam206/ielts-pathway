"use client";

import { useCallback, useEffect, useState } from "react";

/** Picks the most natural available English voice, preferring British English (IELTS standard). */
export function pickEnglishVoice(voices: SpeechSynthesisVoice[], index = 0): SpeechSynthesisVoice | null {
  const english = voices.filter((v) => v.lang.toLowerCase().startsWith("en"));
  if (english.length === 0) return null;
  const score = (v: SpeechSynthesisVoice) =>
    (v.lang.toLowerCase() === "en-gb" ? 4 : 0) +
    (/natural|neural|premium|enhanced/i.test(v.name) ? 3 : 0) +
    (/google|microsoft|samantha|daniel|serena/i.test(v.name) ? 2 : 0) +
    (v.localService ? 0 : 1);
  const ranked = [...english].sort((a, b) => score(b) - score(a));
  return ranked[index % ranked.length] ?? null;
}

export function useVoices() {
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);
  // Detected after mount so server and client render the same markup.
  const [supported, setSupported] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
    setSupported(true);
    const load = () => setVoices(window.speechSynthesis.getVoices());
    load();
    window.speechSynthesis.addEventListener("voiceschanged", load);
    return () => window.speechSynthesis.removeEventListener("voiceschanged", load);
  }, []);

  return { voices, supported };
}

/** Simple text-to-speech for vocabulary audio and examiner questions. */
export function useSpeechSynthesis() {
  const { voices, supported } = useVoices();
  const [speaking, setSpeaking] = useState(false);

  const speak = useCallback(
    (text: string, opts: { rate?: number; onEnd?: () => void } = {}) => {
      if (!supported || !text.trim()) {
        opts.onEnd?.();
        return;
      }
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(text);
      const voice = pickEnglishVoice(voices);
      if (voice) {
        utterance.voice = voice;
        utterance.lang = voice.lang;
      } else {
        utterance.lang = "en-GB";
      }
      utterance.rate = opts.rate ?? 0.95;
      utterance.onstart = () => setSpeaking(true);
      utterance.onend = () => {
        setSpeaking(false);
        opts.onEnd?.();
      };
      utterance.onerror = () => {
        setSpeaking(false);
        opts.onEnd?.();
      };
      window.speechSynthesis.speak(utterance);
    },
    [supported, voices],
  );

  const cancel = useCallback(() => {
    if (supported) window.speechSynthesis.cancel();
    setSpeaking(false);
  }, [supported]);

  useEffect(() => () => {
    if (typeof window !== "undefined" && "speechSynthesis" in window) window.speechSynthesis.cancel();
  }, []);

  return { speak, cancel, speaking, supported };
}

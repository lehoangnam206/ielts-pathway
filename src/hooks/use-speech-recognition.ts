"use client";

import { useCallback, useEffect, useRef, useState } from "react";

// Minimal typings for the Web Speech API (not included in TypeScript's DOM lib).
interface SpeechRecognitionAlternativeLike {
  transcript: string;
}
interface SpeechRecognitionResultLike {
  isFinal: boolean;
  0: SpeechRecognitionAlternativeLike;
}
interface SpeechRecognitionEventLike {
  resultIndex: number;
  results: { length: number; [index: number]: SpeechRecognitionResultLike };
}
interface SpeechRecognitionLike {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: ((e: SpeechRecognitionEventLike) => void) | null;
  onerror: ((e: { error: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
}
type SpeechRecognitionCtor = new () => SpeechRecognitionLike;

function getCtor(): SpeechRecognitionCtor | null {
  if (typeof window === "undefined") return null;
  const w = window as unknown as { SpeechRecognition?: SpeechRecognitionCtor; webkitSpeechRecognition?: SpeechRecognitionCtor };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
}

/**
 * Live speech-to-text preview. Chrome stops recognition after silences, so while `listening`
 * is true the hook transparently restarts it and keeps accumulating the final transcript.
 */
export function useSpeechRecognition(lang = "en-GB") {
  const [supported, setSupported] = useState(false);
  const [listening, setListening] = useState(false);
  const [finalText, setFinalText] = useState("");
  const [interim, setInterim] = useState("");
  const [error, setError] = useState<string | null>(null);
  const recRef = useRef<SpeechRecognitionLike | null>(null);
  const activeRef = useRef(false);
  const finalRef = useRef("");

  useEffect(() => {
    setSupported(getCtor() !== null);
    return () => {
      activeRef.current = false;
      recRef.current?.abort();
    };
  }, []);

  const start = useCallback(() => {
    const Ctor = getCtor();
    if (!Ctor) return false;
    recRef.current?.abort();
    finalRef.current = "";
    setFinalText("");
    setInterim("");
    setError(null);
    activeRef.current = true;

    const launch = () => {
      const rec = new Ctor();
      rec.lang = lang;
      rec.continuous = true;
      rec.interimResults = true;
      rec.onresult = (e) => {
        let interimText = "";
        for (let i = e.resultIndex; i < e.results.length; i++) {
          const result = e.results[i];
          const text = result[0].transcript;
          if (result.isFinal) finalRef.current = `${finalRef.current} ${text}`.replace(/\s+/g, " ").trim();
          else interimText += text;
        }
        setFinalText(finalRef.current);
        setInterim(interimText.trim());
      };
      rec.onerror = (e) => {
        if (e.error === "no-speech" || e.error === "aborted") return;
        if (e.error === "not-allowed" || e.error === "service-not-allowed") {
          activeRef.current = false;
          setError("Speech recognition was blocked. You can type your answer instead.");
        } else if (e.error === "network") {
          setError("Speech recognition needs an internet connection in this browser. You can type your answer instead.");
        } else {
          setError(`Speech recognition error: ${e.error}`);
        }
      };
      rec.onend = () => {
        if (activeRef.current) {
          try {
            launch();
          } catch {
            setListening(false);
          }
        } else {
          setListening(false);
        }
      };
      recRef.current = rec;
      rec.start();
    };

    try {
      launch();
      setListening(true);
      return true;
    } catch {
      activeRef.current = false;
      setListening(false);
      return false;
    }
  }, [lang]);

  /** Stops listening and returns the full transcript including any pending interim words. */
  const stop = useCallback((): string => {
    activeRef.current = false;
    recRef.current?.stop();
    setListening(false);
    const combined = `${finalRef.current} ${interim}`.replace(/\s+/g, " ").trim();
    setInterim("");
    return combined;
  }, [interim]);

  return { supported, listening, transcript: `${finalText}${interim ? ` ${interim}` : ""}`.trim(), error, start, stop };
}

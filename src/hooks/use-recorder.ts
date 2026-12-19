"use client";

import { useCallback, useEffect, useRef, useState } from "react";

export type MicPermission = "unknown" | "granted" | "denied" | "unsupported";

function pickMimeType(): string | undefined {
  if (typeof MediaRecorder === "undefined") return undefined;
  const candidates = ["audio/webm;codecs=opus", "audio/webm", "audio/mp4", "audio/ogg;codecs=opus"];
  return candidates.find((t) => MediaRecorder.isTypeSupported(t));
}

/**
 * Microphone recorder built on MediaRecorder. The microphone stream is opened once and reused
 * for every answer; it is released when the component unmounts.
 */
export function useRecorder() {
  const [permission, setPermission] = useState<MicPermission>("unknown");
  const [recording, setRecording] = useState(false);
  const streamRef = useRef<MediaStream | null>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);

  useEffect(() => {
    if (typeof window === "undefined" || !navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === "undefined") {
      setPermission("unsupported");
    }
    return () => {
      recorderRef.current?.state === "recording" && recorderRef.current.stop();
      streamRef.current?.getTracks().forEach((t) => t.stop());
    };
  }, []);

  /** Asks for microphone access. Returns true when recording is possible. */
  const requestPermission = useCallback(async (): Promise<boolean> => {
    if (streamRef.current) return true;
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === "undefined") {
      setPermission("unsupported");
      return false;
    }
    try {
      streamRef.current = await navigator.mediaDevices.getUserMedia({
        audio: { echoCancellation: true, noiseSuppression: true },
      });
      setPermission("granted");
      return true;
    } catch {
      setPermission("denied");
      return false;
    }
  }, []);

  const start = useCallback(async (): Promise<boolean> => {
    const ok = await requestPermission();
    if (!ok || !streamRef.current) return false;
    if (recorderRef.current?.state === "recording") return true;
    const mimeType = pickMimeType();
    const recorder = new MediaRecorder(streamRef.current, mimeType ? { mimeType } : undefined);
    chunksRef.current = [];
    recorder.ondataavailable = (e) => {
      if (e.data.size > 0) chunksRef.current.push(e.data);
    };
    recorder.start(1000);
    recorderRef.current = recorder;
    setRecording(true);
    return true;
  }, [requestPermission]);

  /** Stops the current recording and resolves with the audio (or null if nothing was recorded). */
  const stop = useCallback(async (): Promise<Blob | null> => {
    const recorder = recorderRef.current;
    if (!recorder || recorder.state === "inactive") {
      setRecording(false);
      return null;
    }
    return new Promise((resolve) => {
      recorder.onstop = () => {
        setRecording(false);
        const type = recorder.mimeType || "audio/webm";
        const blob = chunksRef.current.length ? new Blob(chunksRef.current, { type }) : null;
        chunksRef.current = [];
        recorderRef.current = null;
        resolve(blob);
      };
      recorder.stop();
    });
  }, []);

  return { permission, recording, requestPermission, start, stop };
}

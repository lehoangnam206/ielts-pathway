"use client";

import * as React from "react";

export type ExplanationLang = "en" | "vi";

interface LanguageContextValue {
  lang: ExplanationLang;
  setLang: (lang: ExplanationLang) => void;
  toggle: () => void;
}

const LanguageContext = React.createContext<LanguageContextValue | null>(null);
const STORAGE_KEY = "ielts-pathway:explanation-lang";

/** Global EN/VI toggle for explanations and feedback in review modes. Defaults to Vietnamese. */
export function LanguageProvider({ children }: { children: React.ReactNode }) {
  const [lang, setLangState] = React.useState<ExplanationLang>("vi");

  React.useEffect(() => {
    try {
      const stored = window.localStorage.getItem(STORAGE_KEY);
      if (stored === "en" || stored === "vi") setLangState(stored);
    } catch {
      // Storage can be unavailable (private mode); keep the default.
    }
  }, []);

  const setLang = React.useCallback((next: ExplanationLang) => {
    setLangState(next);
    try {
      window.localStorage.setItem(STORAGE_KEY, next);
    } catch {
      // ignore
    }
  }, []);

  const value = React.useMemo<LanguageContextValue>(
    () => ({ lang, setLang, toggle: () => setLang(lang === "en" ? "vi" : "en") }),
    [lang, setLang],
  );

  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
}

export function useExplanationLang(): LanguageContextValue {
  const ctx = React.useContext(LanguageContext);
  if (!ctx) throw new Error("useExplanationLang must be used inside <LanguageProvider>");
  return ctx;
}

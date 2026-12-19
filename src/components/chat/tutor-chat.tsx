"use client";

import * as React from "react";
import { usePathname } from "next/navigation";
import { Bot, Loader2, MessageCircleQuestion, RotateCcw, Send, Square, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { isExamRoute } from "@/components/layout/app-shell";
import { cn } from "@/lib/utils";
import { ChatMarkdown } from "./chat-markdown";

interface ChatMessage {
  role: "user" | "assistant";
  content: string;
}

/** A graded attempt the tutor should discuss. */
export interface TutorChatContext {
  evaluationId: string;
  label: string;
}

interface TutorChatApi {
  openChat: (options?: { context?: TutorChatContext; prompt?: string }) => void;
}

const TutorChatContextObj = React.createContext<TutorChatApi | null>(null);
const STORAGE_KEY = "ielts-pathway:tutor-chat";
const MAX_INPUT = 4000;
/** Matches the server's history window; older turns stay on screen but aren't sent. */
const HISTORY_SENT = 12;

const GENERAL_SUGGESTIONS = [
  "Làm sao để tăng Writing từ 6.0 lên 7.0?",
  "Cách viết overview cho Writing Task 1?",
  "Phân biệt 'affect' và 'effect'",
  "Lộ trình ôn 3 tháng để đạt band 6.5",
];

const EVALUATION_SUGGESTIONS = [
  "Lỗi lớn nhất trong bài của mình là gì?",
  "Vì sao tiêu chí thấp nhất của mình chỉ được điểm đó?",
  "Mình cần làm gì để đạt band mục tiêu?",
  "Viết lại đoạn đầu của bài giúp mình và giải thích",
];

interface StoredChat {
  messages: ChatMessage[];
  context: TutorChatContext | null;
}

function loadStored(): StoredChat | null {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as StoredChat;
    if (!Array.isArray(parsed.messages)) return null;
    return {
      messages: parsed.messages.filter(
        (m) => (m.role === "user" || m.role === "assistant") && typeof m.content === "string" && m.content.trim(),
      ),
      context: parsed.context && typeof parsed.context.evaluationId === "string" ? parsed.context : null,
    };
  } catch {
    return null;
  }
}

function saveStored(value: StoredChat) {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify({ ...value, messages: value.messages.slice(-40) }));
  } catch {
    // Storage can be unavailable (private mode); the chat still works for this visit.
  }
}

export function useTutorChat(): TutorChatApi {
  const ctx = React.useContext(TutorChatContextObj);
  if (!ctx) throw new Error("useTutorChat must be used inside <TutorChatProvider>");
  return ctx;
}

/** Floating AI English/IELTS tutor available on every page (launcher hidden inside exam rooms). */
export function TutorChatProvider({ aiEnabled, children }: { aiEnabled: boolean; children: React.ReactNode }) {
  const pathname = usePathname() ?? "/";
  const inExam = isExamRoute(pathname);

  const [open, setOpen] = React.useState(false);
  const [messages, setMessages] = React.useState<ChatMessage[]>([]);
  const [context, setContext] = React.useState<TutorChatContext | null>(null);
  const [input, setInput] = React.useState("");
  const [streaming, setStreaming] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [loaded, setLoaded] = React.useState(false);

  const abortRef = React.useRef<AbortController | null>(null);
  const scrollRef = React.useRef<HTMLDivElement>(null);
  const inputRef = React.useRef<HTMLTextAreaElement>(null);

  React.useEffect(() => {
    const stored = loadStored();
    if (stored) {
      setMessages(stored.messages);
      setContext(stored.context);
    }
    setLoaded(true);
  }, []);

  React.useEffect(() => {
    if (loaded && !streaming) saveStored({ messages, context });
  }, [loaded, streaming, messages, context]);

  // Entering a test closes the chat so it can't be used mid-exam; results pages reopen it explicitly.
  React.useEffect(() => {
    if (inExam) setOpen(false);
  }, [inExam, pathname]);

  React.useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight });
  }, [messages, open]);

  React.useEffect(() => {
    if (open) inputRef.current?.focus();
  }, [open]);

  const stop = React.useCallback(() => {
    abortRef.current?.abort();
    abortRef.current = null;
  }, []);

  const reset = React.useCallback(() => {
    stop();
    setMessages([]);
    setContext(null);
    setError(null);
  }, [stop]);

  const openChat = React.useCallback<TutorChatApi["openChat"]>(
    (options) => {
      if (options?.context && options.context.evaluationId !== context?.evaluationId) {
        stop();
        setMessages([]);
        setError(null);
        setContext(options.context);
      }
      if (options?.prompt) setInput(options.prompt);
      setOpen(true);
    },
    [context, stop],
  );

  const send = async (raw: string) => {
    const text = raw.trim().slice(0, MAX_INPUT);
    if (!text || streaming) return;

    const history: ChatMessage[] = [...messages, { role: "user", content: text }];
    setMessages([...history, { role: "assistant", content: "" }]);
    setInput("");
    setError(null);
    setStreaming(true);

    const controller = new AbortController();
    abortRef.current = controller;
    const appendToReply = (chunk: string) =>
      setMessages((prev) => {
        const next = prev.slice();
        const last = next[next.length - 1];
        if (last?.role === "assistant") next[next.length - 1] = { ...last, content: last.content + chunk };
        return next;
      });

    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages: history.slice(-HISTORY_SENT), evaluationId: context?.evaluationId }),
        signal: controller.signal,
      });
      if (!res.ok || !res.body) {
        const body = (await res.json().catch(() => null)) as { error?: string } | null;
        throw new Error(body?.error ?? `Request failed (${res.status}).`);
      }
      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        appendToReply(decoder.decode(value, { stream: true }));
      }
    } catch (err) {
      if (!(err instanceof DOMException && err.name === "AbortError")) {
        setError(err instanceof Error ? err.message : "Could not reach the tutor.");
        setInput(text);
        // Drop the unanswered question and empty reply so the student can resend it.
        setMessages((prev) => (prev[prev.length - 1]?.content ? prev : prev.slice(0, -2)));
      }
    } finally {
      // A stopped reply keeps whatever text already arrived; an empty one is removed.
      setMessages((prev) => (prev[prev.length - 1]?.role === "assistant" && !prev[prev.length - 1].content ? prev.slice(0, -1) : prev));
      setStreaming(false);
      abortRef.current = null;
    }
  };

  const onKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
      e.preventDefault();
      void send(input);
    }
  };

  const api = React.useMemo<TutorChatApi>(() => ({ openChat }), [openChat]);
  const suggestions = context ? EVALUATION_SUGGESTIONS : GENERAL_SUGGESTIONS;

  return (
    <TutorChatContextObj.Provider value={api}>
      {children}

      {!open && !inExam && (
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="fixed bottom-20 right-4 z-50 flex h-12 items-center gap-2 rounded-full bg-brand px-4 text-sm font-semibold text-white shadow-lg transition-colors hover:bg-brand-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2 md:bottom-6 md:right-6"
          aria-label="Open AI tutor chat"
        >
          <MessageCircleQuestion className="h-5 w-5" />
          <span className="hidden sm:inline">Hỏi AI Tutor</span>
        </button>
      )}

      {open && (
        <div
          role="dialog"
          aria-label="AI English tutor"
          onKeyDown={(e) => e.key === "Escape" && setOpen(false)}
          className="fixed inset-0 z-50 flex animate-fade-in flex-col bg-white sm:inset-auto sm:bottom-6 sm:right-6 sm:h-[min(640px,calc(100vh-3rem))] sm:w-[400px] sm:rounded-lg sm:border sm:border-border sm:shadow-2xl"
        >
          <header className="flex items-center gap-2 border-b border-border px-4 py-3">
            <span className="flex h-8 w-8 items-center justify-center rounded-full bg-brand-50 text-brand">
              <Bot className="h-4 w-4" />
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold leading-tight">Pathway AI Tutor</p>
              <p className="truncate text-[11px] text-muted">
                {aiEnabled ? "Tư vấn tiếng Anh & IELTS" : "Demo Mode · câu trả lời có sẵn"}
              </p>
            </div>
            <button
              type="button"
              onClick={reset}
              disabled={messages.length === 0 && !context}
              className="rounded-md p-1.5 text-muted hover:bg-slate-100 hover:text-ink disabled:opacity-40"
              title="New conversation · Cuộc trò chuyện mới"
              aria-label="New conversation"
            >
              <RotateCcw className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="rounded-md p-1.5 text-muted hover:bg-slate-100 hover:text-ink"
              aria-label="Close chat"
            >
              <X className="h-4 w-4" />
            </button>
          </header>

          {context && (
            <div className="flex items-center gap-2 border-b border-border bg-brand-50 px-4 py-2 text-xs text-brand-700">
              <span className="min-w-0 flex-1 truncate">
                Đang thảo luận: <strong>{context.label}</strong>
              </span>
              <button
                type="button"
                onClick={() => setContext(null)}
                className="shrink-0 rounded p-0.5 hover:bg-brand-100"
                aria-label="Stop discussing this result"
                title="Bỏ ngữ cảnh bài làm"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          )}

          <div ref={scrollRef} className="scroll-pane flex-1 space-y-3 px-4 py-4" aria-live="polite">
            {messages.length === 0 && (
              <div className="space-y-3">
                <div className="rounded-lg bg-slate-50 p-3 text-sm leading-relaxed text-ink">
                  {context
                    ? "Chào bạn! Mình đã đọc kết quả chấm bài này. Hãy hỏi mình vì sao được điểm như vậy, lỗi nào nên sửa trước, hoặc cách đạt band mục tiêu."
                    : "Chào bạn! Mình là trợ lý AI của IELTS Pathway. Hỏi mình bất cứ điều gì về ngữ pháp, từ vựng, phát âm, các kỹ năng IELTS hoặc lộ trình ôn thi nhé."}
                </div>
                <div className="flex flex-wrap gap-2">
                  {suggestions.map((s) => (
                    <button
                      key={s}
                      type="button"
                      onClick={() => void send(s)}
                      className="rounded-full border border-border px-3 py-1.5 text-left text-xs text-ink hover:border-brand-200 hover:bg-brand-50"
                    >
                      {s}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {messages.map((m, i) =>
              m.role === "user" ? (
                <div key={i} className="ml-8 whitespace-pre-wrap rounded-lg rounded-br-sm bg-brand px-3 py-2 text-sm text-white">
                  {m.content}
                </div>
              ) : (
                <div key={i} className="mr-4 rounded-lg rounded-bl-sm bg-slate-50 px-3 py-2 text-sm leading-relaxed text-ink">
                  {m.content ? (
                    <ChatMarkdown text={m.content} />
                  ) : (
                    <span className="inline-flex items-center gap-1.5 text-muted">
                      <Loader2 className="h-3.5 w-3.5 animate-spin" /> Đang suy nghĩ…
                    </span>
                  )}
                </div>
              ),
            )}

            {error && <p className="rounded-md bg-danger-soft px-3 py-2 text-xs text-red-700">{error}</p>}
          </div>

          <form
            className="border-t border-border p-3"
            onSubmit={(e) => {
              e.preventDefault();
              void send(input);
            }}
          >
            <div className="flex items-end gap-2">
              <textarea
                ref={inputRef}
                value={input}
                onChange={(e) => setInput(e.target.value.slice(0, MAX_INPUT))}
                onKeyDown={onKeyDown}
                rows={1}
                placeholder="Nhập câu hỏi… (Enter để gửi)"
                aria-label="Your question"
                className="max-h-32 min-h-[40px] flex-1 resize-none rounded-md border border-border bg-white px-3 py-2 text-sm text-ink placeholder:text-slate-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
              />
              {streaming ? (
                <Button type="button" size="icon" variant="secondary" onClick={stop} aria-label="Stop answering">
                  <Square />
                </Button>
              ) : (
                <Button type="submit" size="icon" disabled={!input.trim()} aria-label="Send">
                  <Send />
                </Button>
              )}
            </div>
            <p className="mt-1.5 text-[10px] text-muted">AI có thể sai — hãy kiểm tra lại thông tin quan trọng.</p>
          </form>
        </div>
      )}
    </TutorChatContextObj.Provider>
  );
}

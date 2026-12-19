"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { CheckCircle2, ChevronRight, Circle } from "lucide-react";
import { Progress } from "@/components/ui/progress";
import { cn } from "@/lib/utils";

export interface PlanItem {
  id: string;
  label: string;
  hint: string;
  href: string;
  autoDone: boolean;
}

/**
 * "Today's Study Plan". Items tick themselves when the matching activity is recorded today
 * (autoDone); students can also tick items manually — manual ticks are saved per day locally.
 */
export function StudyPlan({ items, dayKey }: { items: PlanItem[]; dayKey: string }) {
  const storageKey = `ielts-pathway:plan:${dayKey}`;
  const [manual, setManual] = useState<string[]>([]);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(storageKey);
      if (raw) setManual(JSON.parse(raw) as string[]);
    } catch {
      setManual([]);
    }
  }, [storageKey]);

  const toggle = (id: string) => {
    setManual((prev) => {
      const next = prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id];
      try {
        window.localStorage.setItem(storageKey, JSON.stringify(next));
      } catch {
        // ignore storage errors
      }
      return next;
    });
  };

  const doneCount = items.filter((i) => i.autoDone || manual.includes(i.id)).length;

  return (
    <div className="space-y-3">
      <div className="flex items-center gap-3">
        <Progress value={(doneCount / Math.max(1, items.length)) * 100} indicatorClassName="bg-success" />
        <span className="shrink-0 text-xs font-medium text-muted">
          {doneCount}/{items.length}
        </span>
      </div>
      <ul className="divide-y divide-border rounded-md border border-border">
        {items.map((item) => {
          const done = item.autoDone || manual.includes(item.id);
          return (
            <li key={item.id} className="flex items-center gap-3 px-3 py-2.5">
              <button
                type="button"
                onClick={() => !item.autoDone && toggle(item.id)}
                className={cn("shrink-0", item.autoDone && "cursor-default")}
                aria-label={done ? `Mark "${item.label}" as not done` : `Mark "${item.label}" as done`}
                title={item.autoDone ? "Completed automatically from your activity today" : "Tick manually"}
              >
                {done ? <CheckCircle2 className="h-5 w-5 text-success" /> : <Circle className="h-5 w-5 text-slate-300 hover:text-brand" />}
              </button>
              <div className="min-w-0 flex-1">
                <p className={cn("text-sm font-medium", done && "text-muted line-through")}>{item.label}</p>
                <p className="truncate text-xs text-muted">{item.hint}</p>
              </div>
              {!done && (
                <Link
                  href={item.href}
                  className="inline-flex shrink-0 items-center gap-0.5 rounded-md px-2 py-1 text-xs font-semibold text-brand hover:bg-brand-50"
                >
                  Start <ChevronRight className="h-3.5 w-3.5" />
                </Link>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}

"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowRight, Cpu, GraduationCap, HeartPulse, Leaf, Library } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { cn } from "@/lib/utils";

export interface DeckSummary {
  slug: string;
  title: string;
  titleVi: string;
  description: string;
  category: string;
  color: string;
  total: number;
  due: number;
  mastered: number;
  learning: number;
  fresh: number;
}

const CATEGORIES = [
  { id: "ALL", label: "All decks", icon: Library },
  { id: "ACADEMIC", label: "Academic Word List", icon: GraduationCap },
  { id: "ENVIRONMENT", label: "Environment", icon: Leaf },
  { id: "TECHNOLOGY", label: "Technology", icon: Cpu },
  { id: "EDUCATION", label: "Education", icon: GraduationCap },
  { id: "HEALTH", label: "Health", icon: HeartPulse },
] as const;

export function DeckGrid({ decks }: { decks: DeckSummary[] }) {
  const [category, setCategory] = useState<string>("ALL");
  const visible = category === "ALL" ? decks : decks.filter((d) => d.category === category);

  return (
    <div className="space-y-4">
      <div className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1">
        {CATEGORIES.map((c) => {
          const count = c.id === "ALL" ? decks.length : decks.filter((d) => d.category === c.id).length;
          return (
            <button
              key={c.id}
              type="button"
              onClick={() => setCategory(c.id)}
              className={cn(
                "inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-1.5 text-sm font-medium transition-colors",
                category === c.id ? "border-brand bg-brand text-white" : "border-border bg-white text-ink hover:bg-slate-50",
              )}
            >
              <c.icon className="h-3.5 w-3.5" />
              {c.label}
              <span className={cn("text-xs", category === c.id ? "text-brand-100" : "text-muted")}>{count}</span>
            </button>
          );
        })}
      </div>

      {visible.length === 0 ? (
        <Card className="p-10 text-center text-sm text-muted">
          No decks in this category yet. Add one in <code className="rounded bg-slate-100 px-1">prisma/seed-data/vocabulary.ts</code> and
          run <code className="rounded bg-slate-100 px-1">npx prisma db seed</code>.
        </Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {visible.map((deck) => (
            <Link key={deck.slug} href={`/vocabulary/${deck.slug}`} className="group">
              <Card className="h-full p-5 transition-shadow group-hover:shadow-md">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="mb-2 h-1.5 w-10 rounded-full" style={{ backgroundColor: deck.color }} />
                    <h2 className="font-semibold">{deck.title}</h2>
                    <p className="text-sm text-muted">{deck.titleVi}</p>
                  </div>
                  {deck.due > 0 ? <Badge variant="warning">{deck.due} due</Badge> : <Badge variant="success">Up to date</Badge>}
                </div>
                <p className="mt-3 line-clamp-2 text-sm text-muted">{deck.description}</p>
                <div className="mt-4 space-y-2">
                  <Progress value={(deck.mastered / Math.max(1, deck.total)) * 100} indicatorClassName="bg-success" />
                  <div className="flex items-center justify-between text-xs text-muted">
                    <span>
                      <b className="text-emerald-600">{deck.mastered}</b> mastered · <b className="text-amber-600">{deck.learning}</b> learning ·{" "}
                      <b className="text-ink">{deck.fresh}</b> new
                    </span>
                    <span className="inline-flex items-center gap-1 font-semibold text-brand">
                      Study <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
                    </span>
                  </div>
                </div>
              </Card>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}

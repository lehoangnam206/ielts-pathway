"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Settings2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";

const BANDS = [5, 5.5, 6, 6.5, 7, 7.5, 8, 8.5, 9];

export function GoalSettings({ name, targetBand, dailyGoalMins }: { name: string; targetBand: number; dailyGoalMins: number }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ name, targetBand, dailyGoalMins });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const save = async () => {
    setSaving(true);
    setError(null);
    try {
      const res = await fetch("/api/user", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) throw new Error(data.error ?? "Could not save.");
      setOpen(false);
      router.refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not save.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(o) => {
        setOpen(o);
        if (o) setForm({ name, targetBand, dailyGoalMins });
      }}
    >
      <DialogTrigger asChild>
        <Button variant="outline" size="sm">
          <Settings2 /> Goals
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Study goals · Mục tiêu học tập</DialogTitle>
          <DialogDescription>Your target band drives the readiness chart; the daily goal drives the minutes tracker.</DialogDescription>
        </DialogHeader>
        <div className="grid gap-4">
          <label className="grid gap-1.5 text-sm font-medium">
            Display name
            <Input value={form.name} maxLength={60} onChange={(e) => setForm({ ...form, name: e.target.value })} />
          </label>
          <div className="grid gap-1.5 text-sm font-medium">
            Target band
            <div className="flex flex-wrap gap-1.5">
              {BANDS.map((b) => (
                <button
                  key={b}
                  type="button"
                  onClick={() => setForm({ ...form, targetBand: b })}
                  className={`h-9 w-12 rounded-md border text-sm font-semibold transition-colors ${
                    form.targetBand === b ? "border-brand bg-brand text-white" : "border-border bg-white hover:bg-slate-50"
                  }`}
                >
                  {b.toFixed(1)}
                </button>
              ))}
            </div>
          </div>
          <label className="grid gap-1.5 text-sm font-medium">
            Daily study goal (minutes)
            <Input
              type="number"
              min={5}
              max={480}
              step={5}
              value={form.dailyGoalMins}
              onChange={(e) => setForm({ ...form, dailyGoalMins: Number(e.target.value) || 0 })}
            />
          </label>
          {error && <p className="text-sm text-danger">{error}</p>}
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => setOpen(false)}>
            Cancel
          </Button>
          <Button onClick={save} disabled={saving || form.dailyGoalMins < 5 || !form.name.trim()}>
            {saving && <Loader2 className="animate-spin" />} Save
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

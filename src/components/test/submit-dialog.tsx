"use client";

import { Loader2, Send } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  unanswered: number;
  flagged: number;
  submitting: boolean;
  onConfirm: () => void;
}

export function SubmitDialog({ open, onOpenChange, unanswered, flagged, submitting, onConfirm }: Props) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Submit your answers?</DialogTitle>
          <DialogDescription>Nộp bài? Bạn sẽ không thể sửa đáp án sau khi nộp.</DialogDescription>
        </DialogHeader>
        <ul className="space-y-1 text-sm">
          <li className={unanswered > 0 ? "font-medium text-amber-700" : "text-muted"}>
            {unanswered > 0 ? `⚠ ${unanswered} question(s) unanswered — in IELTS there is no penalty for guessing.` : "✓ All questions answered."}
          </li>
          {flagged > 0 && <li className="text-muted">⚑ {flagged} question(s) flagged for review.</li>}
        </ul>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={submitting}>
            Keep working
          </Button>
          <Button onClick={onConfirm} disabled={submitting}>
            {submitting ? <Loader2 className="animate-spin" /> : <Send />} Submit
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

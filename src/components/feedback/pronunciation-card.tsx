"use client";

import { AudioLines, Volume2 } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { formatBand, formatDurationShort } from "@/lib/utils";
import type { PronunciationReport } from "@/lib/types";

const PART_LABEL = { PART1: "Part 1", PART2: "Part 2", PART3: "Part 3" } as const;

function speak(text: string) {
  if (typeof window === "undefined" || !window.speechSynthesis) return;
  window.speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text);
  u.lang = "en-GB";
  u.rate = 0.85;
  const voice = window.speechSynthesis.getVoices().find((v) => v.lang.startsWith("en-GB")) ?? window.speechSynthesis.getVoices().find((v) => v.lang.startsWith("en"));
  if (voice) u.voice = voice;
  window.speechSynthesis.speak(u);
}

export function PronunciationCard({ report, questions }: { report: PronunciationReport; questions: Record<string, string> }) {
  const issues = report.clips.flatMap((c) => c.issues.map((i) => ({ ...i, part: c.part })));
  // The same word may be flagged in several clips: show it once.
  const unique = issues.filter((x, i) => issues.findIndex((y) => y.word.toLowerCase() === x.word.toLowerCase()) === i);
  const strengths = report.clips.map((c) => c.strengthsEn).filter(Boolean);

  return (
    <Card>
      <CardHeader className="flex-row items-start justify-between gap-3 space-y-0">
        <div>
          <CardTitle className="flex items-center gap-1.5 text-sm">
            <AudioLines className="h-4 w-4 text-brand" /> Pronunciation · Phát âm
          </CardTitle>
          <p className="mt-1 text-xs text-muted">
            AI đã nghe trực tiếp {report.clips.length} bản ghi âm của bạn. Đây là ước lượng, nên tự đối chiếu bằng cách nghe lại bản ghi.
          </p>
        </div>
        <span className="rounded-lg bg-brand-50 px-3 py-1.5 text-xl font-bold text-brand-700">{formatBand(report.band)}</span>
      </CardHeader>
      <CardContent className="space-y-4">
        {strengths.length > 0 && (
          <p className="rounded-md bg-success-soft px-3 py-2 text-sm text-emerald-800">
            <b>Strength:</b> {strengths[0]}
          </p>
        )}

        {unique.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[560px] text-sm">
              <thead>
                <tr className="border-b border-border text-left text-xs uppercase tracking-wide text-muted">
                  <th className="py-2 pr-3 font-medium">Từ / cụm từ</th>
                  <th className="py-2 pr-3 font-medium">Bạn đọc thành</th>
                  <th className="py-2 pr-3 font-medium">Lỗi</th>
                  <th className="py-2 font-medium">Cách sửa</th>
                </tr>
              </thead>
              <tbody>
                {unique.map((x, i) => (
                  <tr key={i} className="border-b border-border/70 align-top last:border-0">
                    <td className="py-2.5 pr-3">
                      <button
                        type="button"
                        onClick={() => speak(x.word)}
                        className="inline-flex items-center gap-1.5 font-semibold text-brand-700 hover:underline"
                        title="Nghe phát âm chuẩn"
                      >
                        <Volume2 className="h-3.5 w-3.5" /> {x.word}
                      </button>
                    </td>
                    <td className="py-2.5 pr-3 font-mono text-xs text-red-600">{x.heardAs}</td>
                    <td className="py-2.5 pr-3">
                      <Badge variant="secondary" className="whitespace-nowrap">
                        {x.issueType}
                      </Badge>
                    </td>
                    <td className="py-2.5 leading-relaxed">{x.tipVi}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="text-sm text-muted">Không phát hiện lỗi phát âm đáng kể. Rất tốt! 👏</p>
        )}

        <details className="rounded-md border border-border p-3 text-sm">
          <summary className="cursor-pointer font-medium">Chi tiết từng bản ghi</summary>
          <div className="mt-3 space-y-3">
            {report.clips.map((c) => (
              <div key={c.questionId} className="space-y-1 border-l-2 border-brand-200 pl-3">
                <p className="text-xs font-semibold uppercase tracking-wide text-muted">
                  {PART_LABEL[c.part]} · {formatDurationShort(c.seconds)} · Band {formatBand(c.band)}
                </p>
                {questions[c.questionId] && <p className="font-medium">{questions[c.questionId]}</p>}
                <p className="text-muted">{c.summaryVi}</p>
                <p className="text-xs italic text-muted">AI nghe được: “{c.heardTranscript}”</p>
              </div>
            ))}
          </div>
        </details>
      </CardContent>
    </Card>
  );
}

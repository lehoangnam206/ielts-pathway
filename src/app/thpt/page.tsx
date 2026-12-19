import Link from "next/link";
import { Clock, FileText, Info, School } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/user";
import { formatScore10, reviewPath } from "@/lib/utils";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

export const dynamic = "force-dynamic";
export const metadata = { title: "Ôn thi THPT Quốc gia" };

const STRUCTURE = [
  ["1–6", "Đọc điền khuyết: thông báo / quảng cáo"],
  ["7–12", "Đọc điền khuyết: tờ rơi / thông tin"],
  ["13–17", "Sắp xếp câu thành hội thoại, thư, đoạn văn"],
  ["18–22", "Điền câu / mệnh đề vào đoạn văn"],
  ["23–30", "Đọc hiểu 1 (8 câu)"],
  ["31–40", "Đọc hiểu 2 (10 câu)"],
];

export default async function ThptPage() {
  const user = await getCurrentUser();
  const tests = await prisma.mockTest.findMany({
    where: { skill: "THPT" },
    orderBy: { createdAt: "asc" },
    include: {
      sections: { select: { _count: { select: { questions: true } } } },
      attempts: { where: { userId: user.id }, orderBy: { completedAt: "desc" }, select: { id: true, bandScore: true } },
    },
  });

  return (
    <div className="container space-y-6 py-6">
      <div className="flex items-start gap-3">
        <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-amber-50 text-amber-700">
          <School className="h-5 w-5" />
        </span>
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Ôn thi tốt nghiệp THPT · Tiếng Anh</h1>
          <p className="text-sm text-muted">Đề luyện theo cấu trúc đề thi từ năm 2025 (Chương trình GDPT 2018): 40 câu trắc nghiệm, 50 phút, thang điểm 10.</p>
        </div>
      </div>

      <Card className="p-5">
        <p className="mb-3 flex items-center gap-1.5 text-sm font-semibold">
          <Info className="h-4 w-4 text-brand" /> Cấu trúc đề
        </p>
        <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {STRUCTURE.map(([range, label]) => (
            <div key={range} className="flex items-center gap-3 rounded-md bg-slate-50 px-3 py-2 text-sm">
              <span className="w-14 shrink-0 font-semibold text-brand-700">Câu {range}</span>
              <span className="text-muted">{label}</span>
            </div>
          ))}
        </div>
        <p className="mt-3 text-xs text-muted">
          Đề do IELTS Pathway biên soạn theo đúng định dạng của Bộ GD&ĐT, không phải đề chính thức. Mỗi câu đều có giải thích tiếng Việt.
        </p>
      </Card>

      <div className="grid gap-3 md:grid-cols-2">
        {tests.map((t) => {
          const questions = t.sections.reduce((s, sec) => s + sec._count.questions, 0);
          const best = t.attempts.reduce((m, a) => Math.max(m, a.bandScore), 0);
          const last = t.attempts[0];
          return (
            <Card key={t.id} className="flex flex-col p-5">
              <div className="flex items-start justify-between gap-3">
                <h2 className="font-semibold leading-snug">{t.title}</h2>
                {best > 0 && <Badge variant={best >= 8 ? "success" : "secondary"}>Cao nhất {formatScore10(best)}</Badge>}
              </div>
              <p className="mt-1 text-sm text-muted">{t.description}</p>
              <div className="mt-3 flex flex-wrap items-center gap-3 text-xs text-muted">
                <span className="inline-flex items-center gap-1">
                  <Clock className="h-3.5 w-3.5" /> {Math.round(t.durationSeconds / 60)} phút
                </span>
                <span className="inline-flex items-center gap-1">
                  <FileText className="h-3.5 w-3.5" /> {questions} câu
                </span>
              </div>
              <div className="mt-4 flex gap-2">
                <Button asChild size="sm">
                  <Link href={`/thpt/${t.slug}`}>{t.attempts.length ? "Làm lại" : "Bắt đầu làm bài"}</Link>
                </Button>
                {last && (
                  <Button asChild size="sm" variant="outline">
                    <Link href={reviewPath("THPT", t.slug, last.id)}>Xem lại bài làm</Link>
                  </Button>
                )}
              </div>
            </Card>
          );
        })}
        {tests.length === 0 && <p className="rounded-md border border-dashed border-border p-6 text-sm text-muted">Chưa có đề. Chạy <code>npm run db:seed</code>.</p>}
      </div>
    </div>
  );
}

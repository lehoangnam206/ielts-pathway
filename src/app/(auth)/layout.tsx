import Link from "next/link";
import { BookOpenText, GraduationCap, Mic, PenLine, Sparkles } from "lucide-react";

const POINTS = [
  { icon: BookOpenText, text: "Đề Reading & Listening như thi trên máy tính" },
  { icon: PenLine, text: "AI chấm Writing theo 4 tiêu chí, sửa lỗi từng câu" },
  { icon: Mic, text: "Phòng thi Speaking: chấm cả phát âm từ giọng nói thật" },
  { icon: Sparkles, text: "Đề ôn THPT Quốc gia môn Tiếng Anh theo cấu trúc mới" },
];

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="grid min-h-screen lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]">
      <aside className="relative hidden overflow-hidden bg-gradient-to-br from-brand-700 via-brand to-violet-600 p-10 text-white lg:flex lg:flex-col">
        <div className="pointer-events-none absolute -right-24 -top-24 h-80 w-80 rounded-full bg-white/10" />
        <div className="pointer-events-none absolute -bottom-32 -left-20 h-96 w-96 rounded-full bg-white/5" />
        <Link href="/login" className="relative flex items-center gap-2 text-lg font-semibold">
          <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-white/15">
            <GraduationCap className="h-5 w-5" />
          </span>
          IELTS Pathway
        </Link>
        <div className="relative mt-auto max-w-md space-y-6">
          <h1 className="text-3xl font-bold leading-tight tracking-tight">
            Lộ trình từ Band 4.0 đến 8.0+, mỗi ngày một bước.
          </h1>
          <ul className="space-y-3">
            {POINTS.map(({ icon: Icon, text }) => (
              <li key={text} className="flex items-start gap-3 text-sm text-white/90">
                <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-white/15">
                  <Icon className="h-4 w-4" />
                </span>
                {text}
              </li>
            ))}
          </ul>
        </div>
        <p className="relative mt-10 text-xs text-white/60">© {new Date().getFullYear()} IELTS Pathway</p>
      </aside>

      <main className="flex items-center justify-center bg-background px-4 py-10 sm:px-8">
        <div className="w-full max-w-md">
          <Link href="/login" className="mb-8 flex items-center justify-center gap-2 text-lg font-semibold lg:hidden">
            <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-brand text-white">
              <GraduationCap className="h-5 w-5" />
            </span>
            IELTS Pathway
          </Link>
          {children}
        </div>
      </main>
    </div>
  );
}

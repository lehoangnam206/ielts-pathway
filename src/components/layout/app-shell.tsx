"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { School, BookOpenText, Flame, GraduationCap, LayoutDashboard, Library, Mic, Sparkles } from "lucide-react";
import { cn, formatBand } from "@/lib/utils";
import { UserMenu } from "./user-menu";

interface ShellUser {
  name: string;
  email: string;
  streak: number;
  currentBand: number;
  targetBand: number;
}

const NAV = [
  { href: "/", label: "Dashboard", labelVi: "Tổng quan", icon: LayoutDashboard },
  { href: "/vocabulary", label: "Vocabulary", labelVi: "Từ vựng", icon: BookOpenText },
  { href: "/practice", label: "Practice", labelVi: "Luyện đề", icon: Library },
  { href: "/practice/speaking", label: "Speaking", labelVi: "Nói", icon: Mic },
  { href: "/thpt", label: "THPT", labelVi: "THPT", icon: School },
];

/** Test rooms are full-screen "exam mode" with their own header, so the app chrome is hidden. */
export function isExamRoute(pathname: string): boolean {
  return /^\/practice\/(reading|listening|writing)\/[^/]+/.test(pathname) || /^\/thpt\/[^/]+/.test(pathname) || pathname.startsWith("/practice/speaking");
}

function isActive(pathname: string, href: string): boolean {
  if (href === "/") return pathname === "/";
  if (href === "/practice") return pathname === "/practice";
  return pathname.startsWith(href);
}

export function AppShell({ user, aiEnabled, children }: { user: ShellUser; aiEnabled: boolean; children: React.ReactNode }) {
  const pathname = usePathname() ?? "/";

  if (isExamRoute(pathname)) return <>{children}</>;

  return (
    <div className="flex min-h-screen flex-col">
      <header className="sticky top-0 z-40 border-b border-border bg-white/90 backdrop-blur">
        <div className="container flex h-14 items-center gap-4">
          <Link href="/" className="flex items-center gap-2 font-semibold tracking-tight">
            <span className="flex h-8 w-8 items-center justify-center rounded-md bg-brand text-white">
              <GraduationCap className="h-4 w-4" />
            </span>
            <span className="hidden sm:inline">IELTS Pathway</span>
          </Link>

          <nav className="ml-4 hidden items-center gap-1 md:flex" aria-label="Main">
            {NAV.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "flex items-center gap-2 rounded-md px-3 py-2 text-sm font-medium transition-colors",
                  isActive(pathname, item.href) ? "bg-brand-50 text-brand-700" : "text-muted hover:bg-slate-100 hover:text-ink",
                )}
              >
                <item.icon className="h-4 w-4" />
                {item.label}
              </Link>
            ))}
          </nav>

          <div className="ml-auto flex items-center gap-2">
            {!aiEnabled && (
              <span
                className="hidden items-center gap-1 rounded-full bg-warning-soft px-2.5 py-1 text-xs font-medium text-amber-700 lg:inline-flex"
                title="No API_KEY configured — Writing and Speaking are graded by the built-in demo grader."
              >
                <Sparkles className="h-3.5 w-3.5" /> AI Demo Mode
              </span>
            )}
            <span
              className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-1 text-xs font-semibold text-ink"
              title="Estimated band / target band"
            >
              Band {formatBand(user.currentBand)} <span className="text-muted">/ {formatBand(user.targetBand)}</span>
            </span>
            <span
              className={cn(
                "inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold",
                user.streak > 0 ? "bg-orange-50 text-orange-600" : "bg-slate-100 text-muted",
              )}
              title={`${user.streak}-day study streak`}
            >
              <Flame className="h-3.5 w-3.5" />
              {user.streak}
            </span>
<UserMenu name={user.name} email={user.email} />
          </div>
        </div>
      </header>

      <main className="flex-1 pb-20 md:pb-8">{children}</main>

      <nav
        className="pb-safe fixed inset-x-0 bottom-0 z-40 border-t border-border bg-white md:hidden"
        aria-label="Mobile navigation"
      >
        <div className="grid grid-cols-5">
          {NAV.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "flex flex-col items-center gap-0.5 py-2 text-[11px] font-medium",
                isActive(pathname, item.href) ? "text-brand" : "text-muted",
              )}
            >
              <item.icon className="h-5 w-5" />
              {item.labelVi}
            </Link>
          ))}
        </div>
      </nav>
    </div>
  );
}

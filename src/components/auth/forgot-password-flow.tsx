"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, CheckCircle2, Loader2, Mail, Smartphone } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Field, FormAlert, PasswordField, StrengthMeter, readError } from "./fields";

type Step = "identify" | "verify" | "done";
interface Sent {
  channel: "EMAIL" | "SMS";
  sentTo: string;
  devConsole: boolean;
}

const RESEND_SECONDS = 60;

export function ForgotPasswordFlow() {
  const router = useRouter();
  const [step, setStep] = useState<Step>("identify");
  const [identifier, setIdentifier] = useState("");
  const [sent, setSent] = useState<Sent | null>(null);
  const [digits, setDigits] = useState<string[]>(Array(6).fill(""));
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [cooldown, setCooldown] = useState(0);
  const boxes = useRef<(HTMLInputElement | null)[]>([]);

  useEffect(() => {
    if (cooldown <= 0) return;
    const t = setTimeout(() => setCooldown((c) => c - 1), 1000);
    return () => clearTimeout(t);
  }, [cooldown]);

  const requestCode = async () => {
    setError(null);
    if (!identifier.trim()) {
      setError("Hãy nhập email hoặc số điện thoại đã đăng ký.");
      return;
    }
    setBusy(true);
    try {
      const res = await fetch("/api/auth/forgot", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ identifier }),
      });
      if (!res.ok) {
        setError((await readError(res)).message);
        return;
      }
      setSent((await res.json()) as Sent);
      setDigits(Array(6).fill(""));
      setStep("verify");
      setCooldown(RESEND_SECONDS);
      setTimeout(() => boxes.current[0]?.focus(), 50);
    } catch {
      setError("Không kết nối được máy chủ. Kiểm tra mạng và thử lại.");
    } finally {
      setBusy(false);
    }
  };

  const setDigit = (i: number, raw: string) => {
    const value = raw.replace(/\D/g, "");
    if (value.length > 1) {
      // Pasted or auto-filled code.
      const next = value.slice(0, 6).split("");
      setDigits([...next, ...Array(6 - next.length).fill("")]);
      boxes.current[Math.min(5, next.length)]?.focus();
      return;
    }
    setDigits((d) => d.map((x, j) => (j === i ? value : x)));
    if (value && i < 5) boxes.current[i + 1]?.focus();
  };

  const onKeyDown = (i: number, e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Backspace" && !digits[i] && i > 0) boxes.current[i - 1]?.focus();
    if (e.key === "ArrowLeft" && i > 0) boxes.current[i - 1]?.focus();
    if (e.key === "ArrowRight" && i < 5) boxes.current[i + 1]?.focus();
  };

  const reset = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const code = digits.join("");
    if (code.length !== 6) return setError("Hãy nhập đủ 6 chữ số của mã.");
    if (password.length < 8 || !/[A-Za-z]/.test(password) || !/\d/.test(password)) {
      return setError("Mật khẩu mới cần ít nhất 8 ký tự, có cả chữ và số.");
    }
    if (password !== confirm) return setError("Mật khẩu nhập lại không khớp.");
    setBusy(true);
    try {
      const res = await fetch("/api/auth/reset", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ identifier, code, password }),
      });
      if (!res.ok) {
        setError((await readError(res)).message);
        return;
      }
      setStep("done");
      setTimeout(() => {
        router.replace("/");
        router.refresh();
      }, 1500);
    } catch {
      setError("Không kết nối được máy chủ. Kiểm tra mạng và thử lại.");
    } finally {
      setBusy(false);
    }
  };

  if (step === "done") {
    return (
      <div className="space-y-4 text-center">
        <CheckCircle2 className="mx-auto h-14 w-14 text-success" />
        <h1 className="text-2xl font-bold tracking-tight">Đã đặt lại mật khẩu</h1>
        <p className="text-sm text-muted">Các thiết bị khác đã được đăng xuất. Đang chuyển bạn vào trang học…</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <Link href="/login" className="inline-flex items-center gap-1 text-sm text-muted hover:text-ink">
        <ArrowLeft className="h-4 w-4" /> Quay lại đăng nhập
      </Link>

      {step === "identify" ? (
        <>
          <div className="space-y-1.5">
            <h1 className="text-2xl font-bold tracking-tight">Quên mật khẩu?</h1>
            <p className="text-sm text-muted">
              Nhập email hoặc số điện thoại bạn đã đăng ký. Chúng tôi sẽ gửi mã 6 số tới đó để bạn đặt mật khẩu mới.
            </p>
          </div>
          <form
            method="post"
            onSubmit={(e) => {
              e.preventDefault();
              void requestCode();
            }}
            className="space-y-4"
            noValidate
          >
            {error && <FormAlert>{error}</FormAlert>}
            <Field
              label="Email hoặc số điện thoại"
              autoComplete="username"
              placeholder="ban@email.com hoặc 0901234567"
              value={identifier}
              onChange={(e) => setIdentifier(e.target.value)}
              autoFocus
            />
            <Button type="submit" className="h-11 w-full" disabled={busy}>
              {busy && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Gửi mã khôi phục
            </Button>
          </form>
        </>
      ) : (
        <>
          <div className="space-y-1.5">
            <h1 className="text-2xl font-bold tracking-tight">Nhập mã xác nhận</h1>
            <p className="flex items-start gap-2 text-sm text-muted">
              {sent?.channel === "SMS" ? <Smartphone className="mt-0.5 h-4 w-4 shrink-0" /> : <Mail className="mt-0.5 h-4 w-4 shrink-0" />}
              <span>
                Nếu <b className="text-ink">{sent?.sentTo}</b> khớp với một tài khoản, mã 6 số đã được gửi {sent?.channel === "SMS" ? "qua SMS" : "tới hộp thư (kiểm tra cả mục Spam)"}. Mã có hiệu lực 10 phút.
              </span>
            </p>
          </div>
          {sent?.devConsole && (
            <FormAlert tone="info">Chế độ phát triển: chưa cấu hình {sent.channel === "SMS" ? "SMS" : "SMTP"}, mã được in ra log của server (terminal khi chạy máy cá nhân, hoặc Vercel → Logs).</FormAlert>
          )}
          <form method="post" onSubmit={reset} className="space-y-4" noValidate>
            {error && <FormAlert>{error}</FormAlert>}
            <div className="space-y-1.5">
              <span className="text-sm font-medium">Mã 6 số</span>
              <div className="flex justify-between gap-2">
                {digits.map((d, i) => (
                  <input
                    key={i}
                    ref={(el) => {
                      boxes.current[i] = el;
                    }}
                    value={d}
                    onChange={(e) => setDigit(i, e.target.value)}
                    onKeyDown={(e) => onKeyDown(i, e)}
                    onFocus={(e) => e.target.select()}
                    inputMode="numeric"
                    autoComplete={i === 0 ? "one-time-code" : "off"}
                    aria-label={`Chữ số ${i + 1}`}
                    className="h-12 w-full rounded-md border border-border bg-white text-center text-xl font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
                  />
                ))}
              </div>
              <div className="flex justify-end">
                <button
                  type="button"
                  disabled={cooldown > 0 || busy}
                  onClick={() => void requestCode()}
                  className="text-xs font-medium text-brand hover:underline disabled:cursor-not-allowed disabled:text-muted disabled:no-underline"
                >
                  {cooldown > 0 ? `Gửi lại mã sau ${cooldown}s` : "Gửi lại mã"}
                </button>
              </div>
            </div>
            <div className="space-y-2">
              <PasswordField label="Mật khẩu mới" autoComplete="new-password" placeholder="Ít nhất 8 ký tự, có chữ và số" value={password} onChange={(e) => setPassword(e.target.value)} />
              <StrengthMeter password={password} />
            </div>
            <PasswordField label="Nhập lại mật khẩu mới" autoComplete="new-password" value={confirm} onChange={(e) => setConfirm(e.target.value)} />
            <Button type="submit" className="h-11 w-full" disabled={busy}>
              {busy && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Đặt lại mật khẩu
            </Button>
            <button type="button" onClick={() => { setStep("identify"); setError(null); }} className="w-full text-center text-sm text-muted hover:text-ink">
              Dùng email / số điện thoại khác
            </button>
          </form>
        </>
      )}
    </div>
  );
}

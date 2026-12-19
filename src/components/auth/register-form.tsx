"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { Field, FormAlert, PasswordField, StrengthMeter, readError } from "./fields";

type Errors = Partial<Record<"name" | "email" | "phone" | "password" | "confirm" | "agree", string>>;

const TARGETS = [5.5, 6.0, 6.5, 7.0, 7.5, 8.0];
const PHONE_RE = /^(?:\+?84|0)[35789]\d{8}$/;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function validate(v: { name: string; email: string; phone: string; password: string; confirm: string; agree: boolean }): Errors {
  const e: Errors = {};
  if (v.name.trim().length < 2) e.name = "Hãy nhập họ tên.";
  if (!EMAIL_RE.test(v.email.trim())) e.email = "Email không hợp lệ.";
  if (!PHONE_RE.test(v.phone.replace(/[\s.\-()]/g, ""))) e.phone = "Số điện thoại không hợp lệ (VD: 0901234567).";
  if (v.password.length < 8) e.password = "Mật khẩu cần ít nhất 8 ký tự.";
  else if (!/[A-Za-z]/.test(v.password) || !/\d/.test(v.password)) e.password = "Mật khẩu cần có cả chữ và số.";
  if (v.confirm !== v.password) e.confirm = "Mật khẩu nhập lại không khớp.";
  if (!v.agree) e.agree = "Bạn cần đồng ý với điều khoản để tiếp tục.";
  return e;
}

export function RegisterForm({ next }: { next: string }) {
  const router = useRouter();
  const [form, setForm] = useState({ name: "", email: "", phone: "", password: "", confirm: "", agree: false });
  const [target, setTarget] = useState(6.5);
  const [errors, setErrors] = useState<Errors>({});
  const [touched, setTouched] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const set = <K extends keyof typeof form>(key: K, value: (typeof form)[K]) => {
    const updated = { ...form, [key]: value };
    setForm(updated);
    if (touched) setErrors(validate(updated));
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setTouched(true);
    setServerError(null);
    const found = validate(form);
    setErrors(found);
    if (Object.keys(found).length) return;

    setBusy(true);
    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: form.name, email: form.email, phone: form.phone, password: form.password, targetBand: target }),
      });
      if (!res.ok) {
        const { message, field } = await readError(res);
        if (field === "email" || field === "phone") setErrors({ [field]: message });
        else setServerError(message);
        setBusy(false);
        return;
      }
      router.replace(next);
      router.refresh();
    } catch {
      setServerError("Không kết nối được máy chủ. Kiểm tra mạng và thử lại.");
      setBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="space-y-1.5">
        <h1 className="text-2xl font-bold tracking-tight">Tạo tài khoản</h1>
        <p className="text-sm text-muted">Miễn phí. Email và số điện thoại giúp bạn lấy lại mật khẩu khi cần.</p>
      </div>

      <form method="post" onSubmit={submit} className="space-y-4" noValidate>
        {serverError && <FormAlert>{serverError}</FormAlert>}
        <Field label="Họ và tên" autoComplete="name" placeholder="Nguyễn Minh Anh" value={form.name} onChange={(e) => set("name", e.target.value)} error={errors.name} autoFocus />
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Email" type="email" autoComplete="email" placeholder="ban@email.com" value={form.email} onChange={(e) => set("email", e.target.value)} error={errors.email} />
          <Field label="Số điện thoại" type="tel" autoComplete="tel" inputMode="tel" placeholder="0901234567" value={form.phone} onChange={(e) => set("phone", e.target.value)} error={errors.phone} />
        </div>

        <div className="space-y-1.5">
          <span className="text-sm font-medium">Band mục tiêu</span>
          <div className="grid grid-cols-6 gap-1.5" role="radiogroup" aria-label="Band mục tiêu">
            {TARGETS.map((b) => (
              <button
                key={b}
                type="button"
                role="radio"
                aria-checked={target === b}
                onClick={() => setTarget(b)}
                className={cn(
                  "h-9 rounded-md border text-sm font-semibold transition-colors",
                  target === b ? "border-brand bg-brand text-white" : "border-border bg-white text-ink hover:border-brand-200 hover:bg-brand-50",
                )}
              >
                {b.toFixed(1)}
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-2">
          <PasswordField label="Mật khẩu" autoComplete="new-password" placeholder="Ít nhất 8 ký tự, có chữ và số" value={form.password} onChange={(e) => set("password", e.target.value)} error={errors.password} />
          <StrengthMeter password={form.password} />
        </div>
        <PasswordField label="Nhập lại mật khẩu" autoComplete="new-password" value={form.confirm} onChange={(e) => set("confirm", e.target.value)} error={errors.confirm} />

        <div className="space-y-1">
          <label className="flex items-start gap-2 text-sm text-muted">
            <input type="checkbox" checked={form.agree} onChange={(e) => set("agree", e.target.checked)} className="mt-0.5 h-4 w-4 rounded border-border accent-brand" />
            <span>Tôi đồng ý với điều khoản sử dụng và cho phép IELTS Pathway dùng email/số điện thoại để gửi mã khôi phục mật khẩu.</span>
          </label>
          {errors.agree && <p className="text-xs text-danger">{errors.agree}</p>}
        </div>

        <Button type="submit" className="h-11 w-full" disabled={busy}>
          {busy && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
          Tạo tài khoản
        </Button>
      </form>

      <p className="text-center text-sm text-muted">
        Đã có tài khoản?{" "}
        <Link href={next === "/" ? "/login" : `/login?next=${encodeURIComponent(next)}`} className="font-semibold text-brand hover:underline">
          Đăng nhập
        </Link>
      </p>
    </div>
  );
}

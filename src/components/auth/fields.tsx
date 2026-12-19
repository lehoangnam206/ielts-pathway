"use client";

import { forwardRef, useId, useState } from "react";
import { AlertCircle, Eye, EyeOff } from "lucide-react";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

interface FieldProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label: string;
  error?: string;
  hint?: React.ReactNode;
  trailing?: React.ReactNode;
}

export const Field = forwardRef<HTMLInputElement, FieldProps>(function Field({ label, error, hint, trailing, className, id, ...props }, ref) {
  const autoId = useId();
  const inputId = id ?? autoId;
  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between">
        <label htmlFor={inputId} className="text-sm font-medium text-ink">
          {label}
        </label>
        {trailing}
      </div>
      <Input
        ref={ref}
        id={inputId}
        aria-invalid={Boolean(error)}
        aria-describedby={error ? `${inputId}-err` : undefined}
        className={cn("h-11", error && "border-danger focus-visible:ring-danger", className)}
        {...props}
      />
      {error ? (
        <p id={`${inputId}-err`} className="flex items-center gap-1 text-xs text-danger">
          <AlertCircle className="h-3.5 w-3.5 shrink-0" /> {error}
        </p>
      ) : (
        hint && <p className="text-xs text-muted">{hint}</p>
      )}
    </div>
  );
});

export const PasswordField = forwardRef<HTMLInputElement, Omit<FieldProps, "type">>(function PasswordField(props, ref) {
  const [show, setShow] = useState(false);
  return (
    <div className="relative">
      <Field ref={ref} {...props} type={show ? "text" : "password"} className={cn("pr-11", props.className)} />
      <button
        type="button"
        onClick={() => setShow((v) => !v)}
        className="absolute right-1 top-[30px] flex h-9 w-9 items-center justify-center rounded-md text-muted hover:text-ink"
        aria-label={show ? "Ẩn mật khẩu" : "Hiện mật khẩu"}
        tabIndex={-1}
      >
        {show ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
      </button>
    </div>
  );
});

export function FormAlert({ tone = "error", children }: { tone?: "error" | "info" | "success"; children: React.ReactNode }) {
  return (
    <div
      role={tone === "error" ? "alert" : "status"}
      className={cn(
        "rounded-md border px-3 py-2.5 text-sm",
        tone === "error" && "border-red-200 bg-danger-soft text-red-700",
        tone === "info" && "border-brand-200 bg-brand-50 text-brand-700",
        tone === "success" && "border-emerald-200 bg-success-soft text-emerald-700",
      )}
    >
      {children}
    </div>
  );
}

/** Password strength 0–4 for the register / reset meter. */
export function passwordStrength(pw: string): number {
  let score = 0;
  if (pw.length >= 8) score++;
  if (pw.length >= 12) score++;
  if (/[a-z]/.test(pw) && /[A-Z]/.test(pw)) score++;
  if (/\d/.test(pw) && /[^A-Za-z0-9]/.test(pw)) score++;
  return Math.min(4, score);
}

export function StrengthMeter({ password }: { password: string }) {
  if (!password) return null;
  const s = passwordStrength(password);
  const labels = ["Rất yếu", "Yếu", "Trung bình", "Mạnh", "Rất mạnh"];
  const colors = ["bg-danger", "bg-danger", "bg-warning", "bg-success", "bg-success"];
  return (
    <div className="flex items-center gap-2" aria-live="polite">
      <div className="flex flex-1 gap-1">
        {[0, 1, 2, 3].map((i) => (
          <span key={i} className={cn("h-1 flex-1 rounded-full", i < Math.max(1, s) ? colors[s] : "bg-slate-200")} />
        ))}
      </div>
      <span className="w-20 text-right text-xs text-muted">{labels[s]}</span>
    </div>
  );
}

/** Reads the API's `{ error, details: { field } }` shape. */
export async function readError(res: Response): Promise<{ message: string; field?: string }> {
  const data = (await res.json().catch(() => ({}))) as { error?: string; details?: { field?: string } };
  return { message: data.error ?? "Đã có lỗi xảy ra. Hãy thử lại.", field: data.details?.field };
}

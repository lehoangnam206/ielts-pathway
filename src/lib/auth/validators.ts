import { z } from "zod";

/**
 * Vietnamese mobile numbers: 0xxxxxxxxx, 84xxxxxxxxx or +84xxxxxxxxx (10 digits locally,
 * prefixes 3, 5, 7, 8, 9). Returns E.164 (+84…) or null.
 */
export function normalizePhone(input: string): string | null {
  const digits = input.replace(/[\s.\-()]/g, "");
  const m = digits.match(/^(?:\+?84|0)([35789]\d{8})$/);
  return m ? `+84${m[1]}` : null;
}

/** +84901234567 → 0901 234 567 */
export function displayPhone(e164: string | null | undefined): string {
  if (!e164) return "";
  const local = e164.replace(/^\+84/, "0");
  return `${local.slice(0, 4)} ${local.slice(4, 7)} ${local.slice(7)}`;
}

/** Hides most of an email/phone so a reset screen can say where the code was sent. */
export function maskEmail(email: string): string {
  const [name, domain] = email.split("@");
  if (!domain) return email;
  const shown = name.length <= 2 ? name[0] : name.slice(0, 2);
  return `${shown}${"•".repeat(Math.max(2, name.length - shown.length))}@${domain}`;
}

export function maskPhone(e164: string): string {
  const local = e164.replace(/^\+84/, "0");
  return `${local.slice(0, 3)}•••••${local.slice(-2)}`;
}

export const emailZ = z
  .string()
  .trim()
  .toLowerCase()
  .max(120)
  .email("Email không hợp lệ.");

export const phoneZ = z
  .string()
  .trim()
  .transform((v, ctx) => {
    const p = normalizePhone(v);
    if (!p) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, message: "Số điện thoại không hợp lệ (VD: 0901234567)." });
      return z.NEVER;
    }
    return p;
  });

export const passwordZ = z
  .string()
  .min(8, "Mật khẩu cần ít nhất 8 ký tự.")
  .max(100, "Mật khẩu quá dài.")
  .refine((v) => /[A-Za-z]/.test(v) && /\d/.test(v), "Mật khẩu cần có cả chữ và số.");

/** Email or phone typed into the login / forgot-password form. */
export function parseIdentifier(input: string): { email: string } | { phone: string } | null {
  const value = input.trim();
  if (value.includes("@")) {
    const parsed = emailZ.safeParse(value);
    return parsed.success ? { email: parsed.data } : null;
  }
  const phone = normalizePhone(value);
  return phone ? { phone } : null;
}

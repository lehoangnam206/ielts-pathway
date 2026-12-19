import nodemailer from "nodemailer";

/**
 * Delivery of one-time codes. Email uses any SMTP server (Gmail app password, Resend, Brevo…);
 * SMS uses eSMS.vn or Twilio. When a channel is not configured and the app is not running in
 * production, the code is printed to the server console so the flow can be tested locally.
 */

export type Channel = "EMAIL" | "SMS";

export function emailConfigured(): boolean {
  return Boolean(process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS);
}

export function smsProvider(): "esms" | "twilio" | null {
  const p = (process.env.SMS_PROVIDER ?? "").trim().toLowerCase();
  if (p === "esms" && process.env.ESMS_API_KEY && process.env.ESMS_SECRET_KEY) return "esms";
  if (p === "twilio" && process.env.TWILIO_ACCOUNT_SID && process.env.TWILIO_AUTH_TOKEN && process.env.TWILIO_FROM) return "twilio";
  return null;
}

/**
 * Codes may be printed to the server log instead of being delivered: always in development,
 * and in production only while testing with AUTH_DEV_CODES="true" (read them in Vercel → Logs).
 * Turn it off before real students use the site.
 */
export function devFallbackAllowed(): boolean {
  return process.env.NODE_ENV !== "production" || process.env.AUTH_DEV_CODES === "true";
}

export function channelAvailable(channel: Channel): boolean {
  if (devFallbackAllowed()) return true;
  return channel === "EMAIL" ? emailConfigured() : smsProvider() !== null;
}

function devLog(channel: Channel, to: string, code: string) {
  console.info(`\n[auth] ${channel} not configured — password reset code for ${to}: ${code}\n`);
}

export async function sendResetEmail(to: string, name: string, code: string): Promise<void> {
  if (!emailConfigured()) {
    if (devFallbackAllowed()) return devLog("EMAIL", to, code);
    throw new Error("Email delivery is not configured.");
  }
  const port = Number(process.env.SMTP_PORT ?? 587);
  const transport = nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port,
    secure: port === 465,
    auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
  });
  const from = process.env.SMTP_FROM || `IELTS Pathway <${process.env.SMTP_USER}>`;
  await transport.sendMail({
    from,
    to,
    subject: `${code} là mã khôi phục mật khẩu IELTS Pathway`,
    text: `Chào ${name},\n\nMã khôi phục mật khẩu của bạn là: ${code}\nMã có hiệu lực trong 10 phút. Nếu bạn không yêu cầu, hãy bỏ qua email này.\n\nIELTS Pathway`,
    html: `<div style="font-family:system-ui,sans-serif;max-width:480px;margin:auto;color:#0F172A">
  <h2 style="color:#4F46E5;margin-bottom:4px">IELTS Pathway</h2>
  <p>Chào ${escapeHtml(name)},</p>
  <p>Mã khôi phục mật khẩu của bạn là:</p>
  <p style="font-size:32px;font-weight:700;letter-spacing:8px;margin:16px 0">${code}</p>
  <p style="color:#64748B;font-size:14px">Mã có hiệu lực trong 10 phút. Nếu bạn không yêu cầu đặt lại mật khẩu, hãy bỏ qua email này.</p>
</div>`,
  });
}

export async function sendResetSms(toE164: string, code: string): Promise<void> {
  const text = `IELTS Pathway: ma khoi phuc mat khau cua ban la ${code}. Hieu luc 10 phut. Khong chia se ma nay.`;
  const provider = smsProvider();
  if (!provider) {
    if (devFallbackAllowed()) return devLog("SMS", toE164, code);
    throw new Error("SMS delivery is not configured.");
  }

  if (provider === "esms") {
    const res = await fetch("https://rest.esms.vn/MainService.svc/json/SendMultipleMessage_V4_post_json/", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ApiKey: process.env.ESMS_API_KEY,
        SecretKey: process.env.ESMS_SECRET_KEY,
        Phone: toE164.replace(/^\+84/, "0"),
        Content: text,
        Brandname: process.env.ESMS_BRANDNAME || undefined,
        SmsType: process.env.ESMS_BRANDNAME ? "2" : "8",
        IsUnicode: "0",
      }),
    });
    const data = (await res.json().catch(() => ({}))) as { CodeResult?: string; ErrorMessage?: string };
    if (data.CodeResult !== "100") throw new Error(`eSMS error: ${data.ErrorMessage ?? res.status}`);
    return;
  }

  const sid = process.env.TWILIO_ACCOUNT_SID!;
  const res = await fetch(`https://api.twilio.com/2010-04-01/Accounts/${sid}/Messages.json`, {
    method: "POST",
    headers: {
      Authorization: `Basic ${Buffer.from(`${sid}:${process.env.TWILIO_AUTH_TOKEN}`).toString("base64")}`,
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body: new URLSearchParams({ To: toE164, From: process.env.TWILIO_FROM!, Body: text }),
  });
  if (!res.ok) throw new Error(`Twilio error ${res.status}: ${await res.text()}`);
}

function escapeHtml(s: string): string {
  return s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
}

import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { jsonError, readJson } from "@/lib/api";
import { randomCode, sha256 } from "@/lib/auth/password";
import { maskEmail, maskPhone, parseIdentifier } from "@/lib/auth/validators";
import { channelAvailable, devFallbackAllowed, emailConfigured, sendResetEmail, sendResetSms, smsProvider, type Channel } from "@/lib/auth/notify";
import { clientIp, rateLimit } from "@/lib/auth/rate-limit";

export const dynamic = "force-dynamic";

const bodySchema = z.object({ identifier: z.string().trim().min(1).max(120) });

const CODE_TTL_MS = 10 * 60 * 1000;
const RESEND_AFTER_MS = 60 * 1000;
const MAX_PER_HOUR = 5;

/**
 * Sends a 6-digit reset code to the email or phone number the student typed. The response is
 * the same whether or not an account exists, so the form cannot be used to discover accounts.
 */
export async function POST(request: Request) {
  const { data, error } = await readJson(request, bodySchema);
  if (error) return error;

  const id = parseIdentifier(data.identifier);
  if (!id) return jsonError("Hãy nhập email hoặc số điện thoại hợp lệ.", 422);
  if (!rateLimit(`forgot:${clientIp()}`, 10, 60 * 60 * 1000)) {
    return jsonError("Bạn đã yêu cầu quá nhiều mã. Hãy thử lại sau ít phút.", 429);
  }

  const channel: Channel = "email" in id ? "EMAIL" : "SMS";
  if (!channelAvailable(channel)) {
    return jsonError(
      channel === "SMS"
        ? "Hiện chưa hỗ trợ gửi mã qua SMS. Hãy nhập email đã đăng ký."
        : "Hiện chưa hỗ trợ gửi mã qua email. Hãy nhập số điện thoại đã đăng ký.",
      503,
    );
  }
  const sentTo = "email" in id ? maskEmail(id.email) : maskPhone(id.phone);
  const devConsole = devFallbackAllowed() && (channel === "EMAIL" ? !emailConfigured() : !smsProvider());
  const reply = NextResponse.json({ ok: true, channel, sentTo, devConsole });

  const user = await prisma.user.findUnique({ where: "email" in id ? { email: id.email } : { phone: id.phone } });
  if (!user) return reply;

  const recent = await prisma.passwordResetCode.findMany({
    where: { userId: user.id, createdAt: { gte: new Date(Date.now() - 60 * 60 * 1000) } },
    orderBy: { createdAt: "desc" },
    select: { createdAt: true },
  });
  if (recent[0] && Date.now() - recent[0].createdAt.getTime() < RESEND_AFTER_MS) {
    return jsonError("Vui lòng đợi 60 giây trước khi yêu cầu mã mới.", 429);
  }
  if (recent.length >= MAX_PER_HOUR) return jsonError("Bạn đã yêu cầu quá nhiều mã. Hãy thử lại sau 1 giờ.", 429);

  const code = randomCode();
  try {
    // Older codes stop working as soon as a new one is issued.
    await prisma.passwordResetCode.updateMany({ where: { userId: user.id, usedAt: null }, data: { usedAt: new Date() } });
    await prisma.passwordResetCode.create({
      data: { userId: user.id, channel, codeHash: sha256(`${user.id}:${code}`), expiresAt: new Date(Date.now() + CODE_TTL_MS) },
    });
    if (channel === "EMAIL") await sendResetEmail(user.email, user.name, code);
    else await sendResetSms(user.phone!, code);
  } catch (err) {
    console.error("[auth/forgot]", err);
    return jsonError("Không gửi được mã. Hãy thử lại sau hoặc dùng cách khác.", 502);
  }
  return reply;
}

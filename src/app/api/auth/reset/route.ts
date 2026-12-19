import { NextResponse } from "next/server";
import { timingSafeEqual } from "node:crypto";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { jsonError, readJson } from "@/lib/api";
import { hashPassword, sha256 } from "@/lib/auth/password";
import { createSession, destroyAllSessions } from "@/lib/auth/session";
import { parseIdentifier, passwordZ } from "@/lib/auth/validators";
import { clientIp, rateLimit } from "@/lib/auth/rate-limit";

export const dynamic = "force-dynamic";

const bodySchema = z.object({
  identifier: z.string().trim().min(1).max(120),
  code: z.string().trim().regex(/^\d{6}$/, "Mã gồm 6 chữ số."),
  password: passwordZ,
});

const MAX_ATTEMPTS = 5;
const INVALID = "Mã không đúng hoặc đã hết hạn.";

/** Checks the 6-digit code, sets the new password, signs out every device and signs this one in. */
export async function POST(request: Request) {
  const { data, error } = await readJson(request, bodySchema);
  if (error) return error;
  if (!rateLimit(`reset:${clientIp()}`, 20, 15 * 60 * 1000)) return jsonError("Bạn đã thử quá nhiều lần. Hãy đợi ít phút.", 429);

  const id = parseIdentifier(data.identifier);
  const user = id ? await prisma.user.findUnique({ where: "email" in id ? { email: id.email } : { phone: id.phone } }) : null;
  if (!user) return jsonError(INVALID, 400);

  const record = await prisma.passwordResetCode.findFirst({
    where: { userId: user.id, usedAt: null, expiresAt: { gt: new Date() } },
    orderBy: { createdAt: "desc" },
  });
  if (!record || record.attempts >= MAX_ATTEMPTS) {
    return jsonError(record ? "Bạn đã nhập sai quá nhiều lần. Hãy yêu cầu mã mới." : INVALID, 400);
  }

  const expected = Buffer.from(record.codeHash);
  const actual = Buffer.from(sha256(`${user.id}:${data.code}`));
  if (expected.length !== actual.length || !timingSafeEqual(expected, actual)) {
    await prisma.passwordResetCode.update({ where: { id: record.id }, data: { attempts: { increment: 1 } } });
    const left = MAX_ATTEMPTS - record.attempts - 1;
    return jsonError(left > 0 ? `Mã không đúng. Bạn còn ${left} lần thử.` : "Bạn đã nhập sai quá nhiều lần. Hãy yêu cầu mã mới.", 400);
  }

  await prisma.$transaction([
    prisma.passwordResetCode.update({ where: { id: record.id }, data: { usedAt: new Date() } }),
    prisma.user.update({ where: { id: user.id }, data: { passwordHash: await hashPassword(data.password) } }),
  ]);
  await destroyAllSessions(user.id);
  await createSession(user.id);
  return NextResponse.json({ ok: true });
}

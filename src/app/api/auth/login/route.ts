import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { jsonError, readJson } from "@/lib/api";
import { DUMMY_HASH, verifyPassword } from "@/lib/auth/password";
import { createSession } from "@/lib/auth/session";
import { parseIdentifier } from "@/lib/auth/validators";
import { clientIp, rateLimit } from "@/lib/auth/rate-limit";

export const dynamic = "force-dynamic";

const bodySchema = z.object({
  identifier: z.string().trim().min(1, "Hãy nhập email hoặc số điện thoại.").max(120),
  password: z.string().min(1, "Hãy nhập mật khẩu.").max(100),
});

const INVALID = "Email/số điện thoại hoặc mật khẩu không đúng.";

export async function POST(request: Request) {
  const { data, error } = await readJson(request, bodySchema);
  if (error) return error;

  const id = parseIdentifier(data.identifier);
  const key = id ? ("email" in id ? id.email : id.phone) : data.identifier.toLowerCase();
  if (!rateLimit(`login:ip:${clientIp()}`, 30, 15 * 60 * 1000) || !rateLimit(`login:acct:${key}`, 8, 15 * 60 * 1000)) {
    return jsonError("Bạn đã thử đăng nhập quá nhiều lần. Hãy đợi 15 phút hoặc dùng “Quên mật khẩu”.", 429);
  }

  const user = id ? await prisma.user.findUnique({ where: "email" in id ? { email: id.email } : { phone: id.phone } }) : null;
  // Always run one scrypt so timing does not reveal whether the account exists.
  const ok = await verifyPassword(data.password, user?.passwordHash || DUMMY_HASH);
  if (!user || !ok) return jsonError(INVALID, 401);

  await createSession(user.id);
  return NextResponse.json({ ok: true });
}

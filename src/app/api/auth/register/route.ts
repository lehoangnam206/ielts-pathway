import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { jsonError, readJson } from "@/lib/api";
import { hashPassword } from "@/lib/auth/password";
import { createSession } from "@/lib/auth/session";
import { emailZ, passwordZ, phoneZ } from "@/lib/auth/validators";
import { clientIp, rateLimit } from "@/lib/auth/rate-limit";

export const dynamic = "force-dynamic";

const bodySchema = z.object({
  name: z.string().trim().min(2, "Hãy nhập họ tên.").max(60),
  email: emailZ,
  phone: phoneZ,
  password: passwordZ,
  targetBand: z.number().min(4).max(9).refine((v) => Number.isInteger(v * 2)).optional(),
});

export async function POST(request: Request) {
  if (!rateLimit(`register:${clientIp()}`, 10, 60 * 60 * 1000)) {
    return jsonError("Bạn đã tạo quá nhiều tài khoản. Hãy thử lại sau.", 429);
  }
  const { data, error } = await readJson(request, bodySchema);
  if (error) return error;

  const taken = await prisma.user.findFirst({
    where: { OR: [{ email: data.email }, { phone: data.phone }] },
    select: { email: true, phone: true },
  });
  if (taken) {
    const field = taken.email === data.email ? "email" : "phone";
    return jsonError(
      field === "email" ? "Email này đã được đăng ký. Hãy đăng nhập hoặc dùng “Quên mật khẩu”." : "Số điện thoại này đã được đăng ký.",
      409,
      { field },
    );
  }

  try {
    const user = await prisma.user.create({
      data: {
        name: data.name,
        email: data.email,
        phone: data.phone,
        passwordHash: await hashPassword(data.password),
        targetBand: data.targetBand ?? 6.5,
      },
    });
    await createSession(user.id);
    return NextResponse.json({ ok: true }, { status: 201 });
  } catch (err) {
    console.error("[auth/register]", err);
    return jsonError("Không tạo được tài khoản. Hãy thử lại.", 500);
  }
}

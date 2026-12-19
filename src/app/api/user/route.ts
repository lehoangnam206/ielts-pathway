import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getApiUser, unauthorized } from "@/lib/user";
import { jsonError, readJson } from "@/lib/api";

export const dynamic = "force-dynamic";

const bodySchema = z
  .object({
    name: z.string().trim().min(1).max(60).optional(),
    targetBand: z
      .number()
      .min(4)
      .max(9)
      .refine((v) => Number.isInteger(v * 2), "Target band must be a multiple of 0.5")
      .optional(),
    dailyGoalMins: z.number().int().min(5).max(480).optional(),
  })
  .refine((v) => Object.keys(v).length > 0, "Nothing to update.");

export async function GET() {
  const user = await getApiUser();
  if (!user) return unauthorized();
  return NextResponse.json({
    id: user.id,
    name: user.name,
    targetBand: user.targetBand,
    currentBand: user.currentBand,
    dailyGoalMins: user.dailyGoalMins,
    streakCount: user.streakCount,
  });
}

/** Updates the student's goals (target band, daily study minutes, display name). */
export async function PATCH(request: Request) {
  const { data, error } = await readJson(request, bodySchema);
  if (error) return error;
  try {
    const user = await getApiUser();
    if (!user) return unauthorized();
    const updated = await prisma.user.update({ where: { id: user.id }, data });
    return NextResponse.json({
      name: updated.name,
      targetBand: updated.targetBand,
      dailyGoalMins: updated.dailyGoalMins,
    });
  } catch (err) {
    console.error("[user PATCH]", err);
    return jsonError("Could not save your settings.", 500);
  }
}

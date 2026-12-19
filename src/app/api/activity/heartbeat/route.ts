import { NextResponse } from "next/server";
import { z } from "zod";
import { getApiUser, unauthorized } from "@/lib/user";
import { recordActivity } from "@/lib/activity";
import { jsonError, readJson } from "@/lib/api";

export const dynamic = "force-dynamic";

const bodySchema = z.object({
  minutes: z.number().int().min(1).max(5),
});

/** Called once per minute of visible, active study time from practice pages. */
export async function POST(request: Request) {
  const { data, error } = await readJson(request, bodySchema);
  if (error) return error;
  try {
    const user = await getApiUser();
    if (!user) return unauthorized();
    const result = await recordActivity(user.id, { minutes: data.minutes });
    return NextResponse.json(result ?? { streak: 0, minutesToday: 0, cardsToday: 0 });
  } catch (err) {
    console.error("[activity/heartbeat]", err);
    return jsonError("Could not record study time.", 500);
  }
}

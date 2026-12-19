import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getApiUser, unauthorized } from "@/lib/user";
import { toEvaluationView } from "@/lib/json";
import { streamTutorReply } from "@/lib/ai/tutor";
import { jsonError, readJson } from "@/lib/api";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

/** Only the most recent turns are sent to the model to bound cost and latency. */
const HISTORY_LIMIT = 12;

/** Earlier tutor replies are only context: long ones are shortened rather than rejected. */
const ASSISTANT_CONTEXT_CHARS = 6000;

const messageSchema = z.discriminatedUnion("role", [
  z.object({ role: z.literal("user"), content: z.string().trim().min(1).max(4000) }),
  z.object({
    role: z.literal("assistant"),
    content: z
      .string()
      .trim()
      .min(1)
      .max(50_000)
      .transform((text) => (text.length > ASSISTANT_CONTEXT_CHARS ? `${text.slice(0, ASSISTANT_CONTEXT_CHARS)}…` : text)),
  }),
]);

const bodySchema = z.object({
  // Older turns are dropped before validation, so a long conversation can never be rejected for its length.
  messages: z.preprocess(
    (value) => (Array.isArray(value) ? value.slice(-HISTORY_LIMIT) : value),
    z.array(messageSchema).min(1),
  ),
  /** Optional AiEvaluation id: the tutor then answers questions about that graded attempt. */
  evaluationId: z.string().min(1).max(64).optional(),
});

/** AI English/IELTS tutor chat. Streams the reply as plain text. */
export async function POST(request: Request) {
  const { data, error } = await readJson(request, bodySchema);
  if (error) return error;

  const { messages } = data;
  if (messages[messages.length - 1].role !== "user") return jsonError("The last message must be from the student.", 422);

  try {
    const user = await getApiUser();
    if (!user) return unauthorized();
    let evaluation = null;
    if (data.evaluationId) {
      const row = await prisma.aiEvaluation.findFirst({
        where: { id: data.evaluationId, attempt: { userId: user.id } },
      });
      if (row) evaluation = toEvaluationView(row);
    }

    const reply = await streamTutorReply({
      messages,
      student: { name: user.name, targetBand: user.targetBand, currentBand: user.currentBand },
      evaluation,
    });

    return new Response(reply.stream, {
      headers: {
        "Content-Type": "text/plain; charset=utf-8",
        "Cache-Control": "no-store",
        "X-Tutor-Mode": reply.mode,
      },
    });
  } catch (err) {
    console.error("[chat]", err);
    return jsonError("The tutor could not answer right now. Please try again.", 500);
  }
}

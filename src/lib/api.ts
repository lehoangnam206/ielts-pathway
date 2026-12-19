import { NextResponse } from "next/server";
import type { ZodError, ZodType, ZodTypeDef } from "zod";

export function jsonError(message: string, status = 400, details?: unknown) {
  return NextResponse.json({ error: message, details }, { status });
}

function describeZodError(error: ZodError): string {
  const issue = error.issues[0];
  if (!issue) return "Invalid request body.";
  const path = issue.path.join(".");
  return path ? `${path}: ${issue.message}` : issue.message;
}

/** Parses and validates a JSON request body. Returns either data or a ready-made error response. */
export async function readJson<T>(
  request: Request,
  // Input type is left open so schemas with preprocess/transform steps are accepted.
  schema: ZodType<T, ZodTypeDef, unknown>,
): Promise<{ data: T; error?: undefined } | { data?: undefined; error: NextResponse }> {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return { error: jsonError("Request body must be valid JSON.") };
  }
  const parsed = schema.safeParse(body);
  if (!parsed.success) return { error: jsonError(describeZodError(parsed.error), 422) };
  return { data: parsed.data };
}

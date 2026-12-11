import "server-only";
import Anthropic from "@anthropic-ai/sdk";
import type { BetaMessageParam, BetaTextBlockParam } from "@anthropic-ai/sdk/resources/beta/messages/messages";
import { betaZodOutputFormat } from "@anthropic-ai/sdk/helpers/beta/zod";
import type { z } from "zod";
import { createAdminClient } from "@/lib/supabase/admin";

/** Sonnet 5.5 for panel turns and coaching (fast, cheap); Opus 5.5 for analysis, verdicts and live grading. */
export const MODELS = { fast: "claude-sonnet-5-5", deep: "claude-opus-5-5" } as const;
export type ModelId = (typeof MODELS)[keyof typeof MODELS];

export type AiKind =
  | "analysis"
  | "coach"
  | "panel"
  | "verdict"
  | "live_grading"
  | "live_questions"
  | "slide_review"
  | "pitch_feedback"
  | "project_details";

type Effort = "low" | "medium" | "high";

/** Admin kill switch (/admin/settings): stops every AI call platform-wide without a deploy. */
async function assertAiEnabled() {
  const { getSettings } = await import("@/lib/settings");
  if (!(await getSettings()).ai_enabled) throw new AiError("The AI panel is paused by the admins for a moment. Please try again later.", "paused");
}

export class AiError extends Error {
  constructor(
    message: string,
    public readonly code: "refusal" | "invalid_output" | "unavailable" | "not_configured" | "paused",
  ) {
    super(message);
  }
}

let client: Anthropic | null = null;
function anthropic() {
  if (!process.env.ANTHROPIC_API_KEY) throw new AiError("ANTHROPIC_API_KEY is not configured", "not_configured");
  client ??= new Anthropic({ maxRetries: 2, timeout: 5 * 60 * 1000 });
  return client;
}

/** Tests and the Playwright E2E run with AI_MOCK=1 so no paid calls are made. */
export const aiMocked = () => process.env.AI_MOCK === "1";

export interface StructuredCall<T> {
  kind: AiKind;
  model: ModelId;
  /** System blocks. Put the large, stable project context LAST and mark it cacheable (see contextBlock). */
  system: BetaTextBlockParam[];
  messages: BetaMessageParam[];
  schema: z.ZodType<T>;
  maxTokens: number;
  effort?: Effort;
  userId: string | null;
  sessionId?: string | null;
  /** Deterministic stand-in used when AI_MOCK=1. */
  mock: () => T;
}

interface UsageLike {
  input_tokens: number;
  output_tokens: number;
  cache_read_input_tokens?: number | null;
  cache_creation_input_tokens?: number | null;
}

export interface CallResult<T> {
  data: T;
  usage: { input: number; output: number; cacheRead: number; cacheWrite: number; model: string };
}

/** House style for every engine's student-facing text. First, so it is part of each engine's cached prefix. */
const STYLE_BLOCK: BetaTextBlockParam = {
  type: "text",
  text: "Writing style for every text value you return: never use em dashes (\u2014) or en dashes (\u2013) as punctuation. Use a comma, colon, full stop or brackets instead.",
};

function requestBase<T>(opts: StructuredCall<T>) {
  return {
    model: opts.model,
    max_tokens: opts.maxTokens,
    system: [STYLE_BLOCK, ...opts.system],
    messages: opts.messages,
    // Sonnet: no thinking for snappy panel/coach turns. Opus 5.5 thinks adaptively (cannot be disabled).
    ...(opts.model === MODELS.fast ? { thinking: { type: "between_tools" as const } } : {}),
    output_config: { format: betaZodOutputFormat(opts.schema), effort: opts.effort ?? "medium" },
    // A safety-classifier decline is re-run server-side on a fallback model instead of failing the student.
    betas: ["server-side-fallback-2026-07-01"],
    fallbacks: "default" as const,
  };
}

function toUsage(u: UsageLike, model: string): CallResult<unknown>["usage"] {
  return {
    input: u.input_tokens,
    output: u.output_tokens,
    cacheRead: u.cache_read_input_tokens ?? 0,
    cacheWrite: u.cache_creation_input_tokens ?? 0,
    model,
  };
}

/** One structured call: validated against the Zod schema, retried once on invalid output. */
export async function callStructured<T>(opts: StructuredCall<T>): Promise<CallResult<T>> {
  await assertAiEnabled();
  if (aiMocked()) return { data: opts.schema.parse(opts.mock()), usage: { input: 0, output: 0, cacheRead: 0, cacheWrite: 0, model: "mock" } };

  let lastError: unknown;
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const res = await anthropic().beta.messages.parse(requestBase(opts));
      const usage = toUsage(res.usage, res.model);
      await logUsage(opts, usage);
      if (res.stop_reason === "refusal") throw new AiError("The model declined this request.", "refusal");
      const parsed = opts.schema.safeParse(res.parsed_output);
      if (parsed.success) return { data: parsed.data, usage };
      lastError = parsed.error;
    } catch (err) {
      if (err instanceof AiError && err.code === "refusal") throw err;
      if (err instanceof Anthropic.APIError && err.status && err.status < 500 && err.status !== 429) throw unavailable(err);
      lastError = err;
    }
  }
  throw lastError instanceof Anthropic.APIError ? unavailable(lastError) : new AiError("The AI returned an invalid answer twice.", "invalid_output");
}

/**
 * Streaming structured call. `onText` receives the raw JSON as it grows, so the caller can surface
 * the question text while it is still being "spoken". The final object is validated like callStructured.
 */
export async function streamStructured<T>(opts: StructuredCall<T>, onText: (jsonSoFar: string) => void): Promise<CallResult<T>> {
  await assertAiEnabled();
  if (aiMocked()) {
    const data = opts.schema.parse(opts.mock());
    const json = JSON.stringify(data);
    for (let i = 20; i < json.length; i += 24) onText(json.slice(0, i));
    onText(json);
    return { data, usage: { input: 0, output: 0, cacheRead: 0, cacheWrite: 0, model: "mock" } };
  }
  try {
    const stream = anthropic().beta.messages.stream(requestBase(opts));
    let acc = "";
    stream.on("text", (delta) => {
      acc += delta;
      onText(acc);
    });
    const final = await stream.finalMessage();
    const usage = toUsage(final.usage, final.model);
    await logUsage(opts, usage);
    if (final.stop_reason === "refusal") throw new AiError("The model declined this request.", "refusal");
    const text = final.content.flatMap((b) => (b.type === "text" ? [b.text] : [])).join("");
    const parsed = opts.schema.safeParse(safeJson(text));
    if (parsed.success) return { data: parsed.data, usage };
  } catch (err) {
    if (err instanceof AiError) throw err;
    if (err instanceof Anthropic.APIError && err.status && err.status < 500 && err.status !== 429) throw unavailable(err);
  }
  // One non-streaming retry
  return callStructured(opts);
}

function unavailable(err: InstanceType<typeof Anthropic.APIError>) {
  return new AiError(`AI service error (${err.status ?? "network"})`, "unavailable");
}

function safeJson(text: string): unknown {
  try {
    return JSON.parse(text);
  } catch {
    return null;
  }
}

/** Token usage per call. Never logs prompt or project content. */
async function logUsage(opts: StructuredCall<unknown>, u: CallResult<unknown>["usage"]) {
  try {
    await createAdminClient()
      .from("usage_log")
      .insert({
        user_id: opts.userId,
        session_id: opts.sessionId ?? null,
        kind: opts.kind,
        model: u.model,
        input_tokens: u.input,
        output_tokens: u.output,
        cache_read_tokens: u.cacheRead,
        cache_write_tokens: u.cacheWrite,
      });
  } catch {
    // usage logging must never break a student's session
  }
}

/** USD per million tokens (input, output, cache read, cache write 5m) for cost estimates in the admin view. */
export const PRICING: Record<string, { in: number; out: number; read: number; write: number }> = {
  "claude-sonnet-5-5": { in: 2, out: 10, read: 0.1, write: 2.5 },
  "claude-opus-5-5": { in: 4, out: 20, read: 0.2, write: 5 },
};

export function costUsd(model: string, input: number, output: number, read = 0, write = 0) {
  const p = PRICING[model];
  if (!p) return 0;
  return (input * p.in + output * p.out + read * p.read + write * p.write) / 1_000_000;
}

export function textBlock(text: string, cache = false): BetaTextBlockParam {
  return cache ? { type: "text", text, cache_control: { type: "ephemeral" } } : { type: "text", text };
}

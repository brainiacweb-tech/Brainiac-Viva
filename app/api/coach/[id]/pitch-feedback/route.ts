import { NextResponse } from "next/server";
import { z } from "zod";
import { callStructured, MODELS, textBlock } from "@/lib/ai/client";
import { mockPitchFeedback, PitchFeedbackSchema, pitchFeedbackMessage, pitchFeedbackSystem } from "@/lib/ai/prompts/pitchFeedback";
import { errorResponse, HttpError, requireApiUser } from "@/lib/api";
import { assertDailyCap, rateLimit } from "@/lib/limits";
import { speechMetrics } from "@/lib/speech-metrics";

const Body = z.object({
  kind: z.enum(["pitch_30", "pitch_2min"]),
  transcript: z.string().min(5).max(6000),
  seconds: z.number().int().min(1).max(600),
});

/** Feedback on a spoken pitch attempt. Only the transcript of this attempt is sent; it isn't stored. */
export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { supabase, userId, profile } = await requireApiUser();
    const projectId = z.string().uuid().parse((await params).id);
    const body = Body.parse(await req.json());
    rateLimit(`pitch:${userId}`, 6);
    const { data: row } = await supabase.from("coach_outputs").select("content").eq("project_id", projectId).eq("section", "pitch").order("created_at", { ascending: false }).limit(1).maybeSingle();
    if (!row) throw new HttpError(400, "Generate your pitch first.");
    const pitch = row.content as { pitch_30: string; pitch_2min: string; key_points: string[] };
    await assertDailyCap(userId, "pitch_feedback", profile.is_pro);
    const m = speechMetrics(body.transcript, body.seconds);
    const { data } = await callStructured({
      kind: "pitch_feedback",
      model: MODELS.fast,
      system: [textBlock(pitchFeedbackSystem())],
      messages: [
        {
          role: "user",
          content: pitchFeedbackMessage({
            target: pitch[body.kind],
            keyPoints: pitch.key_points,
            transcript: body.transcript,
            seconds: body.seconds,
            wpm: m.wpm,
            fillers: m.fillers,
            goalSeconds: body.kind === "pitch_30" ? 30 : 120,
          }),
        },
      ],
      schema: PitchFeedbackSchema,
      maxTokens: 1500,
      effort: "low",
      userId,
      mock: mockPitchFeedback,
    });
    return NextResponse.json({ ...data, metrics: m });
  } catch (err) {
    return errorResponse(err);
  }
}

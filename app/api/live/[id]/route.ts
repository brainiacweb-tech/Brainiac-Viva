import { NextResponse } from "next/server";
import { z } from "zod";
import { callStructured, MODELS, textBlock } from "@/lib/ai/client";
import { buildProjectContext } from "@/lib/ai/context";
import { draftGradeMessage, draftGradeSchema, draftGradeSystem, LiveQuestionsSchema, liveQuestionsSystem, mockDraftGrade, mockLiveQuestions } from "@/lib/ai/prompts/liveGrading";
import { errorResponse, HttpError, requireApiUser } from "@/lib/api";
import { loadProjectForAi } from "@/lib/data/projects";
import { assertDailyCap, rateLimit } from "@/lib/limits";
import { DEFAULT_RUBRIC, weightedTotal, type RubricCriterion } from "@/lib/rubric";
import { createAdminClient } from "@/lib/supabase/admin";

export const maxDuration = 300;

const Body = z.discriminatedUnion("action", [
  z.object({ action: z.literal("questions") }),
  z.object({ action: z.literal("draft"), notes: z.record(z.string(), z.string().max(3000)), general: z.string().max(4000) }),
]);

/**
 * Live Grading helpers for the lecturer who owns this grading. The AI reads the student's documents on the
 * server (service role, after the ownership check); the lecturer only ever receives questions and a draft.
 */
export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { supabase, userId, profile } = await requireApiUser();
    const id = z.string().uuid().parse((await params).id);
    const body = Body.parse(await req.json());
    rateLimit(`live:${userId}`, 10);
    const { data: g } = await supabase.from("live_gradings").select("id, room_id, project_id, notes, rooms(rubric)").eq("id", id).maybeSingle(); // RLS: own gradings only
    if (!g) throw new HttpError(404, "Grading not found.");
    const admin = createAdminClient();
    // The project must actually be linked to this lecturer's room.
    const { data: link } = await admin.from("room_members").select("user_id").eq("room_id", g.room_id).eq("project_id", g.project_id).limit(1).maybeSingle();
    if (!link) throw new HttpError(403, "This project isn't in your room.");
    const project = await loadProjectForAi(admin, g.project_id);
    if (!project) throw new HttpError(404, "Project not found.");
    const context = buildProjectContext(project.ctxProject, project.docs);
    const rubric = (((g.rooms as unknown as { rubric: RubricCriterion[] } | null)?.rubric ?? []).length ? (g.rooms as unknown as { rubric: RubricCriterion[] }).rubric : DEFAULT_RUBRIC) as RubricCriterion[];

    if (body.action === "questions") {
      await assertDailyCap(userId, "live_questions", profile.is_pro);
      const { data } = await callStructured({
        kind: "live_questions",
        model: MODELS.fast,
        system: [textBlock(liveQuestionsSystem()), textBlock(context, true)],
        messages: [{ role: "user", content: "Suggest the questions." }],
        schema: LiveQuestionsSchema,
        maxTokens: 3000,
        effort: "low",
        userId,
        mock: mockLiveQuestions,
      });
      return NextResponse.json(data);
    }

    await assertDailyCap(userId, "live_grading", profile.is_pro);
    const schema = draftGradeSchema(rubric);
    const { data } = await callStructured({
      kind: "live_grading",
      model: MODELS.deep,
      system: [textBlock(draftGradeSystem()), textBlock(context, true)],
      messages: [{ role: "user", content: draftGradeMessage(rubric, body.notes, body.general) }],
      schema,
      maxTokens: 12000,
      effort: "medium",
      userId,
      mock: () => mockDraftGrade(rubric),
    });
    const scores = Object.fromEntries(data.criteria.map((c) => [c.key, c.score]));
    const draft = { ...data, total: weightedTotal(rubric, scores) };
    await supabase.from("live_gradings").update({ notes: { ...body.notes, _general: body.general }, draft }).eq("id", id);
    return NextResponse.json(draft);
  } catch (err) {
    return errorResponse(err);
  }
}

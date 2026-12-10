import { NextResponse } from "next/server";
import { z } from "zod";
import { callStructured, MODELS, textBlock } from "@/lib/ai/client";
import { buildProjectContext } from "@/lib/ai/context";
import { COACH_SCHEMAS, COACH_SECTIONS, coachSystem, coachTask, fixKey, mockCoach } from "@/lib/ai/prompts/coach";
import { mockSlideReview, SlideReviewSchema, slideReviewSystem } from "@/lib/ai/prompts/slideReview";
import { errorResponse, HttpError, requireApiUser } from "@/lib/api";
import { loadProjectForAi } from "@/lib/data/projects";
import { assertDailyCap, rateLimit } from "@/lib/limits";

export const maxDuration = 300;

const Body = z.object({ section: z.enum([...COACH_SECTIONS, "slide_review"]) });

/** Generates (or regenerates) one Coach Me section and stores it. The newest row per section is the current one. */
export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { supabase, userId, profile } = await requireApiUser();
    const projectId = z.string().uuid().parse((await params).id);
    const { section } = Body.parse(await req.json());
    rateLimit(`coach:${userId}`, 8);

    const loaded = await loadProjectForAi(supabase, projectId);
    if (!loaded) throw new HttpError(404, "Project not found.");
    if (!loaded.docs.length) throw new HttpError(400, "Upload your chapters first.");

    let content: unknown;
    if (section === "slide_review") {
      const slides = loaded.docs.filter((d) => d.kind === "slides");
      if (!slides.length) throw new HttpError(400, "Upload your slides (PPTX or PDF) to get a slide review.");
      await assertDailyCap(userId, "slide_review", profile.is_pro);
      const { data } = await callStructured({
        kind: "slide_review",
        model: MODELS.fast,
        system: [textBlock(slideReviewSystem()), textBlock(buildProjectContext(loaded.ctxProject, loaded.docs), true)],
        messages: [{ role: "user", content: "Review every slide in the slides document." }],
        schema: SlideReviewSchema,
        maxTokens: 8000,
        effort: "medium",
        userId,
        mock: mockSlideReview,
      });
      content = data;
    } else {
      await assertDailyCap(userId, "coach", profile.is_pro);
      // Time limit: the lecturer's room setting if the student is in a room, else a typical 15 minutes.
      const { data: rm } = await supabase.from("room_members").select("rooms(settings)").eq("project_id", projectId).limit(1).maybeSingle();
      const timeLimit = ((rm?.rooms as unknown as { settings?: { time_limit_minutes?: number } } | null)?.settings?.time_limit_minutes ?? 15) as number;
      const schema = COACH_SCHEMAS[section] as z.ZodType<unknown>;
      const { data } = await callStructured({
        kind: "coach",
        model: MODELS.fast,
        // Same system + context blocks for every section, so the project context is cached across sections.
        system: [textBlock(coachSystem()), textBlock(buildProjectContext(loaded.ctxProject, loaded.docs), true)],
        messages: [{ role: "user", content: coachTask(section, { timeLimitMinutes: timeLimit }) }],
        schema,
        maxTokens: section === "questions" ? 14000 : 8000,
        effort: "medium",
        userId,
        mock: () => mockCoach(section),
      });
      content = data;
      if (section === "fixes") {
        const fx = data as { items: { issue: string }[] };
        content = { items: fx.items.map((i) => ({ ...i, key: fixKey(i.issue) })) };
      }
      if (section === "slides") content = { ...(data as object), time_limit_minutes: timeLimit };
    }

    const { error } = await supabase.from("coach_outputs").insert({ project_id: projectId, section, content, created_by: userId });
    if (error) throw error;
    // Keep only the newest 3 versions of a section.
    const { data: old } = await supabase.from("coach_outputs").select("id").eq("project_id", projectId).eq("section", section).order("created_at", { ascending: false }).range(3, 50);
    if (old?.length) await supabase.from("coach_outputs").delete().in("id", old.map((o) => o.id));
    return NextResponse.json({ ok: true, content });
  } catch (err) {
    return errorResponse(err);
  }
}

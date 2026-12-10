import { NextResponse } from "next/server";
import { z } from "zod";
import { callStructured, MODELS, textBlock } from "@/lib/ai/client";
import { buildProjectContext } from "@/lib/ai/context";
import { AnalysisSchema, analysisSystem, analysisUserMessage, mockAnalysis } from "@/lib/ai/prompts/analysis";
import { errorResponse, HttpError, requireApiUser } from "@/lib/api";
import { loadProjectForAi } from "@/lib/data/projects";
import { assertDailyCap, rateLimit } from "@/lib/limits";

export const maxDuration = 300;

/** Project Analysis (Opus): summary, problem, objectives, method, findings, weaknesses. */
export async function POST(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { supabase, userId, profile } = await requireApiUser();
    const projectId = z.string().uuid().parse((await params).id);
    rateLimit(`analysis:${userId}`, 3);
    await assertDailyCap(userId, "analysis", profile.is_pro);

    const loaded = await loadProjectForAi(supabase, projectId);
    if (!loaded) throw new HttpError(404, "Project not found.");
    if (loaded.docs.length === 0) throw new HttpError(400, "Upload at least one chapter first.");

    await supabase.from("projects").update({ status: "analysing" }).eq("id", projectId);
    try {
      const context = buildProjectContext({ ...loaded.ctxProject, analysis: null }, loaded.docs);
      const { data } = await callStructured({
        kind: "analysis",
        model: MODELS.deep,
        system: [textBlock(analysisSystem()), textBlock(context, true)],
        messages: [{ role: "user", content: analysisUserMessage }],
        schema: AnalysisSchema,
        maxTokens: 16000,
        effort: "medium",
        userId,
        mock: mockAnalysis,
      });
      const { error } = await supabase.from("projects").update({ analysis: data, status: "ready" }).eq("id", projectId);
      if (error) throw error;
      return NextResponse.json({ ok: true });
    } catch (err) {
      await supabase.from("projects").update({ status: "error" }).eq("id", projectId);
      throw err;
    }
  } catch (err) {
    return errorResponse(err);
  }
}

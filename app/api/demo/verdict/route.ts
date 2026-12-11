import { NextResponse } from "next/server";
import { z } from "zod";
import { buildProjectContext } from "@/lib/ai/context";
import { QUESTION_AREAS } from "@/lib/ai/prompts/shared";
import { errorResponse, HttpError } from "@/lib/api";
import { loadDemoProject } from "@/lib/data/demo";
import { clientIp, LimitError, rateLimit } from "@/lib/limits";
import { DEMO_TURNS, demoVerdictAllowed } from "@/lib/panel/demo-limits";
import { DEFAULT_PANEL } from "@/lib/panel/panelists";
import { generateVerdict } from "@/lib/verdict/engine";

export const maxDuration = 300;

const Turn = z.object({
  idx: z.number().int().min(0).max(DEMO_TURNS),
  speaker: z.enum(["mensah", "owusu", "asante"]),
  reaction: z.string().max(400),
  question: z.string().max(600),
  target_area: z.enum(QUESTION_AREAS),
  follow_up: z.boolean(),
  answer: z.string().max(3000).nullable(),
  answer_seconds: z.number().int().min(0).max(3600).nullable(),
  skipped: z.boolean(),
});

/** Guest demo verdict: graded from the transcript the browser kept; nothing is stored. One per browser. */
export async function POST(req: Request) {
  try {
    const ip = clientIp(req.headers);
    rateLimit(`demo-verdict:${ip}`, 2);
    if (req.headers.get("cookie")?.includes("bv_demo_done=1")) {
      throw new LimitError("You've had your free demo verdict. Sign in with Google to practise with your own project.", 402);
    }
    const { turns } = z.object({ turns: z.array(Turn).min(1).max(DEMO_TURNS) }).parse(await req.json());
    if (!(await demoVerdictAllowed(ip))) throw new LimitError("Demo limit reached for today on this network. Sign in with Google to practise with your own project.", 402);
    const demo = await loadDemoProject();
    if (!demo) throw new HttpError(503, "The demo project isn't set up on this server yet.");
    const v = await generateVerdict({
      context: buildProjectContext(demo.ctxProject, demo.docs),
      panel: DEFAULT_PANEL,
      strictness: "standard",
      turns,
      userId: null,
      sessionId: null,
    });
    const res = NextResponse.json(v);
    res.cookies.set("bv_demo_done", "1", { httpOnly: true, sameSite: "lax", maxAge: 60 * 60 * 24 * 30, path: "/" });
    return res;
  } catch (err) {
    return errorResponse(err);
  }
}

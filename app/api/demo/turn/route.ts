import { cookies } from "next/headers";
import { z } from "zod";
import { buildProjectContext } from "@/lib/ai/context";
import { QUESTION_AREAS } from "@/lib/ai/prompts/shared";
import { errorResponse, HttpError } from "@/lib/api";
import { loadDemoProject } from "@/lib/data/demo";
import { clientIp, LimitError, rateLimit } from "@/lib/limits";
import { DEMO_TURNS, demoStartAllowed } from "@/lib/panel/demo-limits";
import { getSettings } from "@/lib/settings";
import { generatePanelTurn, sseResponse } from "@/lib/panel/engine";
import { DEFAULT_PANEL } from "@/lib/panel/panelists";

export const maxDuration = 60;

const Turn = z.object({
  speaker: z.enum(["mensah", "owusu", "asante"]),
  reaction: z.string().max(400),
  question: z.string().max(600),
  target_area: z.enum(QUESTION_AREAS),
  follow_up: z.boolean(),
  answer: z.string().max(3000).nullable(),
  answer_seconds: z.number().int().min(0).max(3600).nullable(),
  skipped: z.boolean(),
});
const Body = z.object({ transcript: z.array(Turn).max(DEMO_TURNS) });

/** Guest demo: stateless (the browser holds the transcript), nothing is saved, IP-limited. */
export async function POST(req: Request) {
  let parsed: z.infer<typeof Body>;
  try {
    const ip = clientIp(req.headers);
    rateLimit(`demo-turn:${ip}`, 10);
    parsed = Body.parse(await req.json());
    if (!(await getSettings()).demo_enabled) throw new HttpError(503, "The guest demo is paused right now. Sign in with Google to practise with your own project.");
    if (parsed.transcript.length === 0) {
      if ((await cookies()).get("bv_demo_done")?.value === "1") {
        throw new LimitError("You've had your free demo defense. Sign in with Google to keep practising with your own project.", 402);
      }
      if (!(await demoStartAllowed(ip))) throw new LimitError("Demo limit reached for today on this network. Sign in to practise with your own project.");
    }
    const last = parsed.transcript.at(-1);
    if (last && !last.skipped && !last.answer?.trim()) throw new HttpError(400, "Answer the question, or tap \"I don't know\".");
  } catch (err) {
    return errorResponse(err);
  }

  return sseResponse(async (send) => {
    if (parsed.transcript.length >= DEMO_TURNS) {
      send({ type: "done" });
      return;
    }
    const demo = await loadDemoProject();
    if (!demo) throw new HttpError(503, "The demo project isn't set up on this server yet.");
    const turn = await generatePanelTurn(
      {
        context: buildProjectContext(demo.ctxProject, demo.docs),
        userId: null,
        sessionId: null,
        input: {
          panel: DEFAULT_PANEL,
          strictness: "standard",
          totalTurns: DEMO_TURNS,
          turns: parsed.transcript,
          discipline: demo.ctxProject.analysis?.discipline ?? null,
          focusAreas: [],
          roomQuestions: [],
        },
      },
      send,
    );
    send({ type: "turn", turn: { ...turn, idx: parsed.transcript.length } });
  });
}

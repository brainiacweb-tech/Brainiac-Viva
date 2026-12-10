import "server-only";
import { streamStructured, MODELS, textBlock } from "@/lib/ai/client";
import { mockPanelTurn, panelSystem, panelTurnMessage, panelTurnSchema, type PanelTurn, type PanelTurnInput } from "@/lib/ai/prompts/panel";
import { errorInfo } from "@/lib/api";
import { readPartialTurn } from "./partial";

export type PanelEvent =
  | { type: "thinking" }
  | { type: "delta"; speaker?: string; reaction: string; question: string }
  | { type: "turn"; turn: PanelTurn & { idx: number; addressed_to_name?: string | null } }
  | { type: "done" }
  | { type: "error"; message: string };

/** Server-Sent Events response; `run` pushes events until it resolves. */
export function sseResponse(run: (send: (e: PanelEvent) => void) => Promise<void>) {
  const encoder = new TextEncoder();
  const stream = new ReadableStream({
    async start(controller) {
      const send = (e: PanelEvent) => controller.enqueue(encoder.encode(`data: ${JSON.stringify(e)}\n\n`));
      try {
        await run(send);
      } catch (err) {
        send({ type: "error", message: errorInfo(err).message });
      } finally {
        controller.close();
      }
    },
  });
  return new Response(stream, {
    headers: { "Content-Type": "text/event-stream; charset=utf-8", "Cache-Control": "no-cache, no-transform", "X-Accel-Buffering": "no" },
  });
}

/** Generates one panel turn, streaming the reaction/question text as it arrives. */
export async function generatePanelTurn(
  opts: { context: string; input: PanelTurnInput; userId: string | null; sessionId: string | null },
  send: (e: PanelEvent) => void,
): Promise<PanelTurn> {
  send({ type: "thinking" });
  let lastSent = "";
  const { data } = await streamStructured(
    {
      kind: "panel",
      model: MODELS.fast,
      system: [textBlock(panelSystem(opts.input.panel)), textBlock(opts.context, true)],
      messages: [{ role: "user", content: panelTurnMessage(opts.input) }],
      schema: panelTurnSchema(opts.input.panel),
      maxTokens: 600,
      effort: "low",
      userId: opts.userId,
      sessionId: opts.sessionId,
      mock: () => mockPanelTurn(opts.input),
    },
    (json) => {
      const p = readPartialTurn(json);
      const key = `${p.speaker}|${p.reaction}|${p.question}`;
      if (key === lastSent || (!p.reaction && !p.question && !p.speaker)) return;
      lastSent = key;
      send({ type: "delta", ...p });
    },
  );
  return data;
}

import { answerChat, chatRefusal, chatRequest } from "../../../ai/chat";
import { cities, delhi } from "../../../fixtures/air";
import { getAir } from "../../../services/airData";
import { readJson } from "../../../services/http";
import { rateLimit } from "../../../services/rateLimit";

const limit = rateLimit(16);
export async function POST(request: Request) {
  const blocked = limit(request);
  if (blocked) return blocked;
  const body = await readJson(request, 4096);
  if (body instanceof Response) return body;
  const parsed = chatRequest.safeParse(body.value);
  if (!parsed.success) return Response.json({ error: "Invalid chat settings" }, { status: 400 });
  const input = parsed.data;
  const encoder = new TextEncoder();
  const encode = (event: unknown) => encoder.encode("data: " + JSON.stringify(event) + "\n\n");
  let cancelled = false;
  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      controller.enqueue(encode({ type: "start" }));
      try {
        const air = chatRefusal(input)
          ? undefined
          : await getAir(cities.find(({ id }) => id === input.city) ?? delhi, input.demo);
        const answer = await answerChat(input, air);
        for (const block of answer.blocks) {
          if (cancelled) return;
          controller.enqueue(encode({ type: "block", block }));
        }
        if (!cancelled) controller.enqueue(encode({ type: "done", mode: answer.mode }));
      } catch {
        if (!cancelled) controller.enqueue(encode({ type: "error" }));
      } finally {
        if (!cancelled) controller.close();
      }
    },
    cancel() {
      cancelled = true;
    },
  });
  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream; charset=utf-8",
      "Cache-Control": "no-store",
      "X-Accel-Buffering": "no",
    },
  });
}

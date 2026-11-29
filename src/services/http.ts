export async function readJson(
  request: Request,
  limit = 2048,
): Promise<{ value: unknown } | Response> {
  if (
    request.headers.get("content-type")?.split(";")[0].trim().toLowerCase() !== "application/json"
  ) {
    return Response.json({ error: "Expected JSON" }, { status: 415 });
  }
  const reader = request.body?.getReader();
  if (!reader) return Response.json({ error: "Missing request body" }, { status: 400 });
  try {
    const decoder = new TextDecoder("utf-8", { fatal: true });
    let bytes = 0;
    let body = "";
    for (;;) {
      const fragment = await reader.read();
      if (fragment.done) break;
      bytes += fragment.value.byteLength;
      if (bytes > limit) {
        void reader.cancel().catch(() => undefined);
        return Response.json({ error: "Request too large" }, { status: 413 });
      }
      body += decoder.decode(fragment.value, { stream: true });
    }
    const value: unknown = JSON.parse(body + decoder.decode());
    return { value };
  } catch {
    return Response.json({ error: "Invalid JSON request" }, { status: 400 });
  }
}

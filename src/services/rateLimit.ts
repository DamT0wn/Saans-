import { isIP } from "node:net";

export function rateLimit(limit: number) {
  const buckets = new Map<string, number>();
  let minute = 0;
  let total = 0;
  return (request: Request) => {
    const now = Math.floor(Date.now() / 60000);
    if (minute !== now) {
      minute = now;
      total = 0;
      buckets.clear();
    }
    // Use a proxy-provided address only on the configured hosting platform.
    const forwarded =
      process.env.VERCEL === "1"
        ? request.headers.get("x-vercel-forwarded-for")?.split(",")[0].trim()
        : undefined;
    const key = forwarded && isIP(forwarded) ? forwarded : "unattributed";
    const count = buckets.get(key) ?? 0;
    if (count >= limit || total >= limit * 25)
      return Response.json(
        { error: "Too many requests" },
        {
          status: 429,
          headers: { "Retry-After": String(60 - (Math.floor(Date.now() / 1000) % 60)) },
        },
      );
    buckets.set(key, count + 1);
    total++;
  };
}

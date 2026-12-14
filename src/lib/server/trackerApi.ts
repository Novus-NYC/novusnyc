import "server-only";

import { createHmac } from "node:crypto";

type TrackerResult = { data: unknown } | { error: string };

// The body is signed rather than carrying the secret, because an Apps Script
// web app cannot read request headers.
export async function callTracker(request: Record<string, unknown>): Promise<TrackerResult> {
  const url = (process.env.TRACKER_API_URL ?? "").trim();
  const secret = (process.env.TRACKER_API_SECRET ?? "").trim();
  if (!url || !secret) return { error: "not_connected" };

  const ts = Date.now();
  const body = JSON.stringify(request);
  const sig = createHmac("sha256", secret).update(`${ts}.${body}`).digest("base64");
  try {
    const response = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ts, body, sig }),
      cache: "no-store",
      signal: AbortSignal.timeout(25_000),
    });
    const result = await response.json() as Record<string, unknown>;
    if (typeof result.error === "string") return { error: result.error };
    if (result.data && typeof result.data === "object") return { data: result.data };
    return { error: "failed" };
  } catch (error) {
    console.error("tracker_unreachable", error instanceof Error ? error.name : "unknown");
    return { error: "failed" };
  }
}

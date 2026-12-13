import { NextRequest, NextResponse } from "next/server";
import { verifyCaller } from "@/lib/server/adminApi";
import { callTracker } from "@/lib/server/trackerApi";

export const maxDuration = 30;

const STATUS_BY_ERROR: Record<string, number> = {
  not_connected: 503, off: 503, read_only: 503, not_set_up: 503, busy: 503,
  changed: 409, ambiguous: 409, already_undone: 409, duplicate: 409, not_found: 404, invalid: 400,
};

const FIELDS_BY_ACTION: Record<string, readonly string[]> = {
  update: ["tab", "business", "version", "changes"],
  details: ["tab", "business"],
  addProject: ["tab", "business", "fields"],
  table: ["tab"],
  row: ["tab", "key"],
  updateRow: ["tab", "key", "version", "cells", "note"],
  addRow: ["tab", "cells", "note"],
  removeRow: ["tab", "key", "version"],
  addDeliverable: ["business", "title", "assignedTo", "due"],
  updateDeliverable: ["id", "title", "assignedTo", "due", "status", "link", "expected"],
  undo: ["id"],
};

function respond(result: Awaited<ReturnType<typeof callTracker>>) {
  if ("error" in result) {
    return NextResponse.json({ error: result.error }, { status: STATUS_BY_ERROR[result.error] ?? 502 });
  }
  return NextResponse.json({ data: result.data });
}

export async function GET(req: NextRequest) {
  const verified = await verifyCaller(req, ["owner", "admin"]);
  if (!verified.ok) return NextResponse.json({ error: verified.error }, { status: verified.status });
  return respond(await callTracker({ action: "list" }));
}

export async function POST(req: NextRequest) {
  const verified = await verifyCaller(req, ["owner", "admin"]);
  if (!verified.ok) return NextResponse.json({ error: verified.error }, { status: verified.status });

  const body = await req.json().catch(() => null) as Record<string, unknown> | null;
  const action = typeof body?.action === "string" ? body.action : "";
  const fields = Object.hasOwn(FIELDS_BY_ACTION, action) ? FIELDS_BY_ACTION[action] : null;
  if (!body || !fields) return NextResponse.json({ error: "invalid" }, { status: 400 });

  const request: Record<string, unknown> = { action, who: verified.caller.name || verified.caller.email };
  for (const field of fields) {
    if (body[field] === undefined) return NextResponse.json({ error: "invalid" }, { status: 400 });
    request[field] = body[field];
  }
  if (action === "addProject" && body.lead !== undefined) request.lead = body.lead;
  return respond(await callTracker(request));
}

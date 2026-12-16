import { NextRequest, NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { verifyCaller } from "@/lib/server/adminApi";
import { getSupabaseAdmin } from "@/lib/supabaseAdmin";
import { encodeLogo, IMMUTABLE_CACHE_SECONDS } from "@/lib/server/imageEncode";

type UploadBody = { partnerId?: string; dataUrl?: string };

function decodeDataUrl(dataUrl: string): { mime: string; buffer: Buffer } | null {
  const comma = dataUrl.indexOf(",");
  if (!dataUrl.startsWith("data:") || comma < 0) return null;
  const meta = dataUrl.slice(5, comma);
  if (!/;base64$/i.test(meta)) return null;
  const mime = (meta.split(";")[0] || "").trim();
  if (!new Set(["image/jpeg", "image/png", "image/webp", "image/gif"]).has(mime)) return null;
  try { return { mime, buffer: Buffer.from(dataUrl.slice(comma + 1), "base64") }; }
  catch { return null; }
}

export async function POST(req: NextRequest) {
  const verified = await verifyCaller(req, ["owner"]);
  if (!verified.ok) return NextResponse.json({ error: verified.error }, { status: verified.status });

  const body = (await req.json().catch(() => ({}))) as UploadBody;
  const partnerId = body.partnerId?.trim() ?? "";
  const decoded = decodeDataUrl(body.dataUrl?.trim() ?? "");
  if (!partnerId) return NextResponse.json({ error: "missing_partner_id" }, { status: 400 });
  if (!decoded) return NextResponse.json({ error: "invalid_image" }, { status: 400 });
  if (decoded.buffer.byteLength > 5 * 1024 * 1024) {
    return NextResponse.json({ error: "image_too_large", detail: "Logos must be 5 MB or smaller." }, { status: 413 });
  }

  let encoded: Buffer;
  try {
    encoded = await encodeLogo(decoded.buffer);
  } catch {
    return NextResponse.json({ error: "invalid_image" }, { status: 400 });
  }

  const sb = getSupabaseAdmin();
  const { data: previous } = await sb.from("bids").select("logo_path").eq("id", partnerId).maybeSingle();
  if (!previous) return NextResponse.json({ error: "partner_not_found" }, { status: 404 });
  // Each upload gets its own path so the file can be cached as immutable.
  const path = `${partnerId}/logo-${Date.now()}.webp`;
  const { error: uploadError } = await sb.storage.from("partner-logos").upload(path, encoded, {
    contentType: "image/webp",
    cacheControl: IMMUTABLE_CACHE_SECONDS,
  });
  if (uploadError) return NextResponse.json({ error: "upload_failed" }, { status: 500 });

  const { data: urlData } = sb.storage.from("partner-logos").getPublicUrl(path);
  const logoUrl = urlData.publicUrl;
  const { data: updated, error: updateError } = await sb.from("bids")
    .update({ logo_path: path, logo_url: logoUrl, updated_at: new Date().toISOString() })
    .eq("id", partnerId)
    .select("id")
    .maybeSingle();
  if (updateError || !updated) {
    return NextResponse.json({ error: "partner_update_failed" }, { status: 500 });
  }

  const previousPath = previous.logo_path;
  if (typeof previousPath === "string" && previousPath && previousPath !== path) {
    await sb.storage.from("partner-logos").remove([previousPath]);
  }

  revalidatePath("/");
  revalidatePath("/services");
  revalidatePath("/partners");
  return NextResponse.json({ success: true, path, logoUrl });
}

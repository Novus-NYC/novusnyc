import { NextRequest, NextResponse } from "next/server";
import { verifyCaller } from "@/lib/server/adminApi";
import { getSupabaseAdmin } from "@/lib/supabaseAdmin";
import { encodePhoto, IMMUTABLE_CACHE_SECONDS } from "@/lib/server/imageEncode";

// Accepts a base64 data URL and uploads to Supabase Storage.
// Returns { path, url } on success.

type UploadBody = {
  businessId?: string;
  dataUrl?: string;
};

function extractMimeAndBuffer(dataUrl: string): { mime: string; buffer: Buffer } | null {
  const commaIndex = dataUrl.indexOf(",");
  if (!dataUrl.startsWith("data:") || commaIndex < 0) return null;

  const meta = dataUrl.slice(5, commaIndex);
  const payload = dataUrl.slice(commaIndex + 1);
  const isBase64 = /;base64$/i.test(meta);
  const mime = (meta.split(";")[0] || "image/jpeg").trim();

  if (!isBase64) return null;

  try {
    const buffer = Buffer.from(payload, "base64");
    return { mime, buffer };
  } catch {
    return null;
  }
}

export async function POST(req: NextRequest) {
  const verified = await verifyCaller(req, ["owner", "admin"]);
  if (!verified.ok) return NextResponse.json({ error: verified.error }, { status: verified.status });

  const body = (await req.json().catch(() => ({}))) as UploadBody;
  const businessId = (body.businessId ?? "").trim();
  const dataUrl = (body.dataUrl ?? "").trim();

  if (!businessId) return NextResponse.json({ error: "missing_business_id" }, { status: 400 });
  if (!dataUrl) return NextResponse.json({ error: "missing_data_url" }, { status: 400 });

  const decoded = extractMimeAndBuffer(dataUrl);
  if (!decoded) return NextResponse.json({ error: "invalid_data_url" }, { status: 400 });
  if (!new Set(["image/jpeg", "image/png", "image/webp", "image/gif"]).has(decoded.mime)) {
    return NextResponse.json({ error: "unsupported_image_type" }, { status: 400 });
  }
  if (decoded.buffer.byteLength > 5 * 1024 * 1024) {
    return NextResponse.json({ error: "image_too_large", detail: "Card photos must be 5 MB or smaller." }, { status: 413 });
  }

  let encoded: Buffer;
  try {
    encoded = await encodePhoto(decoded.buffer);
  } catch {
    return NextResponse.json({ error: "unreadable_image" }, { status: 400 });
  }

  const sb = getSupabaseAdmin();
  const { data: previous } = await sb.from("businesses")
    .select("showcase_image_path")
    .eq("id", businessId)
    .is("deleted_at", null)
    .maybeSingle();
  if (!previous) return NextResponse.json({ error: "business_not_found" }, { status: 404 });
  // Each upload gets its own path so the file can be cached as immutable.
  const path = `${businessId}/showcase-${Date.now()}.webp`;
  const { error: uploadError } = await sb.storage
    .from("business-photos")
    .upload(path, encoded, {
      contentType: "image/webp",
      cacheControl: IMMUTABLE_CACHE_SECONDS,
    });

  if (uploadError) {
    return NextResponse.json({ error: "upload_failed" }, { status: 500 });
  }

  const { data: urlData } = sb.storage.from("business-photos").getPublicUrl(path);
  const url = urlData?.publicUrl ?? "";

  // Update businesses table with the new image path and URL.
  const { data: updated, error: updateError } = await sb.from("businesses").update({
    showcase_image_path: path,
    showcase_image_url: url,
    showcase_image_set: true,
    updated_at: new Date().toISOString(),
  }).eq("id", businessId).is("deleted_at", null).select("id").maybeSingle();
  if (updateError || !updated) {
    return NextResponse.json({ error: "business_update_failed" }, { status: 500 });
  }

  const previousPath = previous.showcase_image_path;
  if (typeof previousPath === "string" && previousPath && previousPath !== path) {
    await sb.storage.from("business-photos").remove([previousPath]);
  }

  return NextResponse.json({ success: true, path, url });
}

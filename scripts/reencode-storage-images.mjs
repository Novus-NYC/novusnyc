// One-time script: re-encode showcase photos and partner logos uploaded before
// src/lib/server/imageEncode.ts existed, using the same settings.
//
// Each image is written to a new versioned path with a one-year cache and its
// row is pointed at it. Originals are left in place so a row can be pointed
// back; the manifest records every change. Where re-encoding would not save at
// least 10%, the original bytes are copied unchanged so it still gains the
// long cache.
//
//   node scripts/reencode-storage-images.mjs                     # dry run
//   node scripts/reencode-storage-images.mjs --apply <manifest>  # write
import { createClient } from "@supabase/supabase-js";
import sharp from "sharp";
import { readFileSync, writeFileSync } from "fs";
import { fileURLToPath } from "url";
import { dirname, join } from "path";

const __dirname = dirname(fileURLToPath(import.meta.url));
for (const line of readFileSync(join(__dirname, "../.env.local"), "utf8").split("\n")) {
  const m = line.match(/^([^#=]+)=(.*)$/);
  if (m) process.env[m[1].trim()] = m[2].trim();
}

const apply = process.argv[2] === "--apply";
const manifestPath = process.argv[3];
if (apply && !manifestPath) throw new Error("--apply needs a manifest path");

const sb = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY, {
  auth: { autoRefreshToken: false, persistSession: false },
});

const encodePhoto = (input) => sharp(input, { animated: true })
  .rotate()
  .resize({ width: 2000, height: 2000, fit: "inside", withoutEnlargement: true })
  .webp({ quality: 85, effort: 5, smartSubsample: true })
  .toBuffer();

const encodeLogo = (input) => sharp(input)
  .rotate()
  .resize({ width: 600, height: 600, fit: "inside", withoutEnlargement: true })
  .webp({ lossless: true, effort: 6 })
  .toBuffer();

const jobs = [
  {
    bucket: "business-photos", table: "businesses", pathColumn: "showcase_image_path", urlColumn: "showcase_image_url",
    name: (id) => `${id}/showcase-${Date.now()}`, encode: encodePhoto,
  },
  {
    bucket: "partner-logos", table: "bids", pathColumn: "logo_path", urlColumn: "logo_url",
    name: (id) => `${id}/logo-${Date.now()}`, encode: encodeLogo,
  },
];

// Storage downloads occasionally stall until the socket resets.
async function fetchWithRetry(url) {
  for (let attempt = 0; attempt < 4; attempt += 1) {
    try {
      const response = await fetch(url, { signal: AbortSignal.timeout(30000) });
      if (!response.ok) return null;
      return { body: Buffer.from(await response.arrayBuffer()), type: response.headers.get("content-type") ?? "application/octet-stream" };
    } catch (error) {
      console.warn(`retry ${attempt + 1}: ${error.message}`);
    }
  }
  return null;
}

const manifest = [];
let before = 0;
let after = 0;

for (const job of jobs) {
  const { data: rows, error } = await sb.from(job.table).select(`id, ${job.pathColumn}, ${job.urlColumn}`);
  if (error) throw error;
  // Some older rows hold only the public URL of a file in this bucket.
  const bucketPrefix = `/storage/v1/object/public/${job.bucket}/`;

  for (const row of rows) {
    const url = row[job.urlColumn] ?? "";
    const oldPath = row[job.pathColumn]
      ?? (url.includes(bucketPrefix) ? decodeURIComponent(url.split(bucketPrefix)[1].split("?")[0]) : null);
    if (!oldPath || /-\d{13}\.\w+$/.test(oldPath)) continue;
    const download = await fetchWithRetry(sb.storage.from(job.bucket).getPublicUrl(oldPath).data.publicUrl);
    if (!download) {
      console.warn(`skip ${job.bucket}/${oldPath}: download failed`);
      continue;
    }
    const original = download.body;
    const blob = { type: download.type };
    const encoded = await job.encode(original);
    const reencoded = encoded.byteLength < original.byteLength * 0.9;
    const body = reencoded ? encoded : original;
    const contentType = reencoded ? "image/webp" : blob.type;
    const extension = reencoded ? "webp" : oldPath.split(".").pop();
    const newPath = `${job.name(row.id)}.${extension}`;
    before += original.byteLength;
    after += body.byteLength;
    console.log(`${job.bucket}/${oldPath}  ${Math.round(original.byteLength / 1024)} KB -> ${Math.round(body.byteLength / 1024)} KB${reencoded ? "" : " (copied)"}`);

    if (!apply) continue;
    const { error: uploadError } = await sb.storage.from(job.bucket).upload(newPath, body, { contentType, cacheControl: "31536000" });
    if (uploadError) throw uploadError;
    const newUrl = sb.storage.from(job.bucket).getPublicUrl(newPath).data.publicUrl;
    const { error: updateError } = await sb.from(job.table)
      .update({ [job.pathColumn]: newPath, [job.urlColumn]: newUrl })
      .eq("id", row.id)
      .eq(job.urlColumn, url);
    if (updateError) throw updateError;
    manifest.push({ table: job.table, id: row.id, bucket: job.bucket, oldPath, oldUrl: row[job.urlColumn], newPath, newUrl });
    writeFileSync(manifestPath, JSON.stringify(manifest, null, 2));
  }
}

console.log(`\n${apply ? "Applied" : "Dry run"}: ${(before / 1048576).toFixed(1)} MB -> ${(after / 1048576).toFixed(1)} MB`);

import "server-only";
import sharp from "sharp";

// Settings are mirrored in scripts/reencode-storage-images.mjs, which
// re-encoded the files uploaded before this existed.

// 2000px covers the widest placement (the featured home card at 64vw on a
// retina display); next/image derives every smaller size from this file.
export async function encodePhoto(input: Buffer): Promise<Buffer> {
  return sharp(input, { animated: true })
    .rotate()
    .resize({ width: 2000, height: 2000, fit: "inside", withoutEnlargement: true })
    .webp({ quality: 85, effort: 5, smartSubsample: true })
    .toBuffer();
}

// Logos keep every pixel and their transparency: lossless at a size well
// above any place a logo is drawn.
export async function encodeLogo(input: Buffer): Promise<Buffer> {
  return sharp(input)
    .rotate()
    .resize({ width: 600, height: 600, fit: "inside", withoutEnlargement: true })
    .webp({ lossless: true, effort: 6 })
    .toBuffer();
}

export const IMMUTABLE_CACHE_SECONDS = "31536000";

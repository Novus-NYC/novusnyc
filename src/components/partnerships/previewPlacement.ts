type Bounds = Pick<DOMRectReadOnly, "left" | "right" | "top" | "bottom">;
type Preview = { width: number; headingHeight: number; lineHeight: number; lines: number };
type Placement = { left: number; top: number; lines: number };

// All bounds are in viewport pixels, including the SVG's current pan and zoom.
export function placePreview(frame: Bounds, anchor: Bounds, obstacles: Bounds[], card: Preview): Placement | null {
  const { width, headingHeight, lineHeight } = card;
  const gap = width < 220 ? 8 : 12;
  const cx = (anchor.left + anchor.right) / 2;
  const cy = (anchor.top + anchor.bottom) / 2;
  const sorted = [...obstacles].sort((a, b) => a.top - b.top);
  const columns = [cx - width / 2, frame.left, frame.right - width];
  for (const rect of sorted) columns.push(rect.left - gap - width, rect.right + gap);
  // Close the last slot at the bottom of the visible frame.
  sorted.push({ ...frame, top: frame.bottom + gap });

  let best: Placement | null = null;
  let bestScore = Infinity;
  // Between consecutive obstacle edges the same vertical slots are available.
  // Try the closest point in each slot, trimming only whole lines of the preview.
  for (const left of columns) {
    if (left < frame.left || left + width > frame.right) continue;
    let start = frame.top;
    for (const rect of sorted) {
      if (rect.left >= left + width + gap || rect.right + gap <= left) continue;
      const end = Math.min(frame.bottom, rect.top - gap);
      const lines = Math.min(card.lines, Math.floor((end - start - headingHeight) / lineHeight));
      if (lines >= 0) {
        const height = headingHeight + lines * lineHeight;
        const top = Math.max(start, Math.min(cy - height / 2, end - height));
        const dx = Math.max(left - anchor.right, anchor.left - left - width, 0);
        const dy = Math.max(top - anchor.bottom, anchor.top - top - height, 0);
        const distance = Math.hypot(left + width / 2 - cx, top + height / 2 - cy);
        // Keep the preview near the logo, allowing one line's worth of
        // extra travel for each additional line of readable text.
        const score = Math.hypot(dx, dy) + distance * 0.2 + (card.lines - lines) * lineHeight;
        if (score < bestScore) {
          best = { left, top, lines };
          bestScore = score;
        }
      }
      start = Math.max(start, rect.bottom + gap);
      if (start >= frame.bottom) break;
    }
  }
  return best;
}

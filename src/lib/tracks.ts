export const TRACKS = ["Tech", "Marketing"] as const;
export type Track = (typeof TRACKS)[number];

// Finance was a third track until December 2026 and is now a Marketing focus.
// Rows written before 20261212230000_two_tracks.sql still say "Finance", so
// every read passes through here and the app is correct on either side of it.
export function normalizeTrack(value: unknown): Track | null {
  const raw = String(value ?? "").trim();
  if (raw === "Finance") return "Marketing";
  return raw === "Tech" || raw === "Marketing" ? raw : null;
}

export function normalizeTrackList(values: unknown): Track[] {
  if (!Array.isArray(values)) return [];
  const found = new Set(values.map(normalizeTrack));
  return TRACKS.filter((track) => found.has(track));
}

// Member divisions also hold "Other", which is not a track but must survive.
export function normalizeDivisions(values: unknown): string[] {
  if (!Array.isArray(values)) return [];
  return [...new Set(values.map((value) => normalizeTrack(value) ?? String(value ?? "").trim()).filter(Boolean))];
}

export function mergeTrackRecords<T>(records: unknown): Partial<Record<Track, T>> {
  if (!records || typeof records !== "object") return {};
  const source = records as Record<string, T>;
  const merged: Partial<Record<Track, T>> = {};
  if (source.Tech) merged.Tech = source.Tech;
  const marketing = source.Marketing ?? source.Finance;
  if (marketing) merged.Marketing = marketing;
  return merged;
}

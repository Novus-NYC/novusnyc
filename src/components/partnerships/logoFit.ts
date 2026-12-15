// Square wordmarks need extra room at the corners of the round badges.
const insetLogos = new Set(["brooklyn-chamber", "bayside-village-bid", "si-chamber", "chldc"]);

const wideLogos = new Set(["third-avenue-bid", "ldceny", "north-flatbush-bid", "forest-avenue-bid"]);

export function logoInset(id: string) {
  if (id === "sbrn") return 17;
  if (insetLogos.has(id)) return 15;
  if (wideLogos.has(id)) return 13;
  return 10;
}

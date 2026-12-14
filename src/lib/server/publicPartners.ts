import "server-only";

import { communityPartners, type CommunityPartner } from "@/data";
import { getSupabaseAdmin } from "@/lib/supabaseAdmin";

// Clean copies or official replacements for specific legacy uploads. Versioned uploads take precedence.
const curatedLogos = new Map(Object.entries({
  "c8993910-d72a-4791-9cbb-09d3d059c0f6/logo.png": "/partners/logos/staten-island-chamber.png",
  "-Om1eEEWoXCDEAYg21AM/logo.png": "/partners/logos/cypress-hills-ldc.png",
  "-Om5zAqCS-gIe4lSltRw/logo.png": "/partners/logos/bayside-village-bid.png",
  "-Om1cnHbsxQxix8lkjcJ/logo.jpg": "/partners/logos/park-slope-fifth-avenue-bid.png",
  "-OmN3X7fQFqR8LsdMnxt/logo.png": "/partners/logos/greater-jamaica-development.png",
  "-Om2CHuK7JI4w7uovQ0W/logo.png": "/partners/logos/third-avenue-bid.svg",
  "-Om1I1BjyuSbGPK8_d9W/logo.png": "/partners/logos/forest-avenue-bid.jpg",
  "af07cbd0-0425-4890-afa1-1b46430aee09/logo.png": "/partners/logos/bronx-chamber.jpg",
  "-Om5zOijFXtFAuEARPSW/logo.png": "/partners/logos/north-flatbush-bid.png",
  "d3f19871-92ed-48f1-9eb7-383138f142fb/logo.png": "/partners/logos/cypress-hills-fulton-bid.png",
  "36016595-f920-45dc-8881-384b68960c70/logo.png": "/partners/logos/queens-economic-development.png",
  "bf033383-71a6-4af2-b222-3cfdb17a0bb3/logo.png": "/partners/logos/siboc.png"
}));

function normalizeName(value: string): string {
  return value.toLowerCase().replace(/&/g, "and").replace(/\([^)]*\)/g, "").replace(/[^a-z0-9]+/g, " ").trim();
}

/**
 * The editorial list controls public order and links. Logo URLs come from the
 * partner record so an owner update in /members/orgs changes every public use.
 */
export async function getPublicCommunityPartners(): Promise<CommunityPartner[]> {
  try {
    const { data, error } = await getSupabaseAdmin().from("bids").select("name, logo_url");
    if (error) throw error;
    const logos = new Map<string, string>();
    for (const row of data ?? []) {
      const name = typeof row.name === "string" ? row.name : "";
      const url = typeof row.logo_url === "string" ? row.logo_url.trim() : "";
      if (name && url) {
        const path = url.split("/storage/v1/object/public/partner-logos/")[1];
        logos.set(normalizeName(name), curatedLogos.get(path) ?? url);
      }
    }
    return communityPartners.map((partner) => ({
      ...partner,
      logo: logos.get(normalizeName(partner.name)) || partner.logo,
    }));
  } catch {
    // Keep the public site available if Supabase has a transient read failure.
    return communityPartners;
  }
}

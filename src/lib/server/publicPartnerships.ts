import "server-only";

import { getPublicCommunityPartners } from "./publicPartners";
import { visiblePartnerships, type PublicPartnership } from "@/data/partnerships";

function normalizeName(value: string): string {
  return value.toLowerCase().replace(/&/g, "and").replace(/\([^)]*\)/g, "").replace(/[^a-z0-9]+/g, " ").trim();
}

export async function getPublicPartnerships(): Promise<PublicPartnership[]> {
  const partners = await getPublicCommunityPartners();
  const logos = new Map(partners.map(p => [normalizeName(p.name), p.logo]));

  return visiblePartnerships.map((partner) => {
    const { heldFacts: _heldFacts, testimonial, hidden: _hidden, ...rest } = partner;
    return {
      ...rest,
      logo: logos.get(normalizeName(partner.name)),
      testimonial: testimonial?.approved && testimonial.quote
        ? { quote: testimonial.quote, name: testimonial.name, business: testimonial.business }
        : undefined,
    };
  });
}

import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { cache, Suspense } from "react";
import AnimatedSection from "@/components/AnimatedSection";
import HomeStats from "@/components/HomeStats";
import HeroSection from "@/components/HeroSection";
import HomeScrollBridge from "@/components/HomeScrollBridge";
import HomeNetworkSection from "@/components/HomeNetworkSection";
import { MapPinIcon } from "@/components/Icons";
import { currentProjects as fallbackCurrentProjects, type CommunityPartner } from "@/data";
import { getPublicShowcaseCards } from "@/lib/server/publicShowcase";
import { getPublicStatSnapshot, PUBLISHED_IMPACT_TOTALS } from "@/lib/server/publicStats";
import { getPublicCommunityPartners } from "@/lib/server/publicPartners";


export async function generateMetadata(): Promise<Metadata> {
  return {
    title: { absolute: "Novus NYC | Free Consulting for NYC Small Businesses" },
    description:
      `Digital equity is economic equity. Novus connects student teams with New York City small businesses to provide free support in technology, marketing, finance, operations, websites, SEO, social media, and grant development. ${PUBLISHED_IMPACT_TOTALS.students} students, ${PUBLISHED_IMPACT_TOTALS.businesses} businesses served.`,
    openGraph: {
      title: "Novus NYC",
      description: "Digital equity is economic equity. Student teams providing free consulting support for New York City small businesses.",
      images: ["/api/og"],
    },
  };
}

const SHOWCASE_COLOR_CLASS: Record<string, string> = {
  "blue-soft": "bg-violet-200",
  "blue-mid": "bg-violet-300",
  "blue-deep": "bg-violet-400",
  "lime-soft": "bg-orange-200",
  "lime-mid": "bg-orange-300",
  "lime-deep": "bg-orange-400",
  "amber-soft": "bg-amber-200",
  "amber-mid": "bg-amber-300",
  "amber-deep": "bg-amber-400",
  "pink-soft": "bg-fuchsia-200",
  "pink-mid": "bg-fuchsia-300",
  "pink-deep": "bg-fuchsia-400",
  "purple-mid": "bg-purple-300",
  "red-soft": "bg-rose-200",
  "red-mid": "bg-rose-300",
  "red-deep": "bg-rose-400",
  // Safety mapping for older entries.
  green: "bg-orange-300",
  blue: "bg-violet-300",
  orange: "bg-rose-300",
  amber: "bg-amber-300",
  pink: "bg-fuchsia-300",
  purple: "bg-purple-300",
  "green-soft": "bg-orange-200",
  "green-mid": "bg-orange-300",
  "green-deep": "bg-orange-400",
};

type HomeProject = {
  name: string;
  type: string;
  neighborhood: string;
  services: string[];
  status: "Ongoing" | "Upcoming" | "Completed";
  colorClass: string;
  url?: string;
  imageUrl?: string;
  desc?: string;
  quote?: string;
};

const FLAGSHIP_PARTNER_ORDER = [
  "NYC Small Business Services",
  "NYC Small Business Resource Network",
  "Queens Chamber of Commerce",
  "Brooklyn Chamber of Commerce",
  "Manhattan Chamber of Commerce",
] as const;

const FLAGSHIP_PARTNER_NAMES = new Set<string>(FLAGSHIP_PARTNER_ORDER);

function getPartnerLogoClass(partner: CommunityPartner, baseClass: string): string {
  if (partner.name === "NYC Small Business Services") {
    return `${baseClass} scale-[1.42]`;
  }
  return baseClass;
}

const getHomeProjects = cache(async (): Promise<HomeProject[]> => {
  const publicShowcase = await getPublicShowcaseCards();
  const featuredHomeCards = publicShowcase
    .filter((card) => card.featuredOnHome && !["Petite Dumpling", "Clay and Kiln", "Clay & Kiln"].includes(card.name))
    .sort((a, b) => (a.homeSortIndex ?? Number.MAX_SAFE_INTEGER) - (b.homeSortIndex ?? Number.MAX_SAFE_INTEGER)
      || a.name.localeCompare(b.name));

  const homeProjects = featuredHomeCards.length > 0
    ? featuredHomeCards.map((card) => ({
      name: card.name,
      type: card.type,
      neighborhood: card.neighborhood,
      services: card.services,
      status: card.status,
      colorClass: SHOWCASE_COLOR_CLASS[card.color] ?? "bg-violet-300",
      url: card.url,
      imageUrl: card.imageUrl,
      desc: card.desc,
      quote: undefined as string | undefined,
    }))
    : (publicShowcase.length === 0
      ? fallbackCurrentProjects.slice(0, 6).map((project) => ({
      name: project.name,
      type: "Digital & Tech",
      neighborhood: project.neighborhood,
      services: project.services,
      status: "Ongoing" as const,
      colorClass: project.color,
      url: project.url,
      imageUrl: undefined as string | undefined,
      desc: project.desc,
      quote: project.quote,
      }))
      : []);

  return homeProjects;
});

function CurrentProjectsFallback() {
  return (
    <section className="home-depth-section home-showcase-depth py-20 bg-n-bg">
      <div className="max-w-7xl mx-auto px-5 md:px-8">
        <AnimatedSection className="mb-10 flex items-end justify-between flex-wrap gap-4">
          <div>
            <h2 className="font-display font-bold text-n-ink text-3xl md:text-5xl">Selected <em className="editorial-accent">projects</em></h2>
          </div>
          <Link href="/showcase" className="font-body text-sm font-semibold text-n-ink hover:underline">
            See all work →
          </Link>
        </AnimatedSection>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3" role="status" aria-label="Loading featured projects">
          {[0, 1, 2].map((item) => (
            <div key={item} className="overflow-hidden rounded-xl border border-n-border bg-white p-5">
              <div className="mb-5 h-32 animate-pulse rounded-lg bg-n-orange/10" />
              <div className="mb-3 h-3 w-20 animate-pulse rounded-full bg-n-border" />
              <div className="mb-2 h-5 w-3/4 animate-pulse rounded-full bg-n-border" />
              <div className="h-3 w-1/2 animate-pulse rounded-full bg-n-border" />
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

function HomeScrollProgress() {
  return (
    <div aria-hidden="true" className="home-scroll-rail">
      <span className="home-scroll-rail-label">NYC / IN MOTION</span>
      <span className="home-scroll-rail-track">
        <span className="home-scroll-rail-fill" />
      </span>
    </div>
  );
}

function ProjectSpread({ projects }: { projects: HomeProject[] }) {
  return (
    <div className="project-spread grid gap-6 md:grid-cols-[1.85fr_1fr]">
      {projects.slice(0, 3).map((project, index) => {
        const content = (
          <>
            <div className={`relative grow overflow-hidden rounded-xl ${project.colorClass}`}>
              {project.imageUrl ? (
                <Image src={project.imageUrl} alt="" fill
                  sizes={index ? "(min-width: 768px) 34vw, 100vw" : "(min-width: 768px) 64vw, 100vw"}
                  className="object-cover object-top motion-safe:transition-transform motion-safe:duration-700 group-hover:scale-[1.035] group-focus-visible:scale-[1.035]" />
              ) : <p className="p-6 font-body text-n-ink">{project.desc || project.type}</p>}
            </div>
            <div className="flex items-center justify-between gap-3 pt-3">
              <h3 className={`font-display font-bold text-n-ink ${index ? "text-xl" : "text-2xl lg:text-3xl"}`}>{project.name}</h3>
              {project.url && <span aria-hidden="true" className="text-xl">↗</span>}
            </div>
            <p className="flex items-center gap-1.5 text-sm text-n-muted"><MapPinIcon className="h-4 w-4" />{project.neighborhood}</p>
          </>
        );
        const style = "group flex min-w-0 flex-col " + (index ? "" : "md:row-span-2");
        return project.url ? (
          <a key={project.name} className={style} href={project.url} target="_blank" rel="noopener noreferrer">{content}</a>
        ) : <article key={project.name} className={style}>{content}</article>;
      })}
    </div>
  );
}

async function CurrentProjectsSection() {
  const homeProjects = await getHomeProjects();

  return (
    <section className="home-depth-section home-showcase-depth py-20 bg-n-bg">
      <div className="max-w-7xl mx-auto px-5 md:px-8">
        <AnimatedSection className="mb-10 flex items-end justify-between flex-wrap gap-4">
          <div>
            <h2 className="font-display font-bold text-n-ink text-3xl md:text-5xl">Selected <em className="editorial-accent">projects</em></h2>
          </div>
          <Link href="/showcase" className="font-body text-sm font-semibold text-n-ink hover:underline">
            See all work →
          </Link>
        </AnimatedSection>
        {homeProjects.length > 0 ? (
          <ProjectSpread projects={homeProjects} />
        ) : (
          <div className="border border-n-border rounded-xl bg-white px-6 py-8 text-center">
            <p className="font-display text-lg font-bold text-n-ink">New work is on the way.</p>
            <p className="mx-auto mt-2 max-w-md font-body text-sm leading-relaxed text-n-muted">Our teams are preparing the next set of project stories. Explore the full body of work while we update this selection.</p>
            <Link href="/showcase" className="mt-4 inline-flex font-body text-sm font-semibold text-n-ink hover:underline">Explore our work →</Link>
          </div>
        )}
      </div>
    </section>
  );
}

async function LiveHomeStats() {
  const { effectiveValues } = await getPublicStatSnapshot();
  const liveHomeStats = [
    { value: effectiveValues.homeStudentMembers, label: "Student Members" },
    { value: effectiveValues.homeBusinessesSupported, label: "Businesses Supported", href: "/showcase" },
    { value: effectiveValues.communityOrganizations, label: "Community Partners", href: "/partners" },
    { value: effectiveValues.homeSchoolsRepresented, label: "Schools Represented" },
  ];

  return <HomeStats stats={liveHomeStats} />;
}

function FlagshipPartnerCard({
  partner,
  className = "",
  isDuplicate = false,
}: {
  partner: CommunityPartner;
  className?: string;
  isDuplicate?: boolean;
}) {
  return (
    <a
      href={partner.website}
      target="_blank"
      rel="noreferrer"
      aria-label={isDuplicate || !partner.website ? undefined : `Visit ${partner.name} website`}
      aria-hidden={isDuplicate || undefined}
      tabIndex={isDuplicate ? -1 : undefined}
      className={`bg-white border-2 border-n-orange/35 rounded-xl px-5 py-5 min-h-[164px] flex flex-col items-center justify-center text-center no-underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-n-orange/50 focus-visible:ring-offset-2 ${className}`}
    >
      <div className="relative w-full h-[78px] mb-4">
        <Image
          src={partner.logo}
          alt={isDuplicate ? "" : `${partner.name} logo`}
          fill
          sizes="(max-width: 640px) 45vw, 180px"
          className={getPartnerLogoClass(partner, "object-contain p-1")}
        />
      </div>
      <p className="font-body text-[9px] uppercase tracking-widest text-n-orange font-bold mb-1">
        Flagship partner
      </p>
      <h3 className="font-display font-bold text-n-ink text-sm leading-tight">
        {partner.name}
      </h3>
    </a>
  );
}

function PartnerLogoCard({
  partner,
  important,
  accent,
  tabIndex,
  isDuplicate = false,
}: {
  partner: CommunityPartner;
  important: boolean;
  accent: "purple" | "yellow";
  tabIndex?: number;
  isDuplicate?: boolean;
}) {
  const borderClass = accent === "purple" ? "border-n-purple/35" : "border-n-yellow/60";

  return (
    <a
      href={partner.website}
      target="_blank"
      rel="noreferrer"
      tabIndex={tabIndex}
      aria-hidden={isDuplicate || undefined}
      aria-label={partner.website ? `Visit ${partner.name} website` : undefined}
      className={`partner-logo-card partner-logo-card--${accent} shrink-0 bg-white border-2 flex flex-col items-center justify-between text-center no-underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-n-orange/50 focus-visible:ring-offset-2 ${
        important
          ? `w-[230px] h-[168px] rounded-xl ${borderClass} px-4 py-5`
          : `w-[230px] h-[168px] rounded-lg ${borderClass} px-4 py-5`
      }`}
    >
      <div className="relative w-full h-[72px] shrink-0">
        <Image
          src={partner.logo}
          alt={isDuplicate ? "" : `${partner.name} logo`}
          fill
          sizes="190px"
          className={getPartnerLogoClass(partner, "object-contain partner-logo-image p-1")}
        />
      </div>
      <div className="min-w-0 w-full">
        {important && (
          <p className="font-body text-[9px] uppercase tracking-widest text-n-orange font-bold mb-1">
            Key partner
          </p>
        )}
        <p className="font-display font-bold text-n-ink leading-tight text-xs partner-logo-label">
          {partner.name}
        </p>
      </div>
    </a>
  );
}

function PartnerMarquee({
  partners,
  important = false,
  reverse = false,
  accent,
}: {
  partners: CommunityPartner[];
  important?: boolean;
  reverse?: boolean;
  accent: "purple" | "yellow";
}) {
  return (
    <div className="partner-marquee -mx-5 overflow-hidden py-1 md:-mx-8">
      <div className={`partner-marquee-track flex gap-3 md:gap-4 ${reverse ? "partner-marquee-track-reverse" : ""}`}>
        {[0, 1].map((copy) => (
          <div key={copy} className="flex gap-3 md:gap-4" aria-hidden={copy === 1}>
            {partners.map((partner) => (
              <PartnerLogoCard
                key={`${copy}-${partner.name}`}
                partner={partner}
                important={important}
                accent={accent}
                tabIndex={copy === 1 ? -1 : undefined}
                isDuplicate={copy === 1}
              />
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}

// Mobile-only. Five full-width cards stacked vertically pushed the scrolling
// partner rows most of a screen further down, so on narrow viewports the same
// cards ride a marquee instead. Runs rightward because the two rows beneath it
// run left then right, and a shared direction reads as one sliding mass.
function FlagshipPartnerMarquee({ partners }: { partners: CommunityPartner[] }) {
  return (
    <div className="partner-marquee -mx-5 overflow-hidden py-1 sm:hidden">
      <div className="partner-marquee-track partner-marquee-track-reverse partner-marquee-track-flagship flex gap-3">
        {[0, 1].map((copy) => (
          <div key={copy} className="flex gap-3" aria-hidden={copy === 1}>
            {partners.map((partner) => (
              <FlagshipPartnerCard
                key={`${copy}-${partner.name}`}
                partner={partner}
                className="w-[240px] shrink-0"
                isDuplicate={copy === 1}
              />
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}

async function CommunityPartnersSection() {
  const partners = await getPublicCommunityPartners();
  const partnerByName = new Map(partners.map((partner) => [partner.name, partner]));
  const flagshipPartners = FLAGSHIP_PARTNER_ORDER
    .map((name) => partnerByName.get(name))
    .filter((partner): partner is CommunityPartner => Boolean(partner));
  const scrollingPartners = partners.filter((partner) => !FLAGSHIP_PARTNER_NAMES.has(partner.name));
  const importantPartners = scrollingPartners.filter((partner) => partner.important);
  const neighborhoodPartners = scrollingPartners.filter((partner) => !partner.important);

  return (
    <section className="home-depth-section home-partners-depth py-16 md:py-20 bg-white overflow-hidden">
      <div className="max-w-7xl mx-auto px-5 md:px-8">
        <div className="mb-8 md:mb-10 flex flex-col md:flex-row md:items-end md:justify-between gap-5">
          <div>
            <p className="font-body text-xs uppercase tracking-[0.22em] text-n-orange font-bold mb-3">
              Community partners
            </p>
            <h2 className="font-display font-bold text-n-ink text-3xl md:text-5xl max-w-3xl leading-tight">
              Working with the organizations trusted by NYC small businesses.
            </h2>
          </div>
          <div className="max-w-md">
            <p className="font-body text-n-muted text-sm md:text-base leading-relaxed">
              Chambers, BIDs, local development corporations, and merchant groups connect Novus teams directly with the businesses that need support.
            </p>
            <Link
              href="/partners"
              className="mt-3 inline-flex items-center font-display text-sm font-bold text-n-orange-ink underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-n-orange/50"
            >
              See what each partnership involves
              <span aria-hidden="true" className="ml-1.5">→</span>
            </Link>
          </div>
        </div>
        <div>
          <div className="relative isolate">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -inset-x-16 top-12 bottom-0 z-0 bg-[radial-gradient(ellipse_at_center,rgba(35,31,36,0.08)_0%,rgba(35,31,36,0.035)_40%,transparent_72%)] blur-2xl"
            />
            <div className="relative z-10 space-y-2 md:space-y-3">
              <FlagshipPartnerMarquee partners={flagshipPartners} />
              <div className="hidden gap-3 py-1 sm:grid sm:grid-cols-2 md:gap-4 lg:grid-cols-5">
                {flagshipPartners.map((partner, index) => (
                  <AnimatedSection
                    key={partner.name}
                    delay={index * 0.055}
                    duration={0.32}
                    // An odd count leaves the last card alone on the bottom row of
                    // the two-column band, hugging the left edge as if a sibling
                    // failed to load. Span both columns and centre it at exactly
                    // one column's width so it still matches the cards above.
                    className={
                      flagshipPartners.length % 2 === 1 && index === flagshipPartners.length - 1
                        ? "sm:col-span-2 sm:mx-auto sm:w-[calc(50%-0.375rem)] md:w-[calc(50%-0.5rem)] lg:col-span-1 lg:mx-0 lg:w-auto"
                        : undefined
                    }
                  >
                    <FlagshipPartnerCard partner={partner} />
                  </AnimatedSection>
                ))}
              </div>
              <AnimatedSection delay={0.3} duration={0.32}>
                <PartnerMarquee partners={importantPartners} important accent="purple" />
              </AnimatedSection>
              <AnimatedSection delay={0.37} duration={0.32}>
                <PartnerMarquee partners={neighborhoodPartners} reverse accent="yellow" />
              </AnimatedSection>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

async function TrackArtwork({ tech }: { tech: boolean }) {
  const site = tech ? (await getHomeProjects()).find(project => project.imageUrl) : null;
  return (
    <div aria-hidden="true" className={`relative aspect-[16/10] overflow-hidden ${tech ? "bg-[#d9cce0]" : "bg-[#f6c69e]"}`}>
      {tech ? (
        <div className="absolute inset-x-[9%] top-[14%] bottom-[-5%] overflow-hidden rounded-t-xl bg-white shadow-xl motion-safe:transition-transform motion-safe:duration-500 group-hover:-translate-y-1">
          <div className="flex h-[10%] items-center gap-1 px-3">
            {["#eb957b", "#e9ce74", "#91b987"].map(color => <span key={color} className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: color }} />)}
          </div>
          <div className="relative h-[90%]">
            <Image fill src={site?.imageUrl || "/soho-streetscape.webp"} alt="" sizes="(min-width: 768px) 410px, 85vw" className="object-cover object-top" />
            <div className="absolute inset-0 flex flex-col items-start justify-center gap-3 bg-gradient-to-r from-black/80 to-transparent px-[8%] text-white">
              <span className="font-serif text-2xl italic sm:text-3xl">{site?.name || "Local eats"}</span>
              <span className="rounded-full bg-white px-3 py-1 text-[10px] font-bold text-n-ink">Explore →</span>
            </div>
          </div>
        </div>
      ) : (
        <>
          <div className="absolute left-[18%] top-[18%] aspect-square w-[44%] -rotate-12 border-[6px] border-white shadow-lg">
            <Image fill src="/soho-streetscape.webp" alt="" sizes="240px" className="object-cover" />
          </div>
          <div className="absolute right-[18%] top-[10%] w-[44%] rotate-[8deg] rounded-lg bg-white p-[1.5%] shadow-xl motion-safe:transition-transform motion-safe:duration-500 group-hover:rotate-[5deg]">
            <div className="relative aspect-square">
              <Image fill src="/petite-dumpling-storefront.jpg" alt="" sizes="240px" className="object-cover" />
            </div>
            <svg className="mt-[4%] w-full" viewBox="0 0 180 18" stroke="#302936" fill="none" strokeWidth="1.5" strokeLinejoin="round">
              <path d="M9 16 2 9C-2 3 5-1 9 4C13-1 20 3 16 9Z" fill="#ed9777" stroke="none" />
              <path d="M26 12a7 7 0 1 1 4 3l-5 1Z M46 6l15-4-5 14-3-6Z M53 10l8-8 M165 2h11v14l-5.5-4-5.5 4Z" />
            </svg>
          </div>
        </>
      )}
    </div>
  );
}

export default async function Home() {

  return (
    <div className="home-scroll-story">
      <div aria-hidden="true" className="home-scroll-backdrop" />
      <HomeScrollProgress />
      <HeroSection>
        <section id="impact" aria-label="Novus impact at a glance" data-home-dark-end="true" className="relative pb-6 pt-10 sm:pb-8 sm:pt-12 z-20">
          <LiveHomeStats />
        </section>
      </HeroSection>

      <HomeScrollBridge
        index={0}
        eyebrow="THE RIGHT CONNECTIONS"
        title="A citywide network of local partnerships."
        detail="Novus works with neighborhood organizations that know the businesses they serve and help us connect with owners who could use support."
        film="crossing"
      />

      <Suspense fallback={<div className="h-72 bg-white" />}>
        <CommunityPartnersSection />
      </Suspense>

      <HomeScrollBridge
        index={1}
        eyebrow="SUPPORT WITH A PURPOSE"
        title="Behind every storefront"
        detail="Our students help local owners put menus online, take bookings and make opening hours easy to find."
        film="cafe"
      />

      <Suspense fallback={<CurrentProjectsFallback />}>
        <CurrentProjectsSection />
      </Suspense>

      <HomeScrollBridge
        index={2}
        eyebrow="FIND YOUR PLACE"
        title="Work with local businesses."
        detail="Join Tech or Marketing to build websites, create social content, or write grant proposals."
        imageSrc="/student-collaboration-wide.webp"
      />

      {/* ── STUDENT TRACKS ─────────────────────────────────────── */}
      <section className="home-depth-section home-tracks-depth py-16 bg-white">
        <div className="max-w-5xl mx-auto px-5 md:px-8">
          <AnimatedSection className="mb-8">
            <h2 className="font-display font-bold text-n-ink text-3xl md:text-4xl">Choose your <em className="editorial-accent">track</em></h2>
            <p className="font-body text-n-muted mt-3 max-w-xl">
              Explore Tech and Marketing to find the work that fits your skills and interests.
            </p>
          </AnimatedSection>
          <AnimatedSection>
            <div className="grid gap-6 md:grid-cols-2">
              {[
                { name: "Tech", detail: "Build websites, mobile menus and booking forms for local businesses." },
                { name: "Marketing", detail: "Create social content, reach business owners, write grants or recruit students." },
              ].map(({ name, detail }) => (
                <Link key={name} href={`/join#${name.toLowerCase()}`} className="group overflow-hidden rounded-2xl bg-[#252127] text-white">
                  <TrackArtwork tech={name === "Tech"} />
                  <div className="p-6 md:p-8">
                    <h3 className="flex justify-between font-display text-3xl font-bold">{name}<span className="text-[#f6b78d]" aria-hidden="true">→</span></h3>
                    <p className="mt-3 font-body leading-relaxed text-white/85">{detail}</p>
                  </div>
                </Link>
              ))}
            </div>
          </AnimatedSection>
        </div>
      </section>

      <HomeNetworkSection />

    </div>
  );
}

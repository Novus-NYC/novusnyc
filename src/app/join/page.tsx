import RestaurantPreview from "./RestaurantPreview";
import Image from "next/image";
import type { Metadata } from "next";
import AnimatedSection from "@/components/AnimatedSection";
import ApplicationJourney from "@/components/ApplicationJourney";
import BrandTexture from "@/components/BrandTexture";
import FaqAccordion from "@/components/FaqAccordion";
import PageHeroContent from "@/components/PageHeroContent";
import BackgroundFilm from "@/components/BackgroundFilm";
import SectionProgressNav from "@/components/SectionProgressNav";
import { CodeIcon, InstagramIcon, MegaphoneIcon } from "@/components/Icons";
import TracksParallax from "@/components/TracksParallax";
import { joinFaqs, marqueeSchools, MARKETING_SUBTRACKS, MARKETING_TRACK, TRACK_NAMES } from "@/data";

export const metadata: Metadata = {
  title: "Volunteer and Internship Opportunities for NYC Students",
  description:
    "Novus is run entirely by high school and college students. Build websites, create social posts, and write grant proposals for NYC small businesses.",
  openGraph: {
    title: "Volunteer and Internship Opportunities for NYC Students | Novus NYC",
    description: "Join high school and college students building websites, creating social posts, and writing grant proposals for NYC small businesses.",
    images: ["/api/og"],
  },
};

const exampleTeam = [
  {
    role: "Project Lead",
    task: "Confirm the price, order deadline and pickup times with the baker. Share both drafts with the owner and bring feedback to the team before anything goes live.",
  },
  {
    role: "Content Writer",
    task: "Plan the week’s posts with the Designer, write the copy and choose when to publish. Schedule the announcement for Wednesday evening and a Friday morning Story to catch last-minute orders before noon.",
  },
  {
    role: "Designer",
    task: "Choose photos with the Content Writer and lay out the announcement. For Friday’s Story, make the noon deadline easy to spot and leave room for the order link.",
  },
];

const technologyTeam = [
  {
    role: "Product Manager",
    task: "Meet with the restaurant owner to understand their needs, establish project requirements, and coordinate development. Review progress with the team and gather feedback from the owner before launch.",
  },
  {
    role: "Frontend Engineer",
    task: "Translate the team’s ideas into a responsive website. Build the interactive menu, design the catering inquiry experience, and ensure the website works seamlessly across desktop and mobile devices.",
  },
  {
    role: "Backend Engineer",
    task: "Build the systems behind the website. Handle catering form submissions, organize menu data, and develop an interface that allows the restaurant owner to update menu items and prices without editing code.",
  },
];

function ProjectExample({ id, track, title, description, roles, children }: {
  id: string;
  track: string;
  title: string;
  description: string;
  roles: typeof exampleTeam;
  children: React.ReactNode;
}) {
  return (
    <section id={id} className={`relative isolate overflow-hidden py-14 student-team ${id === "team" ? "bg-n-purple/10" : "bg-[#fff9ef]"}`}>
      <div className="mx-auto max-w-5xl px-5 md:px-8">
        <p className="mb-3 font-body text-xs font-bold uppercase tracking-widest text-n-purple-dark">{track} · Example project</p>
        <h2 className="page-section-heading text-n-ink">{title}</h2>
        <p className="mt-3 max-w-2xl font-body leading-relaxed text-n-muted">
          {description}
        </p>
        <div className="mt-8 grid items-center gap-8 md:grid-cols-[2fr_3fr] md:gap-14">
          {children}
          <dl className="divide-y divide-n-purple/40">
            {roles.map(({ role, task }) => (
              <div key={role} className="py-5 first:pt-0 last:pb-0">
                <dt className="font-display text-lg font-bold text-n-ink">{role}</dt>
                <dd className="mt-1 font-body leading-relaxed text-n-muted">{task}</dd>
              </div>
            ))}
          </dl>
        </div>
      </div>
    </section>
  );
}

export const revalidate = 3600;

const JOIN_FAQ_CATEGORIES = [
  { title: "Getting started", items: joinFaqs.slice(0, 6) },
  { title: "Tracks and projects", items: joinFaqs.slice(6, 11) },
  { title: "Experience and growth", items: joinFaqs.slice(11) },
];

export default async function Join() {
  const faqSchema = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: joinFaqs.map((f) => ({
      "@type": "Question",
      name: f.q,
      acceptedAnswer: {
        "@type": "Answer",
        text: f.a,
      },
    })),
  };

  return (
    <>
      <SectionProgressNav accent="purple" sections={[
        { id: "tracks", label: "Tracks" },
        { id: "restaurant", label: "Restaurant example" },
        { id: "team", label: "Bakery example" },
        { id: "journey", label: "Your journey" },
        { id: "faq", label: "FAQ" },
      ]} />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema) }}
      />

      {/* ── HERO + MARQUEE ─────────────────────────────────── */}
      <section className="public-initial-viewport relative isolate flex min-h-[100svh] flex-col overflow-hidden bg-n-dark pt-32" data-home-dark-end="true">
        <BackgroundFilm name="campus" priority />
        <div className="relative mx-auto flex w-full max-w-7xl flex-1 items-center px-5 pb-16 md:px-8">
          <PageHeroContent
            eyebrow="For students"
            title={<>Help <span className="editorial-accent text-[#e2c6de]">small businesses</span> in your community.</>}
            description="Volunteer with other high school and college students to build websites, create social posts, write grants, or introduce other students to Novus."
            primaryAction={{ href: "/apply", label: "Start your application" }}
            secondaryAction={{ href: "#tracks", label: "Explore the tracks" }}
            accent="purple"
          />
        </div>
        {/* Marquee sits over footage, separated by a subtle top border */}
        <div className="relative border-t border-white/10 overflow-hidden py-3">
          <div className="marquee-track">
            {[...marqueeSchools, ...marqueeSchools].map((school, i) => (
              <span
                key={`${school}-${i}`}
                className="inline-flex items-center gap-4 font-body text-xs text-white/75 whitespace-nowrap px-2 select-none"
              >
                {school}
                <span className="w-1.5 h-1.5 rounded-full bg-n-purple opacity-80 flex-shrink-0" />
              </span>
            ))}
          </div>
        </div>
      </section>

      {/* ── TRACKS ─────────────────────────────────────────── */}
      <TracksParallax>
        <AnimatedSection className="mb-8">
          <h2 className="page-section-heading text-white">Choose your track</h2>
          <p className="font-body text-white/90 mt-3 max-w-xl">
            You can select either track or both on the application. If you select Marketing, choose one focus area below.
          </p>
        </AnimatedSection>
        <div className="space-y-5 font-body text-n-ink">
          <article id="tech" className="scroll-mt-28 overflow-hidden rounded-2xl bg-n-card">
            <h3 className="flex items-center gap-3 bg-n-purple/25 px-5 py-4 font-display text-xl font-bold sm:px-8">
              <CodeIcon className="h-6 w-6 shrink-0" />
              {TRACK_NAMES[0]}
            </h3>
            <div className="grid gap-2 px-5 py-6 sm:grid-cols-[32%_1fr] sm:gap-6 sm:px-8">
              <h4 className="font-display text-lg font-bold">Web Development</h4>
              <ul className="list-disc space-y-2 pl-5 leading-relaxed text-n-ink/80 marker:text-n-purple">
                <li>Build mobile-friendly websites with features like searchable menus and booking forms.</li>
                <li>Improve SEO with clear page titles and keep business hours and contact details consistent across the site and online listings.</li>
                <li>Test the site on phones and computers, launch it, and help the owner fix bugs and update content.</li>
              </ul>
            </div>
          </article>
          <article id="marketing" className="scroll-mt-28 overflow-hidden rounded-2xl bg-n-card">
            <h3 className="flex items-center gap-3 bg-n-orange/25 px-5 py-4 font-display text-xl font-bold sm:px-8">
              <MegaphoneIcon className="h-6 w-6 shrink-0" />
              {MARKETING_TRACK}
            </h3>
            <ul className="divide-y divide-n-border px-5 sm:px-8">
              {MARKETING_SUBTRACKS.map(({ title, desc }) => (
                <li key={title} className="grid gap-2 py-6 sm:grid-cols-[32%_1fr] sm:gap-6">
                  <h4 className="font-display text-lg font-bold">{title}</h4>
                  <p className="leading-relaxed text-n-ink/80">{desc}</p>
                </li>
              ))}
            </ul>
          </article>
        </div>
      </TracksParallax>

      <ProjectExample
        id="restaurant"
        track="Technology"
        title="A neighborhood restaurant goes online"
        description="A family-owned restaurant wants to make its menu accessible online and give customers a way to submit catering inquiries. The technology team works together to design, develop, and launch a website that the owner can easily maintain."
        roles={technologyTeam}
      >
        <RestaurantPreview />
      </ProjectExample>

      <ProjectExample
        id="team"
        track="Social Media"
        title="A bakery’s week on Instagram"
        description="A neighborhood bakery wants to sell more croissant boxes for Saturday pickup. The Content Writer and Designer create two posts together before orders close on Friday."
        roles={exampleTeam}
      >
        <figure className="mx-auto w-full max-w-sm overflow-hidden rounded-2xl border border-n-border bg-white font-body text-n-ink">
          <div className="flex items-center gap-2 px-4 py-3 text-sm">
            <InstagramIcon className="h-5 w-5" />
            <span className="font-semibold">Feed post</span>
            <span className="ml-auto text-n-muted">Wednesday · 6 PM</span>
          </div>
          <div className="relative isolate flex aspect-square items-end overflow-hidden p-5">
            <Image src="/bakery-croissants.jpg" alt="Fresh croissants cooling on a tray" fill sizes="(min-width: 768px) 360px, 90vw" className="-z-20 object-cover" />
            <div className="absolute inset-0 -z-10 bg-gradient-to-t from-[#291109]/95 via-transparent to-transparent" />
            <p className="font-serif text-4xl italic leading-none text-[#fff4dc]">Saturday’s<br />croissant box</p>
          </div>
          <figcaption className="px-4 py-4 text-sm leading-relaxed">
            Four butter croissants for $16. Order through the link in our bio by noon Friday and pick up your box Saturday from 8 to 11 AM.
          </figcaption>
        </figure>
      </ProjectExample>

      <ApplicationJourney />

      {/* ── FAQ ────────────────────────────────────────────── */}
      <section id="faq" className="relative isolate overflow-hidden py-14 bg-[#fffbea]">
        <BrandTexture tone="yellow" />
        <div className="relative z-10 max-w-3xl mx-auto px-5 md:px-8">
          <AnimatedSection className="mb-10">
            <h2 className="page-section-heading text-n-ink">Frequently Asked Questions</h2>
          </AnimatedSection>
          <AnimatedSection>
            <FaqAccordion categories={JOIN_FAQ_CATEGORIES} />
          </AnimatedSection>
        </div>
      </section>
    </>
  );
}

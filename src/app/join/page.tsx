import type { Metadata } from "next";
import AnimatedSection from "@/components/AnimatedSection";
import ApplicationJourney from "@/components/ApplicationJourney";
import BrandTexture from "@/components/BrandTexture";
import FaqAccordion from "@/components/FaqAccordion";
import PageHeroContent from "@/components/PageHeroContent";
import ParallaxHero from "@/components/ParallaxHero";
import SectionProgressNav from "@/components/SectionProgressNav";
import { CodeIcon, MegaphoneIcon } from "@/components/Icons";
import TracksParallax from "@/components/TracksParallax";
import { joinFaqs, marqueeSchools, MARKETING_SUBTRACKS, MARKETING_TRACK, TRACK_NAMES } from "@/data";
import cornellPhoto from "../../../public/cornell-campus-photo.jpg";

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
    task: "Ask the owner which pastries to feature, confirm prices, and send the draft back for approval.",
  },
  {
    role: "Designer",
    task: "Turn the bakery’s photos into a carousel with a clear menu and prices that are easy to read on a phone.",
  },
  {
    role: "Content Writer",
    task: "Write a caption that introduces the weekend specials and tells customers how and when to order.",
  },
];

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
        { id: "team", label: "Team example" },
        { id: "journey", label: "Your journey" },
        { id: "faq", label: "FAQ" },
      ]} />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema) }}
      />

      {/* ── HERO + MARQUEE ─────────────────────────────────── */}
      <ParallaxHero
        image={cornellPhoto}
        alt="Cornell University campus, one of the schools represented in Novus"
        className="relative flex min-h-[100svh] flex-col overflow-hidden pt-32"
        imageClassName="object-cover object-[54%_center] md:object-center"
        parallaxRange={[0, 290]}
      >
        <div className="relative mx-auto flex w-full max-w-7xl flex-1 items-center px-5 pb-16 md:px-8">
          <PageHeroContent
            eyebrow="For students"
            title={<>Help <span className="text-n-purple">small businesses</span> in your community.</>}
            description="Volunteer with other high school and college students to build websites, create social posts, write grants, or bring new businesses and students to Novus."
            primaryAction={{ href: "/apply", label: "Start your application" }}
            secondaryAction={{ href: "#tracks", label: "Explore the tracks" }}
            accent="purple"
          />
        </div>
        {/* Marquee sits over photo, separated by a subtle top border */}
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
      </ParallaxHero>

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
            <ul className="divide-y divide-n-border px-5 sm:px-8">
              {[
                ["Web development", "Build a responsive site in React or TypeScript. Turn a restaurant’s PDF menu into a page customers can read on a phone."],
                ["Forms and tools", "Connect a booking form to a database, check the details customers enter and route requests to the owner."],
                ["Search and accessibility", "Help customers find the business in local searches. Check that they can navigate the site with a keyboard and read it on a small screen."],
                ["Launch and maintenance", "Review changes with teammates on GitHub, deploy the site and fix issues the owner spots after launch."],
              ].map(([title, detail]) => (
                <li key={title} className="grid gap-2 py-6 sm:grid-cols-[32%_1fr] sm:gap-6">
                  <h4 className="font-display text-lg font-bold">{title}</h4>
                  <p className="leading-relaxed text-n-ink/80">{detail}</p>
                </li>
              ))}
            </ul>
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

      <section id="team" className="relative isolate overflow-hidden bg-n-purple/10 py-14 student-team">
        <BrandTexture tone="lavender" />
        <div className="relative z-10 mx-auto grid max-w-5xl gap-8 px-5 md:grid-cols-[2fr_3fr] md:gap-14 md:px-8">
          <div>
            <p className="mb-3 font-body text-xs font-bold uppercase tracking-widest text-n-purple-dark">Social Media · Example project</p>
            <h2 className="page-section-heading text-n-ink">One post, three roles</h2>
            <p className="mt-4 font-body leading-relaxed text-n-muted">
              A neighborhood bakery wants to promote its weekend specials on Instagram. Here’s how a student team could split the work.
            </p>
          </div>
          <dl className="divide-y divide-n-purple/40">
            {exampleTeam.map(({ role, task }) => (
              <div key={role} className="py-5 first:pt-0 last:pb-0">
                <dt className="font-display text-lg font-bold text-n-ink">{role}</dt>
                <dd className="mt-1 font-body leading-relaxed text-n-muted">{task}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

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

import BackgroundFilm from "@/components/BackgroundFilm";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import AnimatedSection from "@/components/AnimatedSection";
import CoreValuesBridge from "@/components/CoreValuesBridge";
import HistoryTimeline from "@/components/HistoryTimeline";
import LeadershipProfiles from "@/components/LeadershipProfiles";
import PageHeroContent from "@/components/PageHeroContent";
import SectionProgressNav from "@/components/SectionProgressNav";
import { aboutTimeline, aboutValues, teamMembers } from "@/data";
import { getPublicStatSnapshot } from "@/lib/server/publicStats";


export const metadata: Metadata = {
  title: "About Our Student-Run Nonprofit",
  description:
    "Novus NYC is a nonprofit corporation incorporated in New York State, run by students from Stuyvesant High School, Baruch College, Cornell University, Stony Brook University, and other schools. Learn about our history, values, and the team behind the work.",
  openGraph: {
    title: "About Novus NYC | Student-Run Nonprofit",
    description: "A student-run nonprofit built on the belief that digital equity is economic equity.",
    images: ["/api/og"],
  },
};

export default async function About() {
  const { effectiveValues } = await getPublicStatSnapshot();
  const impact = [
    { value: effectiveValues.aboutBusinesses, label: "Businesses supported", ink: "#a14721" },
    { value: effectiveValues.aboutWebsiteProjects, label: "Website projects", ink: "#784b75" },
    { value: effectiveValues.aboutMarketingProjects, label: "Marketing projects", ink: "#b95828" },
    { value: effectiveValues.communityOrganizations, label: "Community organizations", ink: "#67517e", href: "/partners" },
  ].map(stat => ({ ...stat, count: parseInt(stat.value.replace(/,/g, ""), 10) || 0 }));
  const rows = Math.max(1, ...impact.map(stat => Math.ceil(stat.count / 40)));

  return (
    <>
      <SectionProgressNav accent="orange" sections={[
        { id: "mission", label: "Mission" },
        { id: "impact", label: "Impact" },
        { id: "leadership", label: "Leadership" },
        { id: "history", label: "History" },
        { id: "values", label: "Core values" },
      ]} />
      {/* ── HERO ─────────────────────────────────────────────── */}
      <section className="public-initial-viewport relative isolate flex min-h-[100svh] items-center overflow-hidden bg-n-dark pt-32 pb-20" data-home-dark-end="true">
        <BackgroundFilm name="elevated" priority />
        <div className="page-photo-hero-overlay absolute inset-0" />
        <div className="relative mx-auto w-full max-w-7xl px-5 md:px-8">
          <PageHeroContent
            eyebrow="About Novus"
            title={<>Students doing work that <span className="editorial-accent text-n-orange">matters.</span></>}
            description="Novus connects high school and college students with real projects for NYC small businesses. Businesses get useful support; students build experience they can show."
            primaryAction={{ href: "/showcase", label: "See our work" }}
            secondaryAction={{ href: "#leadership", label: "Meet the team" }}
            accent="orange"
          />
        </div>
      </section>

      {/* ── MISSION ─────────────────────────────────────────── */}
      <section id="mission" className="public-surface public-surface-lavender py-16 bg-n-bg">
        <div className="mx-auto max-w-7xl px-5 md:px-8">
          <AnimatedSection>
            <div className="grid gap-10 lg:grid-cols-[minmax(0,0.92fr)_minmax(27rem,1.08fr)] lg:items-center lg:gap-16 xl:gap-24">
              <div className="max-w-3xl lg:max-w-[31rem]">
                <p className="font-body text-sm font-semibold text-n-orange uppercase tracking-widest mb-4">Our mission</p>
                <h2 className="font-display font-bold text-n-ink leading-tight" style={{ fontSize: "clamp(1.5rem, 3.35vw, 2.45rem)" }}>
                  “To close the digital and financial equity gap for small businesses by connecting them with the next generation of tech, finance, and marketing talent.”
                </h2>
                <p className="mt-7 max-w-2xl font-body text-base leading-relaxed text-n-muted">
                  Students build websites, marketing materials, grant applications, and operational tools that neighborhood businesses can put to use. Along the way, they gain practical client experience and learn to take responsibility for work they can explain with confidence. Novus means “new”: a new resource for businesses and a first opportunity for students to contribute work that matters to a client.
                </p>
              </div>

              <div className="grid grid-cols-12 items-center pb-5 sm:pb-8 lg:pb-10">
                <figure className="relative z-10 col-[1/span_7] row-start-1 w-full -rotate-[3deg] rounded-[1.15rem] bg-white ring-4 ring-white outline outline-1 outline-offset-4 outline-n-border/70 shadow-[0_24px_65px_rgba(42,35,43,0.18)] sm:col-[1/span_6] lg:col-[1/span_7] lg:max-w-[19rem] lg:-rotate-[4deg] xl:max-w-[21rem]">
                  <Image
                    src="/novus1.jpg"
                    alt="Two Novus students with a local restaurant owner"
                    width={640}
                    height={800}
                    sizes="(max-width: 639px) 60vw, (max-width: 1023px) 45vw, 19rem"
                    className="aspect-[4/5] w-full rounded-[1.15rem] object-cover"
                  />
                </figure>

                <figure className="relative z-20 col-[6/span_7] row-start-1 mt-56 w-full rotate-[2.5deg] rounded-[1.15rem] bg-white ring-4 ring-white outline outline-1 outline-offset-4 outline-n-border/70 shadow-[0_28px_70px_rgba(42,35,43,0.22)] sm:col-[6/span_7] sm:mt-72 lg:col-[6/span_7] lg:mt-28 lg:max-w-[25rem] lg:rotate-[3deg] xl:max-w-[28rem]">
                  <Image
                    src="/novus2.jpeg"
                    alt="Three Novus students with a community partner at a neighborhood event"
                    width={1280}
                    height={853}
                    sizes="(max-width: 639px) 70vw, (max-width: 1023px) 52vw, 25rem"
                    className="aspect-[3/2] w-full rounded-[1.15rem] object-cover"
                  />
                </figure>
              </div>
            </div>
          </AnimatedSection>
        </div>
      </section>

      {/* ── IMPACT NUMBERS ───────────────────────────────────── */}
      <section id="impact" className="bg-[#fff9f1] py-16">
        <div className="mx-auto max-w-7xl px-5 md:px-8">
          <h2 className="page-section-heading text-n-ink">Novus in numbers</h2>
          <div className="mt-10 grid grid-cols-2 gap-x-6 gap-y-10 lg:grid-cols-4">
            {impact.map(({ value, label, ink, href, count }, i) => {
              const top = (rows - Math.floor(count / 40)) * 5;
              return (
                <div key={label}>
                  <div className="font-display text-4xl font-bold tracking-tight md:text-5xl" style={{ color: ink }}>{value}</div>
                  <div className="mt-2 min-h-12 font-body text-sm font-semibold text-n-ink">
                    {href ? <Link href={href} className="hover:underline">{label} →</Link> : label}
                  </div>
                  <AnimatedSection delay={i * 0.09} direction="none" duration={0.7}>
                    <svg viewBox={`0 0 200 ${rows*5}`} aria-hidden="true" className="w-full">
                      <defs>
                        <pattern id={`dots-${i}`} width="5" height="5" patternUnits="userSpaceOnUse">
                          <circle cx="2.5" cy="2.5" r="1.7" fill="white" />
                        </pattern>
                        <mask id={`matrix-${i}`}>
                          <rect width="100%" height="100%" fill={`url(#dots-${i})`} />
                        </mask>
                      </defs>
                      <g mask={`url(#matrix-${i})`}>
                        <rect width="100%" height="100%" fill="#e5d9ce" />
                        <path className="impact-dots" fill={ink}
                          d={`M0 ${top-5}h${(count%40)*5}v5H200V${rows*5}H0Z`} />
                      </g>
                    </svg>
                  </AnimatedSection>
                </div>
              );
            })}
          </div>
          <p className="mt-5 font-body text-xs text-n-muted">Each colored dot represents one business, project or organization.</p>
        </div>
      </section>

      {/* ── LEADERSHIP ─────────────────────────────────────── */}
      <section id="leadership" className="public-surface public-surface-peach py-16 bg-white">
        <div className="max-w-7xl mx-auto px-5 md:px-8">
          <AnimatedSection className="mb-10">
            <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-6">
              <div>
                <h2 className="page-section-heading text-n-ink">Our leadership</h2>
                <p className="font-body text-n-muted mt-3 max-w-2xl leading-relaxed">Students from high schools and colleges who lead teams, build projects, and keep the organization moving.</p>
              </div>
              <div className="flex gap-8 md:pb-1 shrink-0">
                {[
                  { label: "Schools Represented", value: effectiveValues.homeSchoolsRepresented },
                ].map((s) => (
                  <div key={s.label} className="text-center">
                    <p className="font-display font-bold text-n-orange text-3xl leading-none">{s.value}</p>
                    <p className="font-body text-xs text-n-muted uppercase tracking-widest mt-1">{s.label}</p>
                  </div>
                ))}
              </div>
            </div>
          </AnimatedSection>
          <AnimatedSection><LeadershipProfiles members={teamMembers} /></AnimatedSection>
        </div>
      </section>

      {/* ── HISTORY ─────────────────────────────────────────── */}
      <section id="history" className="timeline-parallax relative isolate overflow-clip py-16">
        <BackgroundFilm name="midtown" />
        <div className="relative z-10 max-w-5xl mx-auto px-5 md:px-8">
          <AnimatedSection className="timeline-heading mb-10">
            <p className="font-body text-sm font-semibold text-n-orange uppercase tracking-widest mb-4">Our history</p>
            <h2 className="page-section-heading text-n-ink">Building Novus, one step at a time</h2>
            <p className="font-body text-n-muted mt-3 max-w-2xl leading-relaxed">
              A timeline for the moments, partnerships, and people that shaped our work.
            </p>
          </AnimatedSection>
          <HistoryTimeline milestones={aboutTimeline} />
        </div>
      </section>

      {/* ── CORE VALUES ────────────────────────────────────── */}
      <section id="values" className="public-surface public-surface-sand py-16 bg-n-bg">
        <div className="max-w-7xl mx-auto px-5 md:px-8">
          <AnimatedSection className="mb-10">
            <h2 className="page-section-heading text-n-ink">Our core values</h2>
            <p className="mt-3 max-w-xl font-body leading-relaxed text-n-muted">The standards we use to decide what to take on and how to do the work.</p>
          </AnimatedSection>

          <AnimatedSection>
            <CoreValuesBridge values={aboutValues} />
          </AnimatedSection>
        </div>
      </section>
    </>
  );
}

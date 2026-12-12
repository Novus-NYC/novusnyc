import type { Metadata } from "next";
import Link from "next/link";
import AudienceHero from "@/components/AudienceHero";
import FaqAccordion from "@/components/FaqAccordion";
import ParallaxHero from "@/components/ParallaxHero";
import SectionProgressNav from "@/components/SectionProgressNav";
import { MARKETING_SUBTRACKS, MARKETING_TRACK, TRACK_NAMES, type TrackName } from "@/data";
import cornellPhoto from "../../../public/cornell-campus-photo.jpg";

export const metadata: Metadata = {
  title: "Volunteer with Novus NYC | For Students",
  description: "High school and college students can volunteer remotely in technology, marketing, or finance. Explore sample assignments and apply to Novus NYC.",
};

const tracks: Record<TrackName, { task: string; example: string; skills: string; color: string }> = {
  "Finance & Operations": {
    task: "Make a budget a team can use.",
    example: "Take a list of expenses, group them by project and flag anything that needs a second look. Explain where spending differs from the plan.",
    skills: "Spreadsheets, research and an eye for detail",
    color: "bg-n-yellow",
  },
  "Digital & Tech": {
    task: "Make it easier to book a visit.",
    example: "A shop takes appointments by phone. Build a booking page, test it on a small screen and walk the owner through a sample request.",
    skills: "Web development, Git and mobile testing",
    color: "bg-n-purple",
  },
  "Marketing & Strategy": {
    task: "Plan a shop’s first week of posts.",
    example: "Ask the owner what customers keep asking about. Turn one answer into a photo post and caption, then get feedback before it goes up.",
    skills: "Writing, design and talking with business owners",
    color: "bg-n-orange",
  },
};

const steps = [
  ["Tell us what you’d like to do", "Select the tracks you’re interested in. Include a class project, club responsibility or piece of work that shows what you could contribute."],
  ["Watch your inbox", "We review applications as openings come up. If there’s a fit, we’ll email you about next steps. Some roles involve a call."],
  ["Agree on a first assignment", "Go over the scope and timing with your team. For a business project, confirm you can take it on before the owner introduction."],
  ["Share a draft", "Decide who will make the first version and when someone can review it. Bring questions to your lead early, especially if you’re waiting on the owner."],
];

const categories = [
  { title: "Applying", items: [
    { q: "Who can apply?", a: "High school and college students can apply from outside NYC. The work is remote. Some students in New York also join optional business visits." },
    { q: "How much time should I set aside?", a: "Plan for about 2–4 hours a week. Deadlines vary by project, so talk through your availability before taking on an assignment." },
    { q: "Do I need a résumé?", a: "You can apply for an entry-level Analyst role without one. Attach a résumé if you want to be considered for a role above Analyst." },
    { q: "Do I need coding experience?", a: "Coding experience helps with Digital & Tech. In other tracks you can contribute through writing, design, outreach or spreadsheet work." },
  ] },
  { title: "Working with a team", items: [
    { q: "Are these paid positions?", a: "All roles are volunteer positions." },
    { q: "Will I work with a business owner?", a: "It depends on your assignment. Some students meet with owners and share drafts. Others work on Novus’s own budget, funding or recruitment." },
    { q: "Can I put a project in my portfolio?", a: "Once the work is public and the owner has approved it, you can share your contribution. Keep internal documents and contact details private." },
    { q: "How can I take on more responsibility?", a: "Ask your lead about coordinating a deadline, helping a new teammate or running the next client check-in. Leadership opportunities depend on your work and current openings." },
  ] },
];

const heading = "page-section-heading text-n-ink";
const label = "mb-4 font-body text-sm font-bold uppercase tracking-[0.14em] text-n-purple";
const wrap = "mx-auto max-w-7xl px-5 md:px-8";
const apply = <Link href="/apply" className="audience-btn btn-lg btn-student">Start your application <span aria-hidden="true">→</span></Link>;

export default function Join() {
  const schema = {
    "@context": "https://schema.org", "@type": "FAQPage",
    mainEntity: categories.flatMap(({ items }) => items.map(({ q, a }) => ({
      "@type": "Question", name: q, acceptedAnswer: { "@type": "Answer", text: a },
    }))),
  };
  return (
    <>
      <SectionProgressNav accent="purple" sections={[
        { id: "tracks", label: "Tracks" }, { id: "marketing", label: "Marketing" },
        { id: "journey", label: "Getting started" }, { id: "faq", label: "FAQ" },
      ]} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(schema) }} />
      <ParallaxHero image={cornellPhoto} alt="Cornell University campus"
        className="audience-hero relative flex min-h-[82svh] items-center overflow-hidden pb-20 pt-32"
        imageClassName="object-cover object-[54%_center] md:object-center">
        <div className={`relative w-full ${wrap}`}>
          <AudienceHero eyebrow="For students" accent="purple"
            title={<>What could you build for a <span className="text-[#e2c6de]">local business?</span></>}
            description="Volunteer with other high school and college students to build websites, create social posts or help run Novus. Work remotely for about 2–4 hours a week."
            primaryAction={{ href: "/apply", label: "Start your application" }}
            secondaryAction={{ href: "#tracks", label: "Compare tracks" }} />
        </div>
      </ParallaxHero>
      <section id="tracks" className="public-surface public-surface-grid py-16 md:py-24">
        <div className={wrap}>
          <p className={label}>Choose your tracks</p>
          <h2 className={heading}>Three examples of a first assignment</h2>
          <p className="mt-5 max-w-2xl text-lg leading-relaxed text-n-muted">Select as many tracks as you like on the application. Your assignment depends on your interests, experience and the teams with openings.</p>
          <div className="mt-10 grid gap-6 lg:grid-cols-3">
            {TRACK_NAMES.map((name) => {
              const track = tracks[name];
              return (
                <article key={name} className="flex flex-col overflow-hidden rounded-2xl border border-n-border bg-white">
                  <h3 className={`${track.color} px-6 py-5 font-display text-xl font-bold text-n-ink`}>{name}</h3>
                  <div className="flex flex-1 flex-col p-6 md:p-8">
                    <p className="font-display text-2xl font-bold leading-tight text-n-ink">{track.task}</p>
                    <p className="mb-7 mt-4 text-[1.0625rem] leading-relaxed text-n-muted">{track.example}</p>
                    <p className="mt-auto border-t border-n-border pt-5 text-base text-n-ink"><strong className="block">Useful skills</strong>{track.skills}</p>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      </section>
      <section id="marketing" className="public-surface public-surface-peach py-16 md:py-20">
        <div className={`${wrap} grid gap-8 lg:grid-cols-[2fr_3fr] lg:gap-20`}>
          <div>
            <p className={label}>{MARKETING_TRACK}</p>
            <h2 className={heading}>Pick one focus area</h2>
            <p className="mt-5 max-w-lg text-lg leading-relaxed text-n-muted">If you select Marketing, the form asks which of these four areas you’d like to start in.</p>
          </div>
          <dl className="divide-y divide-n-border">
            {MARKETING_SUBTRACKS.map(({ title, desc }) => (
              <div key={title} className="py-5 first:pt-0 last:pb-0">
                <dt className="font-display text-xl font-bold text-n-ink">{title}</dt>
                <dd className="mt-2 text-[1.0625rem] leading-relaxed text-n-muted">{desc}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>
      <section id="journey" className="public-surface public-surface-lavender py-16 md:py-24">
        <div className={wrap}>
          <p className={label}>Getting started</p>
          <h2 className={heading}>From application to first draft</h2>
          <ol className="mt-10 grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
            {steps.map(([title, detail], i) => (
              <li key={title} className="border-t-2 border-n-purple pt-5">
                <span aria-hidden="true" className="font-mono text-lg font-bold text-n-purple">0{i + 1}</span>
                <h3 className="my-3 font-display text-xl font-bold text-n-ink">{title}</h3>
                <p className="text-base leading-relaxed text-n-muted">{detail}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>
      <section id="faq" className="bg-white py-16 md:py-24">
        <div className="mx-auto max-w-3xl px-5 md:px-8">
          <h2 className={`${heading} mb-10`}>Student questions</h2>
          <FaqAccordion categories={categories} />
          <div id="leadership" className="mt-12 rounded-2xl bg-n-dark p-7 text-white md:p-10">
            <h2 className="font-display text-3xl font-bold">Ready to apply?</h2>
            <p className="mb-6 mt-3 max-w-xl text-lg leading-relaxed text-white/85">A résumé is optional for Analyst applicants. Include one to be considered for a role above Analyst.</p>
            {apply}
          </div>
        </div>
      </section>
    </>
  );
}

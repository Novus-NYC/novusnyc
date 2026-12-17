import type { Metadata } from "next";
import Link from "next/link";
import AnimatedSection from "@/components/AnimatedSection";
import BrandTexture from "@/components/BrandTexture";
import ParallaxHero from "@/components/ParallaxHero";
import SectionProgressNav from "@/components/SectionProgressNav";
import BusinessProcessTimeline from "@/components/BusinessProcessTimeline";
import ContactForm from "@/components/ContactForm";
import FaqAccordion from "@/components/FaqAccordion";
import AudienceHero from "@/components/AudienceHero";

// A 64px blur of public/petite-dumpling-storefront.jpg, shown until the photo
// arrives. Regenerate it if the photo changes.
const STOREFRONT_PLACEHOLDER = "data:image/jpeg;base64,/9j/2wBDAAUDBAQEAwUEBAQFBQUGBwwIBwcHBw8LCwkMEQ8SEhEPERETFhwXExQaFRERGCEYGh0dHx8fExciJCIeJBweHx7/2wBDAQUFBQcGBw4ICA4eFBEUHh4eHh4eHh4eHh4eHh4eHh4eHh4eHh4eHh4eHh4eHh4eHh4eHh4eHh4eHh4eHh4eHh7/wAARCAArAEADAREAAhEBAxEB/8QAGwAAAgIDAQAAAAAAAAAAAAAABQYCBwMECAD/xAAsEAABAwQCAQMDBAMBAAAAAAABAgMEAAUGERIhBxMiMVFxgRQyQWEVFkKh/8QAGQEAAgMBAAAAAAAAAAAAAAAAAgMAAQQF/8QAJBEAAgICAwABBAMAAAAAAAAAAQIAEQMhBBIxBRQiQVETI/D/2gAMAwEAAhEDEQA/AA/kQPTsK4R21OqdlJKUA/8AINY8DhMgLeTfyUL4yFhKPDjGLFbQ+00r0hyQlPW/7/uncrNjd7Ez8LBkxoQfYtZfdbpabm6xGiF71kJ5KWdJ6+Oqbx0zHH9poTPy3wjLTCzJQnsluaWlPylRlD3oMdPSPuazZeNkVWpr/wB+I1OYrMuqivebfdUSnP8AIzpZJJ1voGulxvjuP0B67nN5HyPI7kdtSGHIjWaa/M0U+33rJ71/NTmYuuGgNxvBy3yCe2qjZfsqwQxB6b5deA3pKd1zV4mZvxOm3Nwr60VXc+ssZIEaA84Qd7PVGvx2Q+xbfK4h5LTLyLeHmjalyCygqATv/wA+tCeN1NiO+qDCqiJdfLtuiTGYkexrXIVrreu/oatuMWqCvLC3NPLctlXbhcZEKPAcUOPpLX2BXRwE4l6mcrkAZm7iBWM4uMVkst3ZllH0SndWzKTcBUYCoLueUJmO8p14fe0OtdVBmA8Ms4C3ogp++QS061GdeUtxPHtW6o5QxljCVmOzRnpUc+nDedJ+ClBNbUyLWzOfkxMW0JsJsN7D59KyTXQR1po0l8q/uaMeFh6JmunlvMpcf9E5cGkshPQQjXX03XPDE7nSIrUA4XLaVl0aVP24FkqPXI7pleRZPscvJs2JeZsNKWVNpZRpSuPFRoMhoXJj3FFmJZFtukuqDiTpKFn91L70fNR3Wx7uD3RASz6qmSEhfEa73TA63AKN1u5OF+kXyXHbIUEk0xXUmgIDY2AsmdBeLrpMhY1DYhxGneTPyWwSD9d1nyZaPkcmOx7GQozO/Mtwoj4i83+JeQgBQTQA94RBWctZaLJLySUqxBSIajtoEfArQaESLJksJIRlFu0DsKPxRfqAR7HLyBzkX0NgLKygBO+qHOLEmKLEjFZyJJEhxPwCeJ2UihUCtwj7M2U2e3Q4sVFvkPOMrI5F0aIV/P4oK+7ccD/XNMWtcCOuR6mkqTocezTkrtFP26zpDwfDLlliukFTYaTo/es+RbeOQ0stqz29uJcmkMoIBWFK3UC1KJuclq8D5s2lRERZIG9JFO7KRowejCY7L4mzWHd4z5tZSmOfep08QfzQvmTHRMi4XewIw51jlrhy47t8nPRX1pG0x0FYA+9JXktlOl1HfTLjG23A8m14w0WXY2TKA6JDrahv+jTARdlTFsuqDCAczdiTLi0ltTciMlQ5mOk8aaR3IIEWp/jBUmbTb1qTbFqQHAEe0+oP4PVCysvsIMreS/8AxBbX4mNRHWnFLbWgEpB+KoH8yEGWRElvsyDJWw4sjoJqHcgFRzPs/b1WeaTELzY4tvGA4hRSsK6I/FWAD7BsjyLHgeBCvz0mReYzU5xsAILyeWh9qc2hqB7LOk4bir8lSXbBb1AD49EUIYyECL7uC4gzdvSax+ChCkbKQjommd2A9iugJldefsUxy3YO87BtEaOsuDtAIogxY7ldQvk94uZb/wBQjOaPIIGjyNBDhxUuS2RwfcH5oqlXP//Z";

export const metadata: Metadata = {
  title: "Free Help for NYC Small Businesses",
  description:
    "NYC small businesses: get a free website, social media, grant writing, or SEO from a dedicated student team. Design and development at no charge. Novus NYC is a nonprofit corporation incorporated in New York State.",
  openGraph: {
    title: "Free Help for NYC Small Businesses | Novus NYC",
    description:
      "Student teams build websites, grow social media, write grants, and optimize SEO for NYC small businesses at no cost. Reach out to get started.",
    images: ["/api/og"],
  },
};

const SERVICES = [
  {
    title: "Websites",
    summary: "We can build a new site or update yours so customers can read your menu, book an appointment or place an order.",
    icon: "M4 5h32v25H4zM4 12h32M9 8.5h1m4 0h1M10 18h12m-12 5h7M24 21l12 5-5 2 3 6-3 1-3-6-4 4Z",
    details: ["Design pages around the services you offer", "Connect booking and contact forms", "Test on phones and computers before launch"],
  },
  {
    title: "Google Search and Maps",
    summary: "We check what customers see when they look you up, from your opening hours to the pin on the map.",
    icon: "M20 25S11 16 11 11a9 9 0 0 1 18 0c0 5-9 14-9 14Zm0-17a3 3 0 1 0 .1 0M10 20H7L3 34h34l-4-14h-3M5 29l10-5m-2 10 14-8 9 5",
    details: ["Set up or update your Google Business Profile", "Correct listings on Yelp and Apple Maps", "Write page titles that describe your services and location"],
  },
  {
    title: "Social media",
    summary: "A writer and designer plan posts together, then send you the images, captions and posting schedule for review.",
    icon: "M8 7V3h28v27h-4M3 9h26v27H3zM3 28l8-9 6 6 4-4 8 8M21 14a2 2 0 1 0 .1 0M8 32h9",
    details: ["Plan around events and seasonal specials", "Turn your photos into posts and stories", "Review which posts customers respond to"],
  },
  {
    title: "Graphic design",
    summary: "We can lay out a takeout menu, design a window sign or make a flyer you can update for your next event.",
    icon: "M4 4h12v31H4ZM4 10h5m-5 6h3m-3 6h5m-5 6h3M19 27 29 4l7 3-10 23-7 6ZM27 9l7 3M19 27l7 3",
    details: ["Match your colors, logo and type", "Prepare files for print and social media", "Share editable templates for future updates"],
  },
  {
    title: "Sales analysis",
    summary: "We use your sales records to see which items sell best and when business tends to slow down.",
    icon: "M4 4v31h33M10 30v-9h5v9zm10 0V16h5v14zm10 0V12h5v18zM9 15l8-6 5 2 11-8m-6 0h6v5",
    details: ["Compare sales across months or seasons", "Break down revenue by product or service", "Compare prices with nearby businesses"],
  },
  {
    title: "Grant research and writing",
    summary: "We check which grants you may qualify for and help draft the application for you to review and submit.",
    icon: "M7 3h17l8 8v10M7 3v33h14M24 3v9h8M12 16h13M12 22h7m-7 6h5M29 21a8 8 0 1 0 .1 0M25 29l3 3 5-6",
    details: ["Check eligibility and deadlines", "Outline project costs and who the grant would benefit", "Organize supporting documents and draft responses"],
  },
] as const;

const PARTNER_FAQS = [
  {
    q: "Is this really free?",
    a: "Design and development are 100% free. Novus NYC is a nonprofit corporation incorporated in New York State, and our student teams do the work at no charge to your business. The only costs are the ones every website has: a domain name and hosting, which together run about $10 a month. The finished site and its code are yours.",
  },
  {
    q: "How long does a project take?",
    a: "Most projects take around 2 to 4 months from the first conversation to launch, depending on the business and project scope. Simpler projects can move much faster. We give you a timeline before we start.",
  },
  {
    q: "What do I need to provide?",
    a: "Just 30 minutes for an initial conversation to go over your needs. After that, we handle the work and keep you updated along the way.",
  },
  {
    q: "Who will be working on my project?",
    a: "A team of high school and college students from across NYC, led by a project director. You will know who is on your team and what they are working on.",
  },
  {
    q: "Do I need to be tech-savvy?",
    a: "Not at all. We handle the technical work and walk you through how to use and maintain what we build.",
  },
  {
    q: "What types of businesses do you work with?",
    a: "We support small, independently owned businesses across NYC, including restaurants, retailers, professional services, and neighborhood organizations. Tell us about your needs and we will let you know whether we are a fit.",
  },
  {
    q: "Can you help if I already have a website?",
    a: "Yes. We can review and improve an existing site, help update its content, or recommend a focused next step such as search visibility, mobile usability, or clearer customer information.",
  },
  {
    q: "Will I own the work after the project ends?",
    a: "Yes. We build projects for your business and make sure you have the access and information you need to continue using them after handoff.",
  },
  {
    q: "How often will I hear from my team?",
    a: "Your team will agree on a communication schedule at the start of the project. You can expect regular progress updates and a clear point of contact for questions.",
  },
  {
    q: "Can you work in languages other than English?",
    a: "We will do our best to match your needs and can discuss language preferences during the initial conversation. Let us know what would make communication most comfortable for you.",
  },
  {
    q: "What happens when the project is complete?",
    a: "We walk you through the finished work, share any needed access, and provide simple next-step guidance. Some projects may also be eligible for continued support, depending on team capacity.",
  },
  {
    q: "Can a BID or community organization refer a business?",
    a: "Yes. We welcome referrals from BIDs, community groups, schools, and local partners. Include the business name and a little context in the contact form so we can follow up.",
  },
  {
    q: "What if I need help that is not listed here?",
    a: "Reach out anyway. We will listen to what you need and let you know whether a Novus student team can help, or whether another local resource may be a better fit.",
  },
];

const PARTNER_FAQ_CATEGORIES = [
  { title: "Working with Novus", items: PARTNER_FAQS.slice(0, 6) },
  { title: "Your project", items: PARTNER_FAQS.slice(6, 10) },
  { title: "Support and referrals", items: PARTNER_FAQS.slice(10) },
];

export default function Services() {
  const faqSchema = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: PARTNER_FAQS.map((f) => ({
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
      <SectionProgressNav accent="yellow" sections={[
        { id: "contact", label: "Get support" },
        { id: "process", label: "Our process" },
        { id: "services", label: "Services" },
        { id: "faq", label: "FAQ" },
      ]} />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema) }}
      />
      {/* ── HERO ─────────────────────────────────────────────── */}
      <ParallaxHero
        src="/petite-dumpling-storefront.jpg"
        placeholder={STOREFRONT_PLACEHOLDER}
        alt="Petite Dumpling storefront in Park Slope, Brooklyn"
        className="audience-hero relative flex min-h-[100svh] items-center overflow-hidden pt-32 pb-20"
        imageClassName="object-cover object-[60%_center] md:object-center"
        mediaClassName="absolute inset-x-0 top-[min(-16vh,-161px)] bottom-[min(-16vh,-41px)]"
        parallaxRange={[160, -40]}
      >
        <div className="relative mx-auto w-full max-w-7xl px-5 md:px-8">
          <AudienceHero
            eyebrow="Student-led support"
            title={<>Free websites, tools, and marketing for <span className="editorial-accent text-n-yellow">your small business.</span></>}
            description="Tell us what you’d like to improve. We’ll talk through your goals and see how a Novus student team can help."
            primaryAction={{ href: "#contact", label: "Request free support" }}
            secondaryAction={{ href: "/showcase", label: "See our work" }}
            accent="yellow"
          />
        </div>
      </ParallaxHero>

      {/* ── CONTACT FORM ─────────────────────────────────────── */}
      <section className="public-surface public-surface-lavender py-16 bg-n-bg" id="contact">
        <div className="max-w-3xl mx-auto px-5 md:px-8">
          <AnimatedSection className="mb-8">
            <h2 className="page-section-heading text-n-ink mb-4">
              Tell us what you need
            </h2>
            <p className="font-body text-n-muted max-w-xl">
              Share a few details about your business and the support you are looking for.
              The form is available in English, Spanish, Chinese, Korean, Arabic, and French.
            </p>
          </AnimatedSection>
          <AnimatedSection>
            <ContactForm />
          </AnimatedSection>
        </div>
      </section>

      {/* ── PROCESS ─────────────────────────────────────────── */}
      <BusinessProcessTimeline />

      {/* ── SERVICES 2×3 GRID ──────────────────────────────── */}
      <section id="services" className="py-16 bg-[#fffdf9]">
        <div className="max-w-7xl mx-auto px-5 md:px-8">
          <AnimatedSection className="mb-10">
            <h2 className="page-section-heading text-n-ink">
              What we build for small businesses
            </h2>
            <p className="font-body text-n-muted mt-3 max-w-xl">
              Open a service to see what your student team can help with.
            </p>
          </AnimatedSection>
          <div className="grid md:grid-cols-2 gap-x-12">
            {SERVICES.map((service, i) => (
              <AnimatedSection key={service.title} delay={i * 0.06}>
                <details className="group border-t border-[#d8cec6] py-6">
                  <summary className="list-none cursor-pointer">
                    <div className="flex items-start gap-4">
                      <svg aria-hidden="true" className="h-10 w-10 shrink-0" viewBox="0 0 40 40" fill="none" stroke="#3d303d" strokeWidth="1.7" strokeLinejoin="round" strokeLinecap="round">
                        <circle cx="20" cy="20" r="16" fill={["#e8d9e9", "#ffdbc0", "#f9e8a7"][Math.floor(i / 2)]} stroke="none" />
                        <path d={service.icon} />
                      </svg>
                      <div className="flex-1 min-w-0">
                        <span className="block font-display font-bold text-n-ink text-xl leading-tight">
                          {service.title}
                        </span>
                        <span className="block font-body text-sm text-n-muted mt-1 leading-relaxed">
                          {service.summary}
                        </span>
                      </div>
                      <svg className="w-4 h-4 text-n-muted mt-1.5 shrink-0 group-open:rotate-180 transition-transform duration-200" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                        <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
                      </svg>
                    </div>
                  </summary>
                  <div className="accordion-body mt-4 pl-14">
                    <ul className="list-disc pl-5 space-y-1.5 font-body text-sm text-n-muted">
                      {service.details.map((detail) => (
                        <li key={detail}>{detail}</li>
                      ))}
                    </ul>
                  </div>
                </details>
              </AnimatedSection>
            ))}
          </div>
        </div>
      </section>

      {/* ── FAQ ACCORDION ──────────────────────────────────── */}
      <section id="faq" className="relative isolate overflow-hidden py-16 bg-[#f9f5f8]">
        <BrandTexture tone="lavender" />
        <div className="relative z-10 max-w-3xl mx-auto px-5 md:px-8">
          <AnimatedSection className="mb-8">
            <h2 className="page-section-heading text-n-ink">Frequently asked questions</h2>
          </AnimatedSection>
          <AnimatedSection>
            <FaqAccordion categories={PARTNER_FAQ_CATEGORIES} />
          </AnimatedSection>
        </div>
      </section>

      {/* ── BOTTOM CTA ─────────────────────────────────────── */}
      <section className="py-16 bg-n-dark text-center">
        <div className="max-w-3xl mx-auto px-5 md:px-8">
          <AnimatedSection>
            <h2 className="page-section-heading text-white mb-4">
              Looking for support for your business?
            </h2>
            <p className="font-body text-white/65 text-base md:text-lg mb-8 max-w-lg mx-auto">
              We&apos;re taking on new projects across New York City. Tell us about your business and the support you need, and we&apos;ll follow up within a few business days.
            </p>
            <div className="flex gap-4 justify-center flex-wrap">
              <a
                href="#contact"
                className="inline-flex items-center justify-center rounded-full border-2 border-transparent bg-n-yellow px-8 py-3.5 font-display text-base font-bold text-n-ink transition-colors hover:bg-n-yellow-dark"
              >
                Request support →
              </a>
              <Link
                href="/showcase"
                className="inline-flex items-center justify-center rounded-full border-2 border-white/55 px-8 py-3.5 font-display text-base font-bold text-white transition-colors hover:border-white hover:bg-white/10"
              >
                See our work
              </Link>
            </div>
          </AnimatedSection>
        </div>
      </section>
    </>
  );
}

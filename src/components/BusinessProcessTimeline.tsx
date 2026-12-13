import Image from "next/image";

const paths = [
  {
    title: "Tech",
    color: "text-[#714879]",
    task: "If we’re building a website, we’ll send you a preview so you can try it out and tell us what you’d like to change.",
  },
  {
    title: "Marketing",
    color: "text-[#a64419]",
    task: "If we’re helping with social media, we’ll share a posting schedule and drafts of the posts for you to review.",
  },
];

export default function BusinessProcessTimeline() {
  return (
    <section id="process" aria-labelledby="business-process-heading" className="bg-[#fff9f1] py-16 font-body text-n-ink">
      <div className="mx-auto max-w-6xl px-5 md:px-8">
        <div className="mx-auto max-w-2xl text-center">
          <p className="mb-3 text-xs font-bold uppercase tracking-[0.2em] text-n-orange-dark">Working with Novus</p>
          <h2 id="business-process-heading" className="page-section-heading">Tell us what you need</h2>
          <p className="mt-4 leading-relaxed text-n-muted">
            Share a little about your business and the support you’re looking for in the <a className="font-semibold text-n-ink underline underline-offset-4" href="#contact">request form</a>.
            We’ll meet with you to plan the project, confirm the scope and set a timeline. Most projects take 2 to 4 months.
          </p>
        </div>
        <div className="mx-auto mt-8 max-w-2xl border-t border-[#e3d4c8] pt-7 text-center">
          <h3 className="font-display text-2xl font-bold">Build and review</h3>
          <p className="mt-3 leading-relaxed text-n-muted">Your student team shares progress and revises the work with your feedback.</p>
        </div>
        <div className="my-8 grid lg:my-4 items-center gap-7 sm:grid-cols-2 lg:grid-cols-[1fr_1.4fr_1fr] lg:gap-5">
          <Image src="/project-bridge.svg" width={440} height={330} alt=""
            className="mx-auto w-full max-w-sm sm:col-span-2 lg:col-span-1 lg:col-start-2 lg:row-start-1 lg:max-w-none" />
          {paths.map(({ title, color, task }) => (
            <div key={title} className="self-start lg:self-center">
              <h4 className={`font-display text-2xl font-bold ${color}`}>{title}</h4>
              <p className="mt-3 leading-relaxed text-n-muted">{task}</p>
            </div>
          ))}
        </div>
        <div className="mx-auto max-w-2xl border-t border-[#e3d4c8] pt-7 text-center">
          <h3 className="font-display text-2xl font-bold">Launch and handoff</h3>
          <p className="mt-3 leading-relaxed text-n-muted">
            Once you approve the work, we’ll share the files and access you need and walk you through the next steps.
          </p>
        </div>
      </div>
    </section>
  );
}

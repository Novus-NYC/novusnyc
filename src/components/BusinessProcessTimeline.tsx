import Image from "next/image";

const paths = [
  {
    title: "Tech",
    color: "text-[#714879]",
    task: "Show us what customers need to do on your site, like book an appointment or browse a menu.",
    review: "Try the first version on your phone. We’ll revise it with your feedback and test the links and forms before launch.",
  },
  {
    title: "Marketing",
    color: "text-[#a64419]",
    task: "Tell us who you want to reach and what you’re promoting. Share any photos, prices or key dates.",
    review: "For social media, your writer and designer plan a posting schedule and draft the posts. You review the wording, visuals and timing.",
  },
];

export default function BusinessProcessTimeline() {
  return (
    <section id="process" aria-labelledby="business-process-heading" className="bg-[#fff9f1] py-16 font-body text-n-ink">
      <div className="mx-auto max-w-6xl px-5 md:px-8">
        <div className="mx-auto max-w-2xl text-center">
          <p className="mb-3 text-xs font-bold uppercase tracking-[0.2em] text-n-orange-dark">Working with Novus</p>
          <h2 id="business-process-heading" className="page-section-heading">How your project works</h2>
          <p className="mt-4 leading-relaxed text-n-muted">
            Start with the <a className="font-semibold text-n-ink underline underline-offset-4" href="#contact">request form</a>.
            We’ll talk through your goals, decide whether you need Tech, Marketing or both, and agree on a timeline. Most projects take 2 to 4 months.
          </p>
        </div>
        <div className="my-8 grid items-center gap-7 sm:grid-cols-2 lg:grid-cols-[1fr_1.4fr_1fr] lg:gap-5">
          <Image src="/project-bridge.svg" width={440} height={330} alt=""
            className="mx-auto w-full max-w-sm sm:col-span-2 lg:col-span-1 lg:col-start-2 lg:row-start-1 lg:max-w-none" />
          {paths.map(({ title, color, task, review }) => (
            <div key={title} className="self-start lg:self-center">
              <h3 className={`font-display text-3xl font-bold ${color}`}>{title}</h3>
              <p className="mt-3 leading-relaxed text-n-muted">{task}</p>
              <p className="mt-3 leading-relaxed text-n-muted">{review}</p>
            </div>
          ))}
        </div>
        <div className="mx-auto max-w-2xl border-t border-[#e3d4c8] pt-7 text-center">
          <h3 className="font-display text-2xl font-bold">You give the final approval</h3>
          <p className="mt-3 leading-relaxed text-n-muted">
            Once you’re happy with the work, we launch your site or hand over your ready-to-publish content.
            We share the files and account access you need and show you how to make updates.
          </p>
        </div>
      </div>
    </section>
  );
}

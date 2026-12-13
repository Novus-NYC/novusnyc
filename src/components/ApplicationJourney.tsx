import Link from "next/link";

const steps = [
  {
    title: "Choose your track",
    detail: "Apply for Tech, Marketing or both. Tell us what you’ve tried at school, in a club or on your own, and how much time you have each week.",
  },
  {
    title: "Meet your team",
    detail: "We review applications as teams have openings. If your interests and schedule match, we’ll email you with your team and next steps.",
  },
  {
    title: "Take on a project",
    detail: "For client work, you’ll confirm the scope before we introduce you to the owner. Once the work is public, ask their permission to share it in your portfolio.",
  },
];

function Crossing({ index }: { index: number }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 320 106" className="w-full text-[#64445b]" stroke="currentColor" strokeWidth="1.6" fill="none" strokeLinejoin="round" strokeLinecap="round">
      <circle cx={[119, 199, 218][index]} cy="46" r="31" fill={["#ffd1ae", "#f7e291", "#e3cedf"][index]} stroke="none" />
      <path d="M0 78H320M0 82H320" />
      {index === 0 ? (
        <>
          <path d="M8 78Q49 71 80 19Q160 113 240 19Q271 71 312 78" />
          {[80, 240].map(x => (
            <path key={x} d={`M${x-6} 95V23l6-9 6 9v72h-12M${x-6} 34h12M${x-6} 72h12`} fill="#fffaf2" />
          ))}
          {Array.from({ length: 15 }, (_, i) => {
            const x = 90 + i * 10;
            return <path key={x} d={`M${x} 78V${66 - 47 * ((x - 160) / 80) ** 2}`} strokeWidth="1" />;
          })}
        </>
      ) : index === 1 ? (
        <>
          <path d="M32 97C60 -4 260 -4 288 97M41 97C70 6 250 6 279 97M28 97H47M273 97H292" />
          {[64, 88, 112, 136, 160, 184, 208, 232, 256].map((x, i) => (
            <path key={x} d={`M${x} 78V${[62,46,36,31,29,31,36,46,62][i]}`} />
          ))}
        </>
      ) : (
        <>
          {[0, 1].map(side => (
            <g key={side} transform={side ? "translate(320 0) scale(-1 1)" : undefined}>
              <path d="M103 95V12h5v83ZM98 95h15" fill="#fffaf2" />
              {[0, 1, 2, 3, 4].map(i => (
                <path key={i} d={`M${14 + i * 18} 78L103 ${17 + i * 10}M108 ${17 + i * 10}L${158 - i * 10} 78`} strokeWidth="1.3" />
              ))}
            </g>
          ))}
        </>
      )}
      <path d="M48 100h19m-4-6h9m51 2h33m-12 5h20m75-1h26" opacity=".48" />
    </svg>
  );
}

export default function ApplicationJourney() {
  return (
    <section id="journey" className="bg-[#fffaf2] py-16 md:py-20" aria-labelledby="application-journey-heading">
      <div className="mx-auto max-w-6xl px-5 md:px-8">
        <div className="flex flex-wrap items-baseline justify-between gap-4">
          <h2 id="application-journey-heading" className="page-section-heading text-n-ink">
            From application to <em className="editorial-accent">first project</em>
          </h2>
          <Link href="/apply" className="font-display font-bold text-n-orange-ink hover:underline">Apply to Novus →</Link>
        </div>
        <ol className="mt-10 grid gap-y-10 md:grid-cols-3">
          {steps.map(({ title, detail }, index) => (
            <li key={title}>
              <Crossing index={index} />
              <div className="mt-5 md:pr-7">
                <h3 className="font-display text-xl font-bold text-n-ink lg:text-2xl">
                  <span aria-hidden="true" className="mr-3 align-middle font-mono text-sm text-n-orange-ink">0{index + 1}</span>
                  {title}
                </h3>
                <p className="mt-3 font-body leading-relaxed text-n-muted">{detail}</p>
              </div>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

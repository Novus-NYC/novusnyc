import CountUp from "./CountUp";
import Link from "next/link";

interface Stat {
  value: string;
  label: string;
  href?: string;
}

const CARD = "home-stat block rounded-2xl border border-white/20 bg-black/35 px-4 py-5 text-center shadow-[0_12px_30px_rgba(0,0,0,0.35)] backdrop-blur-sm md:px-6 md:py-6";

export default function HomeStats({ stats }: { stats: Stat[] }) {
  return (
    <div className="max-w-6xl mx-auto px-5 md:px-8">
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4 md:gap-4">
        {stats.map((s) => {
          const number = s.value.match(/^([0-9,]+)([+]?)$/);
          const content = (
            <>
              <div className="mb-1.5 font-display text-[clamp(2.25rem,4.4vw,3.5rem)] leading-none font-bold tracking-tight text-n-orange">
                {number ? <CountUp end={Number(number[1].replaceAll(",", ""))} suffix={number[2]} duration={1050} /> : s.value}
              </div>
              <div className="font-body text-[9px] uppercase tracking-[0.12em] text-white/90 md:text-[11px]">
                {s.label}
                {s.href && <span aria-hidden="true" className="ml-1">→</span>}
              </div>
            </>
          );
          return s.href ? (
            <Link
              key={s.label}
              href={s.href}
              className={`${CARD} transition-colors hover:border-n-orange/60 hover:bg-black/45 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-n-orange`}
            >
              {content}
            </Link>
          ) : (
            <div key={s.label} className={CARD}>
              {content}
            </div>
          );
        })}
      </div>
    </div>
  );
}

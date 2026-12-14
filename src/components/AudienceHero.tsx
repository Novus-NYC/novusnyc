import Link from "next/link";
import type { ReactNode } from "react";

type Action = { href: string; label: string };

export default function AudienceHero({
  eyebrow, title, description, primaryAction, secondaryAction, accent,
}: {
  eyebrow: string;
  title: ReactNode;
  description: string;
  primaryAction: Action;
  secondaryAction: Action;
  accent: "orange" | "purple";
}) {
  const business = accent === "orange";
  return (
    <div className="max-w-5xl">
      <p className={`flex items-center gap-3 font-mono text-[0.8125rem] font-semibold uppercase tracking-[0.12em] ${business ? "text-n-orange" : "text-[#e2c6de]"}`}>
        <span aria-hidden="true" className="h-px w-8 bg-current" />{eyebrow}
      </p>
      <h1 className="mt-5 max-w-[15ch] text-balance font-display text-[clamp(2.6rem,1.55rem+4.4vw,5.4rem)] font-bold leading-[0.98] tracking-[-0.04em] text-white [text-shadow:0_8px_28px_rgba(0,0,0,0.45)]">
        {title}
      </h1>
      <p className="mt-7 max-w-[56ch] font-body text-lg leading-relaxed text-white/90 [text-shadow:0_3px_18px_rgba(0,0,0,0.7)] md:text-xl">
        {description}
      </p>
      <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
        <Link href={primaryAction.href} className={`audience-btn btn-lg shadow-lg shadow-black/20 ${business ? "bg-n-orange text-n-ink hover:bg-n-orange-dark" : "btn-student"}`}>
          {primaryAction.label}<span aria-hidden="true">→</span>
        </Link>
        <Link href={secondaryAction.href} className="audience-btn btn-lg border border-white/70 bg-black/20 text-white hover:bg-white hover:text-n-ink">
          {secondaryAction.label}
        </Link>
      </div>
    </div>
  );
}

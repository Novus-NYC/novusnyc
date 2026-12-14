"use client";

import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import Image from "next/image";
import { useState } from "react";
import type { PublicPartnership } from "@/data/partnerships";
import { cityPartnerGroups } from "@/data/partnerGroups";
import PartnerExplorer from "./PartnerExplorer";
import IntroductionMapSection from "./IntroductionMapSection";

export default function CityNetwork({ partners }: { partners: PublicPartnership[] }) {
  const [view, setView] = useState<"Map" | "Lines" | "Web">("Map");
  const [city, setCity] = useState<"New York City" | "Chicago">("New York City");
  const reduced = useReducedMotion();
  const chicago = cityPartnerGroups.find((group) => group.city === "Chicago");
  const chicagoPartners = chicago?.partners ?? [];

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-4 px-5 md:px-0">
        <div>
          <p className="font-body text-xs font-semibold uppercase tracking-[0.18em] text-n-orange">Community partners</p>
          <h2 className="mt-1 font-display text-2xl font-bold text-white" aria-live="polite">{city}</h2>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          {city === "New York City" && (
            <div className="flex rounded-full border border-white/20 p-1" role="group" aria-label="Network view">
              {(["Map", "Lines", "Web"] as const).map(label => (
                <button key={label} type="button" aria-pressed={view === label} onClick={() => setView(label)}
                  className={`flex items-center gap-2 rounded-full px-3 py-2 text-sm font-semibold transition-colors sm:px-4 ${view === label ? "bg-n-orange text-n-ink" : "text-white/80 hover:text-white"}`}>
                  <svg aria-hidden="true" width="16" height="16" viewBox="0 0 16 16" stroke="currentColor" fill="none" strokeWidth="1.5">
                    {label === "Map" ? <><path d="M8 15S2.5 9.5 2.5 6a5.5 5.5 0 1 1 11 0C13.5 9.5 8 15 8 15Z"/><circle cx="8" cy="6" r="1.7"/></> : label === "Lines" ? <path d="M1 8h3c4 0 3-5 7-5h4M1 8h14M4 8c4 0 3 5 7 5h4"/> : <><circle cx="8" cy="8" r="6.5"/><path d="M2 6l12 4M4 13l8-10M3 4l9 9"/></>}
                  </svg>
                  {label}
                </button>
              ))}
            </div>
          )}
          <button
            type="button"
            onClick={() => setCity(city === "Chicago" ? "New York City" : "Chicago")}
            className="inline-flex min-h-11 items-center gap-2 rounded-full border border-n-orange/70 px-3 sm:px-5 py-2 font-body text-sm font-semibold text-n-orange transition-colors hover:bg-n-orange hover:text-n-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
            aria-label={city === "Chicago" ? "Return to New York City graph" : "Fly to Chicago graph"}
          >
            {city === "Chicago" ? "← Back to NYC" : <><span aria-hidden="true">✈</span> Fly to Chicago</>}
          </button>
        </div>
      </div>
      <AnimatePresence mode="wait" initial={false}>
        {city === "New York City" ? (
          <motion.div key="nyc" initial={reduced ? false : { opacity: 0, x: -24 }} animate={{ opacity: 1, x: 0 }} exit={reduced ? undefined : { opacity: 0, x: -24 }} transition={{ duration: reduced ? 0 : 0.25 }}>
            {view === "Web" ? <IntroductionMapSection partners={partners} /> : <PartnerExplorer partners={partners} view={view} />}
          </motion.div>
        ) : (
          <motion.div key="chicago" initial={reduced ? false : { opacity: 0, x: 24 }} animate={{ opacity: 1, x: 0 }} exit={reduced ? undefined : { opacity: 0, x: 24 }} transition={{ duration: reduced ? 0 : 0.25 }}>
            {chicagoPartners.map(partner => (
              <div key={partner.name} className="grid items-center gap-8 px-5 py-12 md:grid-cols-2 md:px-0 md:py-20">
                <div className="flex items-center">
                  <Image src="/logo.png" alt="Novus" width={90} height={80} className="w-1/5" />
                  <svg aria-hidden="true" className="w-3/5 overflow-visible" viewBox="0 0 300 140">
                    <path d="M8 70Q150 -38 292 70" stroke="#f6b78d" strokeWidth="2" strokeDasharray="6 6" fill="none" />
                    <g fill="#f6b78d" transform={reduced ? "translate(150 16)" : undefined}>
                      {!reduced && <animateMotion path="M8 70Q150 -38 292 70" rotate="auto" dur="1.35s" fill="freeze" />}
                      <path d="M-15 -2h5l-5-5h4l7 5h6L-6-16h5L9-2h6q7 2 0 4H9L-1 16h-5L2 2h-6l-7 5h-4l5-5h-5Z"/>
                    </g>
                  </svg>
                  <motion.div initial={reduced ? false : { scale: 0.82 }} animate={{ scale: 1 }} transition={{ delay: 1.22, type: "spring" }}
                    className="grid aspect-square w-1/5 place-items-center rounded-full bg-white p-2 ring-2 ring-n-purple">
                    <Image src={partner.logo} alt={partner.shortName ?? partner.name} width={100} height={80} />
                  </motion.div>
                </div>
                <div>
                  <h3 className="font-display text-2xl font-bold text-white">{partner.name}</h3>
                  <p className="mt-3 text-white/75">{partner.detail}</p>
                  <a href={partner.website} target="_blank" rel="noopener noreferrer" className="mt-4 inline-block font-semibold text-n-orange underline underline-offset-4">Visit organization ↗</a>
                </div>
              </div>
            ))}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

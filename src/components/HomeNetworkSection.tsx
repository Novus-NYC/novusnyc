"use client";

import dynamic from "next/dynamic";
import { useEffect, useRef, useState } from "react";
import AnimatedSection from "@/components/AnimatedSection";
import { chapterColor, memberColor, memberConnections, memberLocations } from "@/data/network";

const NetworkGlobe = dynamic(() => import("@/components/NetworkGlobe"), {
  ssr: false,
  loading: () => <div className="h-[360px] sm:h-[460px] lg:h-[560px]" aria-hidden="true" />,
});

export default function HomeNetworkSection() {
  const sectionRef = useRef<HTMLElement>(null);
  const [shouldLoadVisuals, setShouldLoadVisuals] = useState(false);

  useEffect(() => {
    const section = sectionRef.current;
    if (!section || !("IntersectionObserver" in window)) {
      setShouldLoadVisuals(true);
      return;
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        setShouldLoadVisuals(true);
        observer.disconnect();
      },
      { rootMargin: "1200px 0px" },
    );

    observer.observe(section);
    return () => observer.disconnect();
  }, []);

  const listedLocations = memberLocations.filter((location) => location.type !== "international");

  return (
    <section ref={sectionRef} className="home-network-section relative overflow-hidden py-16 sm:py-20 md:py-24">
      <div className="mx-auto grid max-w-7xl items-center gap-6 px-4 sm:gap-8 sm:px-5 md:px-8 lg:grid-cols-[0.8fr_1.2fr] lg:gap-12">
        <AnimatedSection>
          <p className="font-body text-xs font-bold uppercase tracking-[0.22em] text-white">Our network</p>
          <h2 className="mt-4 font-display text-4xl font-bold leading-tight text-white md:text-5xl">
            Our members come from across the U.S.
          </h2>
          <p className="mt-5 max-w-xl font-body text-base leading-relaxed text-white/85 md:text-lg">
            Novus started in New York City. We’re now focused on building student-led chapters in Michigan, Chicago, and Boston.
          </p>

          <div className="mt-8 border-y border-white/10 py-4">
            <p className="font-body text-xs font-bold uppercase tracking-[0.18em] text-white/75">
              U.S. member locations
            </p>
            <p aria-hidden="true" className="mt-2 font-body text-sm leading-6 text-white/90">
              {listedLocations.map((location, index) => (
                <span key={location.name}>
                  {index > 0 && <span> · </span>}
                  <span className={location.type === "hub" ? "font-semibold text-white" : "text-white/85"}>
                    {location.name}
                  </span>
                  {location.subtitle && <span className="ml-1 text-xs text-white/75">{location.subtitle}</span>}
                </span>
              ))}
            </p>
            <div className="mt-3 flex flex-wrap gap-x-5 gap-y-2 font-body text-sm text-white/90">
              <span className="inline-flex items-center gap-2">
                <span className="size-2.5 rounded-full" style={{ backgroundColor: chapterColor }} />
                NYC and chapters in development
              </span>
              <span className="inline-flex items-center gap-2">
                <span className="size-2.5 rounded-full" style={{ backgroundColor: memberColor }} />
                Other member locations
              </span>
            </div>
            <ul className="sr-only">
              {listedLocations.map((location) => (
                <li key={location.name}>
                  {location.name}, {location.state}{location.subtitle ? `, ${location.subtitle}` : ""}
                </li>
              ))}
            </ul>
          </div>
        </AnimatedSection>

        <AnimatedSection delay={0.08} direction="right" className="network-globe-frame">
          {shouldLoadVisuals ? (
            <NetworkGlobe locations={memberLocations} connections={memberConnections} />
          ) : (
            <div className="h-[360px] sm:h-[460px] lg:h-[560px]" aria-hidden="true" />
          )}
        </AnimatedSection>
      </div>
    </section>
  );
}

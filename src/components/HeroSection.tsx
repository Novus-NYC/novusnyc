"use client";

import Image from "next/image";
import Wordmark from "@/components/Wordmark";
import Link from "next/link";
import { motion, useScroll, useTransform } from "framer-motion";
import { useEffect, useRef, useState, type ReactNode } from "react";
import logoMark from "@/assets/logo-mark.webp";
import { useParallax } from "@/hooks/useParallax";

// A 64px blur of public/hero-nyc-skyline.jpg, shown until the photo arrives.
// Regenerate it if the photo changes.
const SKYLINE_PLACEHOLDER = "data:image/jpeg;base64,/9j/2wBDAAUDBAQEAwUEBAQFBQUGBwwIBwcHBw8LCwkMEQ8SEhEPERETFhwXExQaFRERGCEYGh0dHx8fExciJCIeJBweHx7/2wBDAQUFBQcGBw4ICA4eFBEUHh4eHh4eHh4eHh4eHh4eHh4eHh4eHh4eHh4eHh4eHh4eHh4eHh4eHh4eHh4eHh4eHh7/wAARCAArAEADAREAAhEBAxEB/8QAGwAAAgMBAQEAAAAAAAAAAAAAAwQCBQYBAAj/xAAtEAACAQMCAwcDBQAAAAAAAAABAgMABAUREgYhMQcTFCJBUWEyQoEVFiMzUv/EABoBAQADAQEBAAAAAAAAAAAAAAIAAQMEBQb/xAAiEQACAgEEAgMBAAAAAAAAAAAAAQIDEQQSEzEUISJBUWH/2gAMAwEAAhEDEQA/AFIbIadK+qdp8iqBqO009KDtNFQMx2YPpVcmR8SQZbP4qnMtVkxZH/NVvFxkvBfFTeVxs8bP4qb0XxsWurEFD5aLsQlUWMGNbT6TXI7zrWnY7Fiiftou8a0zGY8S3Ly0eca0w3DiumoovUGkdL/CDLYR5Nca8yLcsm8IeWooeQjTxfrA0+I9lqvJQvDf4QbEkfbUeqQvCYtc4ttD5aD1SJ4b/DH3vH9lDxpb4a1Nu9oYy0lwW5A6dK8vypuveei9NBW7DMYPtUuV4qn/AFGWPwHfGMbR9Kj1pztmo5XYIVw3PPQ/w/2tRWGWvhlJGvLRpT3BXltHpWTtsZsoVoaxHHz5iae+urrw9ql0phjJ02qOtYam+cWors2oqi05PoS7Zs3bNxVicjYXGsTIrh0bTUe1LTXucXntAuqSmmujeWHGjwdnBzLgT3YR2QN8dNa5PMzfxZOrixU54KXso7UmzsNx+4mtoG74JEQdOta66ydD+PsOm22L5F/xx2j8OcPY9LoP43exQLCdeY61x0XX3y2r0dFsKq4b2fLywPucxvHuUEa7utejyN+mjztkU8pgDbi2tzI5BLHnodedabpznhA2wUQPmmk/ghZga12yj2BpSeIgpp5YrqO2VZVlJ1015H8Vai2nJ9FP4yUV2WN4uXndGkSXSMeUH0FYRnXH0jslTbJphE4ozVtZtjw8jwiMx7D0ANF6SmUt+PYeeyPwXspw9zHHqqMvvodNK3c4yYbKpqOcHXyV5JbR2r7njjYsqn3NVxwUnL9Md83FRaLFMvarKX8Op/FenJwz0edFTSIWuViabYYo1UnqRyFSUljKREmu2Htcg8dw4V40GvVR1pRlle0GWU+zne2r5WO8lffIh60ZQjLsUbJJ5LjL8QrI8ezYNvsOtZLTU/h0S1d2c5CNmbM2Uh8Hb94y82051vsrxjBi7LM7slXi8nb7ZIri2il3cgT1FBaepfRctVdLtgxdYy2d2a1D6n1NCenqawXDU2r7MlAzFtCdaOPZM+gkX9unpTAyUjMr+UkVEyjiSPuHmNXktIJOzcuZooTJmRxF9RqyPoXjkcE6MRzpZBghcSOVOrE0Wyz/2Q==";

export default function HeroSection({ children }: { children?: ReactNode }) {
  const sectionRef = useRef<HTMLElement>(null);
  const [isDesktop, setIsDesktop] = useState(false);
  const { y: backgroundY, enabled: backgroundParallaxEnabled } = useParallax(sectionRef, {
    range: [0, 170],
    offset: ["start start", "end start"],
  });
  const { y: statsY, enabled: statsParallaxEnabled } = useParallax(sectionRef, {
    range: [0, -80],
    offset: ["start start", "end start"],
  });
  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ["start start", "end start"],
  });
  const titleY = useTransform(scrollYProgress, [0, 1], isDesktop ? [0, -170] : [0, -32]);
  const contentY = useTransform(scrollYProgress, [0, 1], isDesktop ? [0, -110] : [0, -20]);
  const titleOpacity = useTransform(scrollYProgress, [0, 0.72, 1], isDesktop ? [1, 1, 0.15] : [1, 1, 0.88]);
  const contentOpacity = useTransform(scrollYProgress, [0, 0.78, 1], isDesktop ? [1, 1, 0] : [1, 1, 0.82]);

  useEffect(() => {
    const mediaQuery = window.matchMedia("(min-width: 768px)");
    const updateViewport = () => setIsDesktop(mediaQuery.matches);

    updateViewport();
    mediaQuery.addEventListener("change", updateViewport);
    return () => mediaQuery.removeEventListener("change", updateViewport);
  }, []);

  return (
    <section ref={sectionRef} className="home-depth-section home-hero-depth relative overflow-hidden bg-[#17151a]">
      <motion.div
        aria-hidden="true"
        className="absolute -inset-y-[34vh] inset-x-0"
        style={{
          y: backgroundY,
          willChange: backgroundParallaxEnabled ? "transform" : "auto",
        }}
      >
        {/* Referenced from public/ rather than imported: an imported image's
            optimized URL carries the deployment id, so every deploy left the
            hero blank while Vercel re-encoded it. */}
        <Image
          src="/hero-nyc-skyline.jpg"
          alt=""
          fill
          priority
          fetchPriority="high"
          placeholder={SKYLINE_PLACEHOLDER}
          quality={75}
          sizes="100vw"
          className="object-cover"
          style={{ objectPosition: "50% 0%" }}
        />
      </motion.div>
      <div className="absolute inset-0 home-shared-wash" />
      <div className="absolute inset-0 hero-vignette opacity-70 pointer-events-none" />

      <div className="public-initial-viewport relative z-10 flex min-h-[100svh] flex-col items-center justify-center px-5 pb-16 pt-28 sm:pb-20 sm:pt-32 md:pb-24 md:pt-36">
        <motion.div
          className="relative z-10 flex w-full max-w-6xl justify-center"
          style={{
            y: statsParallaxEnabled ? titleY : 0,
            opacity: statsParallaxEnabled ? titleOpacity : 1,
            willChange: statsParallaxEnabled ? "transform, opacity" : "auto",
          }}
        >
          <div
            aria-hidden="true"
            className="flex flex-col items-center gap-2 text-n-orange md:flex-row md:gap-5"
            style={{ textShadow: "0 6px 22px rgba(30, 12, 24, 0.38)" }}
          >
            <span className="hero-bridge relative block h-[clamp(4.75rem,21.5vw,5.75rem)] translate-x-[3%] md:h-[clamp(4.7rem,9.25vw,8.4rem)] md:translate-x-0 md:-translate-y-[7%]">
              <Image src={logoMark} alt="" unoptimized priority className="h-full w-auto" />
            </span>
            <Wordmark className="text-[clamp(4rem,17.5vw,4.5rem)] leading-none md:text-[clamp(4.4rem,8.8vw,8rem)]" />
          </div>
        </motion.div>

        <motion.div
          className="hero-intro relative z-10 mt-7 flex w-full max-w-5xl flex-col items-center text-center sm:mt-8 md:mt-10"
          style={{
            y: statsParallaxEnabled ? contentY : 0,
            opacity: statsParallaxEnabled ? contentOpacity : 1,
            willChange: statsParallaxEnabled ? "transform, opacity" : "auto",
          }}
        >
          <h1 className="max-w-[24ch] font-display text-[clamp(1.65rem,3.35vw,2.85rem)] font-bold leading-[1.08] tracking-[-0.03em] text-white [text-shadow:0_8px_28px_rgba(0,0,0,0.65)]">
            Free websites and marketing support for <span className="editorial-accent text-n-orange">NYC small businesses.</span>
          </h1>
          <p className="mx-auto mt-5 max-w-2xl font-body text-base leading-relaxed text-white/90 [text-shadow:0_2px_12px_rgba(0,0,0,0.75)] md:text-lg">
            Built by student teams. Businesses get practical help, and students gain experience they can use in applications and interviews.
          </p>
          <div className="mt-7 grid w-full max-w-3xl grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-4">
            <Link
              href="/join"
              className="inline-flex min-h-14 w-full items-center justify-center rounded-full border-2 border-transparent bg-n-orange px-6 py-4 font-display text-base font-bold text-n-ink shadow-xl shadow-black/35 transition-all hover:scale-[1.02] hover:bg-n-orange-dark focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-white/80"
            >
              Join as a Student
            </Link>
            <Link
              href="/services"
              className="inline-flex min-h-14 w-full items-center justify-center rounded-full border-2 border-transparent bg-n-yellow px-6 py-4 font-display text-base font-bold text-n-ink shadow-xl shadow-black/35 transition-all hover:scale-[1.02] hover:bg-n-yellow-dark focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-white/80"
            >
              Get Free Business Support
            </Link>
          </div>
        </motion.div>
        <a href="#impact" aria-label="Scroll to Novus impact" className="hero-cue absolute bottom-3 grid h-11 w-11 place-items-center rounded-full text-white/90 hover:bg-white/10">
          <svg width="22" height="28" viewBox="0 0 22 28" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
            <path d="M11 2v22M3 16l8 8 8-8" />
          </svg>
        </a>
      </div>

      <motion.div
        className="relative z-10 w-full"
        style={{
          y: statsY,
          willChange: statsParallaxEnabled ? "transform" : "auto",
        }}
      >
        {children}
      </motion.div>
    </section>
  );
}

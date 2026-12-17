"use client";

import { getImageProps } from "next/image";
import { useEffect, useRef, useState } from "react";

type Film = "campus" | "crossing" | "cafe" | "elevated" | "midtown" | "network" | "avenue";

export default function BackgroundFilm({ name, priority = false }: { name: Film; priority?: boolean }) {
  const media = useRef<HTMLVideoElement>(null);
  const [ready, setReady] = useState(false);
  const path = `/films/${name}`;

  useEffect(() => {
    const video = media.current;
    if (!video) return;
    const connection = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
    if (connection?.saveData) return;

    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const portrait = window.matchMedia("(orientation: portrait)");
    let visible = false;
    const sync = () => {
      if (!visible || document.hidden || motion.matches) {
        video.pause();
        return;
      }
      // Films are cached for a week under fixed names; bump the version when replacing one.
      const src = `${path}${portrait.matches ? "-mobile" : ""}.mp4?v=2`;
      if (video.getAttribute("src") !== src) {
        setReady(false);
        video.src = src;
      }
      video.play().catch(() => {});
    };

    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      sync();
    });
    observer.observe(video);
    motion.addEventListener("change", sync);
    portrait.addEventListener("change", sync);
    document.addEventListener("visibilitychange", sync);
    return () => {
      observer.disconnect();
      motion.removeEventListener("change", sync);
      portrait.removeEventListener("change", sync);
      document.removeEventListener("visibilitychange", sync);
      video.pause();
    };
  }, [path]);

  const poster = { alt: "", fill: true, sizes: "100vw", loading: priority ? "eager" : "lazy", fetchPriority: priority ? "high" : "auto" } as const;
  const { props: { srcSet: portraitSrcSet } } = getImageProps({ ...poster, src: `${path}-mobile.webp` });
  const { props: landscape } = getImageProps({ ...poster, src: `${path}.webp` });

  return (
    <div className={`film-frame film-${name}`}>
      <div className="film-media" aria-hidden="true">
        <picture>
          <source media="(orientation: portrait)" srcSet={portraitSrcSet} sizes="100vw" />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img {...landscape} alt="" className="object-cover" />
        </picture>
        <video
          ref={media}
          className={`absolute inset-0 h-full w-full object-cover motion-reduce:hidden ${ready ? "" : "opacity-0"}`}
          muted loop playsInline preload="auto" disablePictureInPicture
          onLoadedData={() => setReady(true)}
          onError={() => setReady(false)}
        />
      </div>
    </div>
  );
}

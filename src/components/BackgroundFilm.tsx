"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";

type Film = "crossing" | "sidewalk" | "elevated" | "waterfront" | "network" | "avenue";

// Keep playback positions through client-side navigation, but reset on a document reload.
const positions = new Map<Film, number>();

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
    const remember = () => {
      if (positions.get(name) !== 1 && video.readyState >= 1 && video.currentTime > 0) {
        positions.set(name, video.ended ? 1 : video.currentTime / video.duration);
      }
    };
    const sync = () => {
      if (!visible || document.hidden || motion.matches) {
        video.pause();
        return;
      }
      const src = `${path}${portrait.matches ? "-mobile" : ""}.mp4`;
      if (video.getAttribute("src") !== src) {
        remember();
        setReady(false);
        video.src = src;
        return;
      }
      if (video.readyState >= 1 && !video.ended && positions.get(name) !== 1) {
        video.play().catch(() => {});
      }
    };

    const restore = () => {
      const position = positions.get(name) ?? 0;
      if (position > 0) video.currentTime = Math.min(position * video.duration, video.duration - 0.02);
      sync();
    };
    video.addEventListener("loadedmetadata", restore);
    video.addEventListener("ended", remember);
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      sync();
    });
    observer.observe(video);
    motion.addEventListener("change", sync);
    portrait.addEventListener("change", sync);
    document.addEventListener("visibilitychange", sync);
    return () => {
      remember();
      video.removeEventListener("loadedmetadata", restore);
      video.removeEventListener("ended", remember);
      observer.disconnect();
      motion.removeEventListener("change", sync);
      portrait.removeEventListener("change", sync);
      document.removeEventListener("visibilitychange", sync);
      video.pause();
    };
  }, [name, path]);

  return (
    <div className={`film-frame film-${name}`}>
      <div className="film-media" aria-hidden="true">
        <picture>
          <source media="(orientation: portrait)" srcSet={`${path}-mobile.webp`} />
          <Image src={`${path}.webp`} alt="" unoptimized fill loading={priority ? "eager" : "lazy"} fetchPriority={priority ? "high" : "auto"} className="object-cover" />
        </picture>
        <video
          ref={media}
          className={`absolute inset-0 h-full w-full object-cover motion-reduce:hidden ${ready ? "" : "opacity-0"}`}
          muted playsInline preload="auto" disablePictureInPicture
          onLoadedData={(event) => { if (!event.currentTarget.seeking) setReady(true); }}
          onSeeked={() => setReady(true)}
          onError={() => setReady(false)}
        />
      </div>
    </div>
  );
}

"use client";

import { motion, useReducedMotion } from "framer-motion";
import Image from "next/image";
import { useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import { sectorLabel, type PartnerSector, type PublicPartnership } from "@/data/partnerships";
import BoroughMap from "./BoroughMap";
import PartnerDetail from "./PartnerDetail";
import styles from "./PartnerLines.module.css";

const stationNames: Record<string, string> = {
  "brooklyn-chamber": "Brooklyn Chamber",
  "si-chamber": "Staten Island Chamber",
};

const lines: { sector: PartnerSector; color: string }[] = [
  { sector: "Bronx", color: "#f69b92" },
  { sector: "Manhattan", color: "#f9d47a" },
  { sector: "Queens", color: "#91d9ca" },
  { sector: "Brooklyn", color: "#f6b78d" },
  { sector: "Staten Island", color: "#b0c7fa" },
  { sector: "citywide", color: "#d7addd" },
];

function StationLogo({ partner }: { partner: PublicPartnership }) {
  const [failed, setFailed] = useState(false);
  return (
    <span className={styles.logo}>
      {partner.logo && !failed
        ? <Image src={partner.logo} alt="" width={64} height={64} onError={() => setFailed(true)} />
        : partner.monogram ?? partner.shortName.split(" ").map(word => word[0]).join("").slice(0, 4)}
    </span>
  );
}

function connections(partner: PublicPartnership, partners: PublicPartnership[]) {
  return partners.flatMap(to => (to.introducedBy ?? []).flatMap(({ from, via }) => {
    if (from !== partner.id && to.id !== partner.id) return [];
    const source = partners.find(p => p.id === from);
    return source ? [{ source, to, via }] : [];
  }));
}

function PartnerLines({ partners, onSelect }: { partners: PublicPartnership[]; onSelect: (partner: PublicPartnership) => void }) {
  const reduced = useReducedMotion();
  const [hovered, setHovered] = useState<PublicPartnership | null>(null);
  const map = useRef<HTMLDivElement>(null);
  const [arcs, setArcs] = useState<string[]>([]);
  const related = useMemo(() => hovered ? connections(hovered, partners) : [], [hovered, partners]);
  useEffect(() => {
    const board = map.current;
    // Citywide hubs already reach every station. Highlight the rails instead
    // of drawing a second line across the map to every single logo.
    if (!board || !window.matchMedia("(min-width: 1024px)").matches || !related.length || related.length === partners.length - 1) {
      setArcs([]);
      return;
    }
    function draw() {
      if (!board) return;
      const rect = board.getBoundingClientRect();
      const centers = new Map(Array.from(board.querySelectorAll<HTMLElement>("[data-stop]"), el => {
        const logo = el.firstElementChild!.getBoundingClientRect();
        return [el.dataset.stop, [logo.left + logo.width / 2 - rect.left, logo.top + logo.height / 2 - rect.top]];
      }));
      setArcs(related.map(({ source, to }) => {
        const [x, y] = centers.get(source.id)!;
        const [u, v] = centers.get(to.id)!;
        const lift = Math.abs(y - v) < 5 ? -65 : 0;
        const bend = Math.abs(x - u) < 60 ? 85 : 0;
        return `M${x} ${y} C${x + bend} ${(y + v) / 2 + lift} ${u + bend} ${(y + v) / 2 + lift} ${u} ${v}`;
      }));
    }
    const observer = new ResizeObserver(draw);
    observer.observe(board);
    draw();
    return () => observer.disconnect();
  }, [related, partners.length]);

  return (
    <div className="px-5 md:px-0">
      <p className="mt-3 text-sm text-white/75">Select a stop to see who introduced us and where the connection led.</p>
      <div ref={map} className={styles.board}>
        <div className={styles.hub}><Image src="/logo.png" alt="Novus" width={60} height={54} /></div>
        {lines.map(({ sector, color }, i) => {
          const stops = partners.filter(p => p.sector === sector);
          const offset = (lines.length / 2 - i - 0.5) * 100;
          const rail = `M40 ${offset} H55 C115 ${offset} 75 0 145 0 H990`;
          return (
            <motion.div initial={reduced ? false : "hidden"} whileInView="shown" viewport={{ once: true }} className={styles.row} key={sector} style={{ "--rail": color } as CSSProperties}>
              <svg className={styles.track} viewBox="0 0 1000 100" preserveAspectRatio="none" aria-hidden="true">
                <motion.path d={rail} fill="none" stroke={color} strokeWidth="3" strokeLinecap="round"
                  variants={{ hidden: { pathLength: 0 }, shown: { pathLength: 1 } }} transition={{ duration: reduced ? 0 : 1.15, delay: reduced ? 0 : i * 0.06, ease: "easeOut" }} />
                <circle cx="990" r="5" fill={color} />
                {!reduced && hovered && related.length === partners.length - 1 && (
                  <circle r="4" fill="white"><animateMotion path={rail} dur="2s" repeatCount="indefinite" /></circle>
                )}
              </svg>
              <h3 className={styles.label}>{sectorLabel(sector)}</h3>
              <div className={styles.stops}>
                {stops.map((p, j) => {
                  const linked = related.some(r => r.source === p || r.to === p);
                  return (
                    <motion.div key={p.id} className={styles.station}
                      variants={{ hidden: { opacity: 0, scale: 0.72 }, shown: { opacity: 1, scale: 1 } }}
                      transition={{ duration: reduced ? 0 : 0.32, delay: reduced ? 0 : 0.18 + i * 0.06 + j / stops.length * 0.6 }}>
                      <button type="button" aria-label={p.name} aria-haspopup="dialog"
                        data-stop={p.id} data-dim={!!hovered && hovered !== p && !linked}
                        onPointerEnter={e => { if (e.pointerType === "mouse") setHovered(p); }}
                        onPointerLeave={() => setHovered(null)}
                        onFocus={e => { if (e.currentTarget.matches(":focus-visible")) setHovered(p); }}
                        onBlur={() => setHovered(null)}
                        onClick={() => { setHovered(null); onSelect(p); }}>
                        <StationLogo partner={p} />
                        <span>{stationNames[p.id] ?? p.shortName}</span>
                      </button>
                    </motion.div>
                  );
                })}
              </div>
            </motion.div>
          );
        })}
        <svg aria-hidden="true" className={styles.arcs}>
          {arcs.map(d => <g key={d}>
            <path d={d} stroke="#fff4d4" strokeWidth="1.5" strokeDasharray="4 4" fill="none" />
            {!reduced && <circle r="4" fill="#fff4d4"><animateMotion path={d} dur="1.5s" repeatCount="indefinite" /></circle>}
          </g>)}
        </svg>
      </div>
    </div>
  );
}

export default function PartnerExplorer({ partners, view }: { partners: PublicPartnership[]; view: "Map" | "Lines" }) {
  const reduced = useReducedMotion();
  const [selected, setSelected] = useState<PublicPartnership | null>(null);
  const byId = useMemo(() => new Map(partners.map(p => [p.id, p])), [partners]);
  const frame = useRef<HTMLDivElement>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const routes = selected ? connections(selected, partners) : [];

  useEffect(() => {
    function followHash() {
      const partner = byId.get(location.hash.slice(1));
      if (partner) {
        frame.current?.scrollIntoView({ block: "center" });
        setSelected(partner);
      }
    }
    followHash();
    window.addEventListener("hashchange", followHash);
    return () => window.removeEventListener("hashchange", followHash);
  }, [byId]);

  useEffect(() => {
    const el = dialog.current;
    if (!selected || !el) return;
    if (!el.open) el.showModal();
    el.scrollTop = 0;
    el.querySelector("button")?.focus({ preventScroll: true });
  }, [selected]);

  return (
    <div ref={frame}>
      {view === "Map"
        ? <BoroughMap partners={partners} onSelect={setSelected} />
        : <PartnerLines partners={partners} onSelect={setSelected} />}
      <dialog ref={dialog} className={styles.detail} aria-label={selected?.name}
        onClose={() => setSelected(null)}
        onClick={e => { if (e.target === e.currentTarget) dialog.current?.close(); }}>
        <div className="p-5 sm:p-8">
          <button type="button" className="mb-6 rounded text-sm font-semibold text-n-orange hover:underline" onClick={() => dialog.current?.close()}>← Back to {view.toLowerCase()}</button>
          {selected && (
            <motion.div key={selected.id} initial={reduced ? false : { opacity: 0, x: 14 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.25 }}>
              <PartnerDetail partner={selected} partnersById={byId} surface="dark" showIntroductions={false} />
              {["Who introduced us", "Who we met through them"].map((title, i) => {
                const links = routes.filter(r => (r.to === selected) === (i === 0));
                return links.length > 0 && (
                  <div key={title} className="mt-6 border-t border-white/15 pt-5">
                    <h4 className="mb-3 font-display text-base font-bold text-white">{title}</h4>
                    <div className="grid gap-2 sm:grid-cols-2">
                      {links.map(({ source, to, via }) => {
                        const p = i === 0 ? source : to;
                        return <button key={p.id} type="button" className={styles.connection} onClick={() => setSelected(p)}>
                          <StationLogo partner={p} />
                          <span>{p.shortName}{via && <small className="block text-white/70">via {via}</small>}</span>
                          <span className="ml-auto text-n-orange" aria-hidden="true">→</span>
                        </button>;
                      })}
                    </div>
                  </div>
                );
              })}
            </motion.div>
          )}
        </div>
      </dialog>
    </div>
  );
}

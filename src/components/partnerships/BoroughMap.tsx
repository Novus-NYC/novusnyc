"use client";

import { motion, useReducedMotion } from "framer-motion";
import Image from "next/image";
import { useState } from "react";
import type { CommunityPartner } from "@/data";
import type { PublicPartnership } from "@/data/partnerships";
import styles from "./BoroughMap.module.css";

// Neighborhood anchors in the simplified 800 × 680 illustration. Nearby
// organizations are spaced apart so each one has its own touch target.
const positions: Record<string, [number, number]> = {
  "nyc-sbs": [65, 170],
  "sbrn": [146, 170],
  "aaf": [227, 170],
  "bayside-village-bid": [684, 247],
  "brooklyn-chamber": [355, 402],
  "chldc": [521, 377],
  "cypress-hills-fulton-bid": [473, 362],
  "atlantic-avenue-bid": [392, 346],
  "forest-avenue-bid": [152, 457],
  "siboc": [248, 486],
  "staten-island-sbdc": [183, 510],
  "sunnyside-shines": [495, 300],
  "park-slope-bid": [406, 441],
  "bronx-chamber": [589, 129],
  "third-avenue-bid": [478, 171],
  "queens-chamber": [523, 240],
  "manhattan-chamber": [400, 236],
  "si-chamber": [128, 516],
  "ldceny": [463, 439],
  "enyma": [518, 432],
  "north-flatbush-bid": [430, 386],
  "bay-ridge-bid": [330, 456],
  "camo": [209, 439],
  "qedc": [605, 324],
  "licp": [448, 275],
  "lower-east-side-partnership": [371, 301],
  "rdrc": [700, 495],
  "greater-jamaica": [658, 302],
};

const boroughs = ["Bronx", "Manhattan", "Queens", "Brooklyn", "Staten Island"];
const flagship = new Set(["nyc-sbs", "sbrn", "queens-chamber", "brooklyn-chamber", "manhattan-chamber"]);

function tier(partner: { id: string; important?: boolean }) {
  return flagship.has(partner.id) ? "Flagship" : partner.important ? "Key" : "Neighborhood";
}

export type MapPartner = PublicPartnership & { important?: boolean; website?: string; fallbackLogo?: string };

function Mark({ partner }: { partner: Pick<MapPartner, "logo" | "name" | "fallbackLogo"> }) {
  const [failed, setFailed] = useState(false);
  const src = failed ? partner.fallbackLogo : partner.logo ?? partner.fallbackLogo;
  return (
    <span className={styles.mark}>
      {src ? (
        <Image src={src} width={64} height={64} loading="eager" alt="" onError={() => setFailed(true)} />
      ) : partner.name[0]}
    </span>
  );
}

export default function BoroughMap({ partners, extra, onSelect }: {
  partners: MapPartner[];
  extra?: CommunityPartner;
  onSelect: (partner: MapPartner) => void;
}) {
  const reduced = useReducedMotion();
  const [active, setActive] = useState<string | null>(null);
  const [area, setArea] = useState("All boroughs");
  const locations = [
    ...partners.map(partner => ({ ...partner, detail: partner })),
    ...(extra ? [{ ...extra, sector: "Queens", id: "greater-jamaica", detail: null }] : []),
  ];
  const local = locations.filter(p => positions[p.id] && (area === "All boroughs" || p.sector === area));
  const preview = local.find(p => p.id === active);
  const zoom = area !== "All boroughs" && local.length > 0;
  const xs = local.map(p => positions[p.id][0]);
  const ys = local.map(p => positions[p.id][1]);
  const scale = zoom ? Math.min(3.7, 630 / (Math.max(...xs) - Math.min(...xs)), 400 / (Math.max(...ys) - Math.min(...ys))) : 1;
  const cx = zoom ? (Math.max(...xs) + Math.min(...xs)) / 2 : 400;
  const cy = zoom ? (Math.max(...ys) + Math.min(...ys)) / 2 : 340;
  const left = (x: number) => 50 + (x - cx) * scale / 8;
  const top = (y: number) => 50 + (y - cy) * scale / 6.8;
  const travel = { duration: reduced ? 0 : 0.48, ease: "easeInOut" as const };

  return (
    <div className={styles.map} onKeyDown={e => { if (e.key === "Escape") setActive(null); }}>
      <div className={styles.tools}>
        <ul className={styles.legend} aria-label="Partner tiers">
          {["Flagship", "Key", "Neighborhood"].map(label => (
            <li key={label}><span aria-hidden="true" data-tier={label} />{label}</li>
          ))}
        </ul>
        <select aria-label="Zoom to a borough" value={area} onChange={e => { setActive(null); setArea(e.target.value); }}>
          {["All boroughs", ...boroughs].map(name => <option key={name}>{name}</option>)}
        </select>
      </div>
      <div className={styles.layout}>
        <div className={styles.scene} data-zoom={zoom}>
          <div className={styles.crop}>
            <motion.div className={styles.land} initial={false}
              animate={{ x: (left(400) - 50) + "%", y: (top(340) - 50) + "%", scale }} transition={travel} />
          </div>
          {!zoom && <h3 className={styles.city}>Citywide</h3>}
          {local.map(p => {
            const [x, y] = positions[p.id];
            const props = {
              className: styles.partner,
              "aria-label": p.name,
              "aria-description": tier(p) + " partner · " + p.sector,
              "data-tier": tier(p),
              "data-active": p.id === active,
              initial: false as const,
              animate: { left: left(x) + "%", top: top(y) + "%" },
              transition: travel,
              onMouseEnter: () => setActive(p.id),
              onMouseLeave: () => setActive(null),
              onFocus: () => setActive(p.id),
              onBlur: () => setActive(null),
            };
            const detail = p.detail;
            return detail ? (
              <motion.button key={p.id} {...props} type="button" aria-haspopup="dialog"
                onClick={() => { setActive(null); onSelect(detail); }}>
                <Mark partner={p} />
              </motion.button>
            ) : (
              <motion.a key={p.id} {...props} href={p.website} target="_blank" rel="noopener noreferrer">
                <Mark partner={p} />
              </motion.a>
            );
          })}
          {preview && (
            <div className={styles.anchor} data-tier={tier(preview)} aria-hidden="true"
              data-below={top(positions[preview.id][1]) < 30}
              style={{ left: `clamp(var(--half), ${left(positions[preview.id][0])}%, 100% - var(--half))`, top: top(positions[preview.id][1]) + "%" }}>
              <motion.div className={styles.card} key={preview.id}
                initial={reduced ? false : { y: 3 }} animate={{ y: 0 }} transition={{ duration: 0.12 }}>
                <span>{preview.name}</span>
              </motion.div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

"use client";

import { motion, useReducedMotion } from "framer-motion";
import Image from "next/image";
import { useState } from "react";
import type { CommunityPartner } from "@/data";
import type { Borough, PublicPartnership } from "@/data/partnerships";
import styles from "./BoroughMap.module.css";

// Neighborhood anchors in the simplified 800 × 680 illustration. Nearby
// organizations are spaced apart so each one has its own touch target.
const positions: Record<string, [number, number]> = {
  "bayside-village-bid": [684, 247],
  "brooklyn-chamber": [355, 402],
  "chldc": [521, 377],
  "cypress-hills-fulton-bid": [473, 362],
  "atlantic-avenue-bid": [391, 353],
  "forest-avenue-bid": [152, 457],
  "siboc": [248, 486],
  "staten-island-sbdc": [183, 510],
  "sunnyside-shines": [490, 294],
  "park-slope-bid": [399, 432],
  "bronx-chamber": [589, 129],
  "third-avenue-bid": [478, 171],
  "queens-chamber": [514, 248],
  "manhattan-chamber": [400, 244],
  "si-chamber": [128, 516],
  "ldceny": [457, 435],
  "enyma": [513, 428],
  "north-flatbush-bid": [430, 386],
  "bay-ridge-bid": [330, 456],
  "camo": [209, 439],
  "qedc": [605, 324],
  "licp": [443, 270],
  "lower-east-side-partnership": [371, 301],
  "rdrc": [700, 495],
  "greater-jamaica": [658, 302],
};

const labels: Record<Borough, [number, number]> = {
  Bronx: [537, 81],
  Manhattan: [310, 198],
  Queens: [649, 356],
  Brooklyn: [428, 485],
  "Staten Island": [140, 568],
};

export type MapPartner = PublicPartnership & { website?: string; fallbackLogo?: string };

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
  const citywide = partners.filter(p => p.sector === "citywide");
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
        <p>Select a logo to explore a partnership.</p>
        <select aria-label="Zoom to a borough" value={area} onChange={e => { setActive(null); setArea(e.target.value); }}>
          {["All boroughs", ...Object.keys(labels)].map(name => <option key={name}>{name}</option>)}
        </select>
      </div>
      <div className={styles.layout}>
        <div className={styles.scene} data-zoom={zoom}>
          <div className={styles.crop}>
            <motion.div className={styles.land} initial={false}
              animate={{ x: (left(400) - 50) + "%", y: (top(340) - 50) + "%", scale }} transition={travel} />
          </div>
          {!zoom && Object.entries(labels).map(([name, [x, y]]) => (
            <span key={name} className={styles.label} data-outside={name === "Manhattan"}
              style={{ left: x / 8 + "%", top: y / 6.8 + "%" }}>{name}</span>
          ))}
          {local.map(p => {
            const [x, y] = positions[p.id];
            const props = {
              className: styles.partner,
              "aria-label": p.name,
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
            <div className={styles.anchor} aria-hidden="true"
              data-below={top(positions[preview.id][1]) < 30}
              style={{ left: `clamp(var(--half), ${left(positions[preview.id][0])}%, 100% - var(--half))`, top: top(positions[preview.id][1]) + "%" }}>
              <motion.div className={styles.card} key={preview.id}
                initial={reduced ? false : { y: 3 }} animate={{ y: 0 }} transition={{ duration: 0.12 }}>
                <span>{preview.name}</span>
              </motion.div>
            </div>
          )}
        </div>
        {!zoom && <aside className={styles.city}>
          <h3>Citywide partners</h3>
          {citywide.map(p => (
            <button type="button" key={p.id} aria-label={p.name} aria-haspopup="dialog" onClick={() => onSelect(p)}>
              <Mark partner={p} />{p.shortName}<span aria-hidden="true">→</span>
            </button>
          ))}
        </aside>}
      </div>
    </div>
  );
}

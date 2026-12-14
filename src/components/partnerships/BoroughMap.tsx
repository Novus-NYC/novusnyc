"use client";

import { motion, useReducedMotion } from "framer-motion";
import Image from "next/image";
import { useState } from "react";
import type { Borough, PublicPartnership } from "@/data/partnerships";
import styles from "./BoroughMap.module.css";

// Neighborhood anchors in the simplified 800 × 680 illustration. Nearby
// organizations are spaced apart so each one has its own touch target.
const pins: Record<string, [number, number]> = {
  "bayside-village-bid": [684, 247],
  "brooklyn-chamber": [354, 406],
  "chldc": [505, 375],
  "cypress-hills-fulton-bid": [467, 375],
  "atlantic-avenue-bid": [392, 352],
  "forest-avenue-bid": [175, 458],
  "siboc": [233, 476],
  "staten-island-sbdc": [183, 510],
  "sunnyside-shines": [484, 287],
  "park-slope-bid": [395, 417],
  "bronx-chamber": [589, 129],
  "third-avenue-bid": [478, 171],
  "queens-chamber": [514, 248],
  "manhattan-chamber": [394, 260],
  "si-chamber": [128, 516],
  "ldceny": [466, 420],
  "enyma": [508, 418],
  "north-flatbush-bid": [426, 374],
  "bay-ridge-bid": [330, 456],
  "camo": [209, 439],
  "qedc": [605, 324],
  "licp": [442, 269],
  "lower-east-side-partnership": [380, 318],
  "rdrc": [700, 495]
};

const labels: Record<Borough, [number, number]> = {
  Bronx: [539, 92],
  Manhattan: [310, 198],
  Queens: [649, 356],
  Brooklyn: [424, 476],
  "Staten Island": [132, 557],
};

function Mark({ partner }: { partner: PublicPartnership }) {
  return (
    <span className={styles.mark}>
      {partner.logo
        ? <Image src={partner.logo} width={60} height={60} alt="" />
        : partner.monogram ?? partner.shortName[0]}
    </span>
  );
}

export default function BoroughMap({ partners, onSelect }: {
  partners: PublicPartnership[];
  onSelect: (partner: PublicPartnership) => void;
}) {
  const reduced = useReducedMotion();
  const [active, setActive] = useState<string | null>(null);
  const [area, setArea] = useState("All boroughs");
  const local = partners.filter(p => pins[p.id] && (area === "All boroughs" || p.sector === area));
  const citywide = partners.filter(p => !pins[p.id]);
  const preview = local.find(p => p.id === active);
  const zoom = area !== "All boroughs" && local.length > 0;
  const xs = local.map(p => pins[p.id][0]);
  const ys = local.map(p => pins[p.id][1]);
  const scale = zoom ? Math.min(3.7, 630 / (Math.max(...xs) - Math.min(...xs)), 400 / (Math.max(...ys) - Math.min(...ys))) : 1;
  const cx = zoom ? (Math.max(...xs) + Math.min(...xs)) / 2 : 400;
  const cy = zoom ? (Math.max(...ys) + Math.min(...ys)) / 2 : 340;
  const left = (x: number) => 50 + (x - cx) * scale / 8;
  const top = (y: number) => 50 + (y - cy) * scale / 6.8;
  const travel = { duration: reduced ? 0 : 0.48, ease: "easeInOut" as const };

  return (
    <div className={styles.map} onKeyDown={e => { if (e.key === "Escape") setActive(null); }}>
      <div className={styles.tools}>
        <p>Select a pin to explore a partnership.</p>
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
          {local.map((p, index) => {
            const [x, y] = pins[p.id];
            return (
              <motion.button key={p.id} type="button" aria-label={p.name} aria-haspopup="dialog"
                className={styles.pin} data-active={p.id === active}
                initial={false} animate={{ left: left(x) + "%", top: top(y) + "%" }} transition={travel}
                onPointerEnter={e => { if (e.pointerType !== "touch") setActive(p.id); }}
                onPointerLeave={() => setActive(null)}
                onFocus={e => { if (e.currentTarget.matches(":focus-visible")) setActive(p.id); }} onBlur={() => setActive(null)}
                onClick={() => { setActive(null); onSelect(p); }}>
                <motion.svg aria-hidden="true" viewBox="0 0 32 40"
                  initial={reduced ? false : { y: -14, opacity: 0 }}
                  whileInView={{ y: 0, opacity: 1 }} viewport={{ once: true }}
                  transition={{ type: "spring", stiffness: 320, damping: 16, delay: reduced || zoom ? 0 : index * 0.023 }}>
                  <path d="M16 38C13 35 2 24 2 16a14 14 0 1 1 28 0C30 24 19 35 16 38Z" stroke="white" strokeWidth="2" fill="currentColor" />
                  <circle cx="16" cy="16" r="5.5" fill="white" />
                </motion.svg>
              </motion.button>
            );
          })}
          {preview && (
            <div className={styles.anchor} aria-hidden="true"
              data-below={top(pins[preview.id][1]) < 30}
              style={{ left: `clamp(var(--half), ${left(pins[preview.id][0])}%, 100% - var(--half))`, top: top(pins[preview.id][1]) + "%" }}>
              <motion.div className={styles.card} key={preview.id}
                initial={reduced ? false : { opacity: 0, y: 6, scale: 0.96 }} animate={{ opacity: 1, y: 0, scale: 1 }} transition={{ duration: 0.16 }}>
                <Mark partner={preview} />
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

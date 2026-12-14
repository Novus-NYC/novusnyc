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
  "nyc-sbs": [363, 267],
  "sbrn": [434, 158],
  "aaf": [345, 322],
  "bayside-village-bid": [684, 247],
  "brooklyn-chamber": [355, 402],
  "chldc": [521, 377],
  "cypress-hills-fulton-bid": [473, 362],
  "atlantic-avenue-bid": [392, 351],
  "forest-avenue-bid": [152, 457],
  "siboc": [248, 486],
  "staten-island-sbdc": [183, 510],
  "sunnyside-shines": [495, 300],
  "park-slope-bid": [406, 441],
  "bronx-chamber": [589, 129],
  "third-avenue-bid": [495, 159],
  "queens-chamber": [523, 240],
  "manhattan-chamber": [399, 213],
  "si-chamber": [128, 516],
  "ldceny": [463, 439],
  "enyma": [518, 432],
  "north-flatbush-bid": [430, 386],
  "bay-ridge-bid": [330, 456],
  "camo": [209, 439],
  "qedc": [605, 324],
  "licp": [448, 275],
  "lower-east-side-partnership": [396, 304],
  "rdrc": [700, 495],
  "greater-jamaica": [658, 302],
};

const boroughColors = {
  Manhattan: "#ffcf72",
  "Staten Island": "#c7b1da",
  Bronx: "#f2a399",
  Queens: "#b5d7c7",
  Brooklyn: "#f5b78b",
};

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
  const locations = [
    ...partners.map(partner => ({ ...partner, detail: partner })),
    ...(extra ? [{ ...extra, sector: "Queens", id: "greater-jamaica", detail: null }] : []),
  ];
  const local = locations.filter(p => positions[p.id]);
  const preview = local.find(p => p.id === active);
  function directory(boroughs: (keyof typeof boroughColors)[]) {
    return (
      <div className={styles.directory}>
        {boroughs.map(borough => (
          <div key={borough} style={{ color: boroughColors[borough] }}>
            <h3 className="font-display">{borough}</h3>
            <ul>
              {local.filter(p => (p.detail?.mapSector ?? p.sector) === borough).map(p => {
                const detail = p.detail;
                const props = {
                  "data-active": active === p.id,
                  onMouseEnter: () => setActive(p.id),
                  onMouseLeave: () => setActive(null),
                  onFocus: () => setActive(p.id),
                  onBlur: () => setActive(null),
                };
                return (
                  <li key={p.id}>
                    {detail ? (
                      <button {...props} type="button" aria-haspopup="dialog"
                        onClick={() => { setActive(null); onSelect(detail); }}>
                        {detail.shortName}
                      </button>
                    ) : (
                      <a {...props} href={p.website} target="_blank" rel="noopener noreferrer">{p.name}</a>
                    )}
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </div>
    );
  }

  const left = (x: number) => x / 8;
  const top = (y: number) => y / 6.8;

  return (
    <div className={styles.map} onKeyDown={e => { if (e.key === "Escape") setActive(null); }}>
      <div className={styles.tools}>
        <ul className={styles.legend} aria-label="Partner tiers">
          {["Flagship", "Key", "Neighborhood"].map(label => (
            <li key={label}><span aria-hidden="true" data-tier={label} />{label}</li>
          ))}
        </ul>
      </div>
      <div className={styles.layout}>
        {directory(["Manhattan", "Staten Island"])}
        <div className={styles.scene}>
          <div className={styles.land} />
          {local.map(p => {
            const [x, y] = positions[p.id];
            const props = {
              className: styles.partner,
              "aria-label": p.name,
              "aria-description": tier(p) + " partner · " + p.sector,
              "data-tier": tier(p),
              "data-active": p.id === active,
              style: { left: left(x) + "%", top: top(y) + "%" },
              onMouseEnter: () => setActive(p.id),
              onMouseLeave: () => setActive(null),
              onFocus: () => setActive(p.id),
              onBlur: () => setActive(null),
            };
            const detail = p.detail;
            return detail ? (
              <button key={p.id} {...props} type="button" aria-haspopup="dialog"
                onClick={() => { setActive(null); onSelect(detail); }}>
                <Mark partner={p} />
              </button>
            ) : (
              <a key={p.id} {...props} href={p.website} target="_blank" rel="noopener noreferrer">
                <Mark partner={p} />
              </a>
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
        {directory(["Bronx", "Queens", "Brooklyn"])}
      </div>
    </div>
  );
}

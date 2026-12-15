"use client";

import Link from "next/link";
import Image from "next/image";
import { useState } from "react";
import type { PublicPartnership } from "@/data/partnerships";
import styles from "./BoroughMap.module.css";
import { logoInset } from "./logoFit";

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

type MapPartner = PublicPartnership & { important?: boolean; fallbackLogo?: string };

function Mark({ partner }: { partner: Pick<MapPartner, "id" | "logo" | "name" | "fallbackLogo"> }) {
  const [failed, setFailed] = useState(false);
  const src = failed ? partner.fallbackLogo : partner.logo ?? partner.fallbackLogo;
  return (
    <span className={styles.mark} style={{ padding: logoInset(partner.id) + "%" }}>
      {src ? (
        <Image src={src} width={64} height={64} loading="eager" alt="" onError={() => setFailed(true)} />
      ) : partner.name[0]}
    </span>
  );
}

export default function BoroughMap({ partners }: { partners: MapPartner[] }) {
  const local = partners.filter(p => positions[p.id]);
  const [active, setActive] = useState<string | null>(null);
  function linkProps(id: string) {
    return {
      href: `/partners#${id}`,
      prefetch: false,
      "data-active": active === id,
      onMouseEnter: () => setActive(id),
      onMouseLeave: () => setActive(null),
      onFocus: () => setActive(id),
      onBlur: () => setActive(null),
    };
  }

  function directory(boroughs: (keyof typeof boroughColors)[]) {
    return (
      <div className={styles.directory}>
        {boroughs.map(borough => (
          <div key={borough} data-borough={borough} style={{ color: boroughColors[borough] }}>
            <h3 className="font-display">{borough}</h3>
            <ul>
              {local.filter(p => (p.mapSector ?? p.sector) === borough).map(p => (
                <li key={p.id}>
                  <Link {...linkProps(p.id)}>{p.shortName}</Link>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    );
  }

  return (
    <div className={styles.map} onKeyDown={e => { if (e.key === "Escape") setActive(null); }}>
      <div className={styles.layout}>
        {directory(["Manhattan", "Staten Island"])}
        <div className={styles.scene}>
          <div className={styles.land} />
          {local.map(p => {
            const [x, y] = positions[p.id];
            return (
              <Link key={p.id} {...linkProps(p.id)} className={styles.partner}
                aria-label={p.name} data-tier={tier(p)}
                style={{ left: x / 8 + "%", top: y / 6.8 + "%" }}>
                <Mark partner={p} />
              </Link>
            );
          })}
        </div>
        {directory(["Bronx", "Queens", "Brooklyn"])}
      </div>
    </div>
  );
}

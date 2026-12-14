"use client";

import { motion, useReducedMotion } from "framer-motion";
import Image from "next/image";
import { useEffect, useMemo, useRef, useState } from "react";
import type { PublicPartnership } from "@/data/partnerships";
import type { CommunityPartner } from "@/data";
import BoroughMap, { type MapPartner } from "./BoroughMap";
import PartnerDetail from "./PartnerDetail";
import styles from "./PartnerExplorer.module.css";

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

function connections(partner: PublicPartnership, partners: MapPartner[]) {
  return partners.flatMap(to => (to.introducedBy ?? []).flatMap(({ from, via }) => {
    if (from !== partner.id && to.id !== partner.id) return [];
    const source = partners.find(p => p.id === from);
    return source ? [{ source, to, via }] : [];
  }));
}

export default function PartnerExplorer({ partners, extra }: { partners: MapPartner[]; extra?: CommunityPartner }) {
  const reduced = useReducedMotion();
  const [selected, setSelected] = useState<MapPartner | null>(null);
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
      <BoroughMap partners={partners} extra={extra} onSelect={setSelected} />
      <dialog ref={dialog} className={styles.detail} aria-label={selected?.name}
        onClose={() => setSelected(null)}
        onClick={e => { if (e.target === e.currentTarget) dialog.current?.close(); }}>
        <div className="p-5 sm:p-8">
          <button type="button" className="mb-6 rounded text-sm font-semibold text-n-orange hover:underline" onClick={() => dialog.current?.close()}>← Back to map</button>
          {selected && (
            <motion.div key={selected.id} initial={reduced ? false : { opacity: 0, x: 14 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.25 }}>
              <PartnerDetail partner={selected} partnersById={byId} surface="dark" showIntroductions={false} />
              {selected.website && (
                <a href={selected.website} target="_blank" rel="noopener noreferrer" className="mt-4 inline-block font-semibold text-n-orange hover:underline">Visit organization ↗</a>
              )}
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

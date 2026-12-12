"use client";

import { useState } from "react";
import BridgeIllustration from "./BridgeIllustration";

type Value = { title: string; desc: string };

export default function CoreValuesBridge({ values }: { values: Value[] }) {
  const [selected, setSelected] = useState<number | null>(null);
  const [preview, setPreview] = useState<number | null>(null);
  const active = preview ?? selected;

  return (
    <div onMouseLeave={() => setPreview(null)}>
      <div className="relative">
        <BridgeIllustration active={active} />
        <div className="absolute inset-0 grid grid-cols-4" role="group" aria-label="Highlight a core value">
          {values.map(({ title }, i) => (
            <button
              type="button"
              key={title}
              aria-label={title}
              aria-pressed={selected === i}
              aria-describedby={`value-${i}`}
              className="rounded-xl"
              onMouseEnter={() => setPreview(i)}
              onFocus={() => setPreview(i)}
              onBlur={() => setPreview(null)}
              onClick={() => {
                setSelected(selected === i ? null : i);
                setPreview(null);
              }}
            />
          ))}
        </div>
      </div>
      <ol className="mt-4 grid gap-y-5 sm:grid-cols-2 lg:grid-cols-4">
        {values.map(({ title, desc }, i) => (
          <li key={title}
            onMouseEnter={() => setPreview(i)}
            className={`border-t-2 px-2 pt-4 transition-colors motion-reduce:transition-none sm:mx-3 lg:text-center ${active === i ? "border-n-orange-dark" : "border-n-border"}`}>
            <h3 className={`font-display text-xl font-bold ${active === i ? "text-n-orange-ink" : "text-n-ink"}`}>
              {title}
            </h3>
            <p id={`value-${i}`} className="mt-2 font-body text-base leading-relaxed text-n-muted">{desc}</p>
          </li>
        ))}
      </ol>
    </div>
  );
}

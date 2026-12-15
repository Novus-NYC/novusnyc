"use client";

import { autoUpdate, computePosition, detectOverflow, flip, hide, offset, shift, type Middleware, type Rect } from "@floating-ui/dom";
import { motion, useInView, useReducedMotion } from "framer-motion";
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type KeyboardEvent } from "react";
import {
  KIND_TONE,
  ROLE_LABEL,
  sectorLabel,
  type PartnerTone,
  type PublicPartnership,
} from "@/data/partnerships";
import PartnerSheet from "./PartnerSheet";
import { usePanZoom } from "./usePanZoom";
import { CENTER, NOVUS_RADIUS, VIEW_HEIGHT, VIEW_WIDTH, computeLayout, type EdgeLayout, type NodeLayout } from "./mapLayout";
import { logoInset } from "./logoFit";

const TONE_VAR: Record<PartnerTone, string> = {
  purple: "rgb(var(--color-purple))",
  orange: "rgb(var(--color-orange))",
};
const PEACH = "rgb(var(--color-orange))";

const DIM = 0.24;

// Show citywide links at rest for partners without another introduction.
// Focusing either endpoint still reveals every recorded connection.
function localConnections(edges: EdgeLayout[]) {
  const connected = new Set<string>();
  for (const edge of edges) {
    if (edge.type !== "intro" || edge.from === "nyc-sbs") continue;
    connected.add(edge.from);
    connected.add(edge.to);
  }
  return connected;
}

function edgeOpacity(edge: EdgeLayout, focusedId: string | null, connected: Set<string>) {
  if (edge.type === "spoke") return !focusedId ? 0.18 : edge.to === focusedId ? 0.48 : 0.075;
  if (edge.from === focusedId || edge.to === focusedId) {
    return focusedId === "nyc-sbs" ? 0.36 : 1;
  }
  if (edge.from === "nyc-sbs") return focusedId || connected.has(edge.to) ? 0 : 0.3;
  return focusedId ? 0.1 : 0.46;
}

// Touch devices skip the hover summary and open the full partner sheet.
const COMPACT_QUERY = "(max-width: 767px), (pointer: coarse)";

function useCompact(): boolean {
  const [compact, setCompact] = useState(() => window.matchMedia(COMPACT_QUERY).matches);
  useEffect(() => {
    const query = window.matchMedia(COMPACT_QUERY);
    const onChange = () => setCompact(query.matches);
    query.addEventListener("change", onChange);
    return () => query.removeEventListener("change", onChange);
  }, []);
  return compact;
}

// Zoomed in far enough that labels read at phone size, but never past the
// point where the whole ring height stops fitting.
function initialScale({ h, fit }: { w: number; h: number; fit: number }): number {
  return window.matchMedia(COMPACT_QUERY).matches ? Math.max(fit, Math.min(0.8, h / (VIEW_HEIGHT * 0.85))) : fit;
}

// Logos are drawn about 54px wide; the optimizer serves them at that size
// instead of the multi-hundred-kilobyte originals. The quality has to be one
// of next.config's images.qualities, or the optimizer answers 400 and every
// logo on the map breaks at once.
function optimizedLogo(src: string): string {
  if (src.endsWith(".svg")) return src;
  return `/_next/image?url=${encodeURIComponent(src)}&w=128&q=75`;
}

function monogram(partner: PublicPartnership): string {
  return partner.monogram ?? partner.shortName.split(" ").filter((word) => /^[A-Z]/.test(word)).map((word) => word[0]).join("").slice(0, 4);
}

// Keep the preview close to its partner without covering the central logo or
// its label. Both SVG elements share the pan/zoom transform.
function avoidNovus(hub: SVGGElement): Middleware {
  return {
    name: "avoidNovus",
    async fn(state) {
      const { x, y, rects: { reference, floating: { width, height } } } = state;
      const anchor = state.elements.reference.getBoundingClientRect();
      const bounds = hub.getBoundingClientRect();
      const center = {
        x: reference.x + bounds.left - anchor.left,
        y: reference.y + bounds.top - anchor.top,
        width: bounds.width,
        height: bounds.height,
      };
      const gap = 14;
      const clear = (left: number, top: number, rect: Rect) =>
        left <= rect.x - width - gap || left >= rect.x + rect.width + gap ||
        top <= rect.y - height - gap || top >= rect.y + rect.height + gap;
      const overflow = await detectOverflow(state, { padding: 12 });
      if (clear(x, y, center) && Object.values(overflow).every(value => value <= 0)) return {};

      // Try sliding against the edges of either obstacle. Prefer a fully
      // visible card, then the shortest move from Floating UI's placement.
      const obstacles = [center, reference];
      const xs = [x, x + overflow.left, x - overflow.right, ...obstacles.flatMap(r => [r.x - width - gap, r.x + r.width + gap])];
      const ys = [y, y + overflow.top, y - overflow.bottom, ...obstacles.flatMap(r => [r.y - height - gap, r.y + r.height + gap])];
      let best = { x, y };
      let leastClipped = Infinity;
      let shortest = Infinity;
      for (const left of xs) {
        for (const top of ys) {
          if (!obstacles.every(rect => clear(left, top, rect))) continue;
          const dx = left - x;
          const dy = top - y;
          const clipped = Math.max(0, overflow.left - dx, overflow.right + dx)
            + Math.max(0, overflow.top - dy, overflow.bottom + dy);
          const distance = Math.hypot(dx, dy);
          if (clipped < leastClipped || (clipped === leastClipped && distance < shortest)) {
            best = { x: left, y: top };
            leastClipped = clipped;
            shortest = distance;
          }
        }
      }
      return best;
    },
  };
}

export default function IntroductionMap({ partners }: { partners: PublicPartnership[] }) {
  const reduced = useReducedMotion() ?? false;
  const frameRef = useRef<HTMLDivElement>(null);
  const inView = useInView(frameRef, { once: true, amount: 0.2 });
  const drawn = reduced || inView;
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const focusedId = hoveredId ?? selectedId;
  // A cursor crossing the ring passes over several circles. Settling for a
  // moment before the panel changes keeps a fast pass from flashing through
  // half the roster, and the longer grace on the way out stops the gap
  // between a circle and its label from closing the panel.
  const hoverTarget = useRef<string | null>(null);
  const hoverTimer = useRef<number | undefined>(undefined);
  const hover = useCallback((id: string | null) => {
    if (hoverTarget.current === id) return;
    hoverTarget.current = id;
    window.clearTimeout(hoverTimer.current);
    hoverTimer.current = window.setTimeout(() => setHoveredId(id), id ? 70 : 260);
  }, []);
  useEffect(() => () => window.clearTimeout(hoverTimer.current), []);
  const [sheetId, setSheetId] = useState<string | null>(null);
  const compact = useCompact();
  const svgRef = useRef<SVGSVGElement>(null);
  const sceneRef = useRef<SVGGElement>(null);
  const anchorRef = useRef<SVGCircleElement>(null);
  const hubRef = useRef<SVGGElement>(null);
  const cardRef = useRef<HTMLDivElement>(null);
  const { zoomedIn, zoomBy, showAll, centreOn, reveal } = usePanZoom({
    svgRef,
    sceneRef,
    width: VIEW_WIDTH,
    height: VIEW_HEIGHT,
    maxScale: 2,
    initialScale,
    focus: CENTER,
    reduced,
  });

  const byId = useMemo(() => new Map(partners.map((partner) => [partner.id, partner])), [partners]);
  const layout = useMemo(
    () =>
      computeLayout(
        partners.map((partner) => ({
          id: partner.id,
          shortName: partner.shortName,
          sector: partner.mapSector ?? (partner.sector === "citywide" ? "Manhattan" : partner.sector),
          depth: partner.depth,
          introducedBy: partner.introducedBy,
        })),
      ),
    [partners],
  );
  const nodeById = useMemo(() => new Map(layout.nodes.map((node) => [node.id, node])), [layout]);
  const connected = useMemo(() => localConnections(layout.edges), [layout]);
  const ringIndex = useMemo(() => new Map(layout.order.map((id, index) => [id, index])), [layout]);

  const drawDelay = (index: number) => (reduced ? 0 : 0.15 + index * 0.03);
  useEffect(() => {
    const fromHash = () => {
      const id = window.location.hash.slice(1);
      const node = layout.nodes.find((candidate) => candidate.id === id);
      if (!node) return;
      setSelectedId(id);
      centreOn(node);
      frameRef.current?.scrollIntoView({ block: "start" });
      if (window.matchMedia(COMPACT_QUERY).matches) setSheetId(id);
    };
    fromHash();
    window.addEventListener("hashchange", fromHash);
    return () => window.removeEventListener("hashchange", fromHash);
  }, [layout, centreOn]);

  useEffect(() => {
    if (!focusedId || sheetId) return;
    const onKey = (event: globalThis.KeyboardEvent) => {
      if (event.key === "Escape") {
        setHoveredId(null);
        setSelectedId(null);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [focusedId, sheetId]);

  const neighbors = useMemo(() => {
    if (!focusedId) return null;
    const set = new Set<string>([focusedId, "novus"]);
    for (const edge of layout.edges) {
      if (edge.type === "spoke") continue;
      if (edge.from === focusedId) set.add(edge.to);
      if (edge.to === focusedId) set.add(edge.from);
    }
    return set;
  }, [focusedId, layout]);

  const selectNode = (id: string) => {
    setSelectedId(id);
    setSheetId(id);
  };
  const closeSheet = useCallback(() => {
    const node = sheetId ? nodeById.get(sheetId) : undefined;
    setSheetId(null);
    if (!node) return;
    reveal({ x0: node.x - node.r, y0: node.y - node.r, x1: node.x + node.r, y1: node.y + node.r });
  }, [nodeById, reveal, sheetId]);

  const onNodeKey = (id: string) => (event: KeyboardEvent<SVGGElement>) => {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      selectNode(id);
    }
  };

  const nodeOpacity = (id: string) => (!neighbors || neighbors.has(id) ? 1 : DIM);
  const fade = reduced ? "" : "transition-opacity duration-[250ms] ease-out";
  const mapControls = [
    { label: "Zoom in", onClick: () => zoomBy(1.4), path: "M10 4 V16 M4 10 H16" },
    { label: "Zoom out", onClick: () => zoomBy(1 / 1.4), path: "M4 10 H16" },
    { label: "Show the whole map", onClick: showAll, path: "M4 8 V4 H8 M12 4 H16 V8 M16 12 V16 H12 M8 16 H4 V12" },
  ];

  const focused = focusedId ? byId.get(focusedId) : undefined;
  const showPreview = !compact && !sheetId && !!focused;
  useLayoutEffect(() => {
    const anchor = anchorRef.current;
    const hub = hubRef.current;
    const card = cardRef.current;
    const node = focusedId && nodeById.get(focusedId);
    if (!showPreview || !anchor || !card || !node || !hub) return;

    const dx = node.x - CENTER.x;
    const dy = node.y - CENTER.y;
    const placement = Math.abs(dx) / VIEW_WIDTH > Math.abs(dy) / VIEW_HEIGHT
      ? dx < 0 ? "right" : "left"
      : dy < 0 ? "bottom" : "top";
    let disposed = false;
    const stop = autoUpdate(anchor, card, () => {
      void computePosition(anchor, card, {
        placement,
        middleware: [
          offset(20),
          flip({ padding: 12, fallbackAxisSideDirection: "end" }),
          shift({ padding: 12 }),
          avoidNovus(hub),
          hide(),
        ],
      }).then(({ x, y, middlewareData }) => {
        if (disposed) return;
        card.style.transform = `translate3d(${Math.round(x)}px, ${Math.round(y)}px, 0)`;
        card.style.visibility = middlewareData.hide?.referenceHidden ? "hidden" : "visible";
      });
    }, { animationFrame: true });
    return () => {
      disposed = true;
      stop();
    };
  }, [focusedId, nodeById, showPreview]);

  return (
    <div ref={frameRef} className="scroll-mt-20">
      <div
        className="relative overflow-hidden"
        style={compact ? { height: "min(74svh, 760px)" } : { aspectRatio: `${VIEW_WIDTH} / ${VIEW_HEIGHT}` }}
      >
      <svg
        ref={svgRef}
        className={`block h-full w-full touch-none select-none ${zoomedIn ? "cursor-grab active:cursor-grabbing" : ""}`}
        role="group"
        aria-label="Map of the organizations that introduce Novus to small businesses, and who introduced whom"
      >
        <defs>
          <radialGradient id="pmap-glow">
            <stop offset="0%" style={{ stopColor: PEACH, stopOpacity: 0.2 }} />
            <stop offset="55%" style={{ stopColor: PEACH, stopOpacity: 0.07 }} />
            <stop offset="100%" style={{ stopColor: PEACH, stopOpacity: 0 }} />
          </radialGradient>
          <clipPath id="pmap-novus-clip">
            <circle cx={CENTER.x} cy={CENTER.y} r={NOVUS_RADIUS - 8} />
          </clipPath>
          {layout.nodes.map((node) => (
            <clipPath key={node.id} id={`pmap-clip-${node.id}`}>
              <circle cx={node.x} cy={node.y} r={node.r - 4} />
            </clipPath>
          ))}
        </defs>

        <rect x={0} y={0} width="100%" height="100%" fill="transparent" onClick={() => setSelectedId(null)} />

        <g ref={sceneRef}>

        <g aria-hidden="true" className={`pointer-events-none ${fade}`} style={{ opacity: focusedId ? 0 : 1 }}>
          {layout.sectorLabels.map((label) => (
            <text
              key={label.sector}
              x={label.x}
              y={label.y}
              textAnchor="middle"
              transform={label.rotate ? `rotate(${label.rotate} ${label.x} ${label.y})` : undefined}
              className="fill-white/35 font-body text-[11px] font-bold uppercase tracking-[0.2em]"
            >
              {label.sector}
            </text>
          ))}
        </g>

        <g aria-hidden="true" className="pointer-events-none">
          <circle cx={CENTER.x} cy={CENTER.y} r={NOVUS_RADIUS + 46} fill="url(#pmap-glow)" />
          {layout.edges.map((edge) => {
            if (edge.type === "spoke") {
              const index = ringIndex.get(edge.to) ?? 0;
              return (
                <g key={edge.key} className={fade} style={{ opacity: edgeOpacity(edge, focusedId, connected) }}>
                  <motion.path
                    d={edge.d}
                    fill="none"
                    stroke="white"
                    strokeWidth={1.2}
                    initial={{ pathLength: reduced ? 1 : 0 }}
                    animate={{ pathLength: drawn ? 1 : 0 }}
                    transition={{ duration: reduced ? 0 : 0.55, delay: drawDelay(index), ease: "easeOut" }}
                  />
                </g>
              );
            }
            const directed = focusedId !== "nyc-sbs" && (edge.from === focusedId || edge.to === focusedId);
            return (
              <g key={edge.key} className={fade} style={{ opacity: edgeOpacity(edge, focusedId, connected) }}>
                <path
                  d={edge.d}
                  fill="none"
                  stroke={PEACH}
                  strokeWidth={directed ? 1.8 : 1.2}
                  strokeDasharray={directed ? "5 5" : undefined}
                  strokeLinecap="round"
                />
                {edge.arrow && (
                  <path
                    d={edge.arrow}
                    fill={PEACH}
                    className={fade}
                    style={{ opacity: directed ? 1 : 0 }}
                  />
                )}
              </g>
            );
          })}
        </g>

        <MapFlowDots nodes={layout.nodes} drawn={drawn} reduced={reduced} focusedId={focusedId} />

        <g ref={hubRef} aria-hidden="true" className={`pointer-events-none ${fade}`} style={{ opacity: nodeOpacity("novus") }}>
          <circle cx={CENTER.x} cy={CENTER.y} r={NOVUS_RADIUS} fill="rgb(var(--color-dark))" stroke={PEACH} strokeOpacity={0.85} strokeWidth={2} />
          <image
            href="/logo.png"
            x={CENTER.x - (NOVUS_RADIUS - 13)}
            y={CENTER.y - (NOVUS_RADIUS - 13)}
            width={(NOVUS_RADIUS - 13) * 2}
            height={(NOVUS_RADIUS - 13) * 2}
            preserveAspectRatio="xMidYMid meet"
            clipPath="url(#pmap-novus-clip)"
          />
          <text x={CENTER.x} y={CENTER.y + NOVUS_RADIUS + 22} textAnchor="middle" className="pmap-halo fill-white font-display text-[15px] font-bold">
            Novus
          </text>
        </g>

        {layout.nodes.map((node) => {
          const partner = byId.get(node.id);
          if (!partner) return null;
          const tone = TONE_VAR[KIND_TONE[partner.kind]];
          const isFocused = node.id === focusedId;
          const roles = partner.roles.map((role) => ROLE_LABEL[role]).join(", ");
          return (
            <g
              key={node.id}
              role="button"
              tabIndex={0}
              aria-label={`${partner.name}, ${sectorLabel(partner.sector)}.${roles ? ` ${roles}.` : ""}`}
              aria-pressed={isFocused}
              aria-describedby={isFocused && showPreview ? "partner-preview" : undefined}
              className="cursor-pointer outline-none"
              onPointerEnter={(event) => {
                if (event.pointerType === "mouse") hover(node.id);
              }}
              onPointerLeave={(event) => {
                if (event.pointerType === "mouse") hover(null);
              }}
              onFocus={() => {
                setSelectedId(node.id);
                centreOn(node, true);
              }}
              onClick={(event) => {
                event.stopPropagation();
                selectNode(node.id);
              }}
              onKeyDown={onNodeKey(node.id)}
            >
              {/* Keep the background grid out of dimmed logos. */}
              <circle cx={node.x} cy={node.y} r={node.r + 1} fill="rgb(var(--color-dark))" />
              <g className={fade} style={{ opacity: nodeOpacity(node.id) }}>
                <circle
                  ref={isFocused ? anchorRef : null}
                  cx={node.x}
                  cy={node.y}
                  r={node.r}
                  fill="white"
                  stroke={isFocused ? PEACH : tone}
                  strokeWidth={isFocused ? 5 : 2.5}
                />
                <NodeMark partner={partner} node={node} />
              </g>
              {(isFocused ? !showPreview : node.label.visible && (!neighbors || neighbors.has(node.id))) && (
                <text
                  x={node.label.x}
                  y={node.label.y}
                  textAnchor={node.label.anchor}
                  className={`pointer-events-none pmap-halo fill-white font-body ${partner.depth === "deep" ? "font-semibold" : "font-medium"}`}
                  style={{ fontSize: node.label.fontSize }}
                >
                  {node.label.lines.map((line, index) => (
                    <tspan key={line} x={node.label.x} dy={index === 0 ? 0 : node.label.fontSize * 1.2}>
                      {line}
                    </tspan>
                  ))}
                </text>
              )}
            </g>
          );
        })}

        </g>
      </svg>

      {showPreview && focused && (
        <div key={focused.id} ref={cardRef} role="tooltip" id="partner-preview"
          className="pointer-events-none invisible absolute left-0 top-0 z-10 w-[min(320px,39%)]">
          <motion.div
            initial={reduced ? false : { opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.12 }}
            className="rounded-2xl border border-white/15 bg-n-dark/95 p-3 shadow-xl backdrop-blur-md lg:p-4"
          >
            <p className="font-body text-xs font-semibold uppercase tracking-widest text-n-orange">{sectorLabel(focused.sector)}</p>
            <h3 className="mt-1 font-display text-base font-bold leading-tight text-white lg:text-lg lg:leading-tight">{focused.name}</h3>
            <p className="mt-2 line-clamp-4 font-body text-sm leading-5 text-white/85 lg:line-clamp-none lg:leading-relaxed">{focused.summary}</p>
          </motion.div>
        </div>
      )}

      {!compact && (
        <div className="absolute bottom-3 right-3 flex flex-col overflow-hidden rounded-xl border border-white/15 bg-n-dark/85 backdrop-blur-sm">
          {mapControls.map((control, index) => (
            <button
              key={control.label}
              type="button"
              onClick={control.onClick}
              aria-label={control.label}
              title={control.label}
              className={`flex h-11 w-11 items-center justify-center text-white/85 transition-colors hover:bg-white/10 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-white/70 ${index > 0 ? "border-t border-white/10" : ""}`}
            >
              <svg width="20" height="20" viewBox="0 0 20 20" aria-hidden="true">
                <path d={control.path} fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </button>
          ))}
        </div>
      )}
      </div>

      {/* On a phone the ring is zoomed until its full height fills the frame,
          which puts the bottom row of labels right at the edge. Anything laid
          over the frame there covers names, so the hint and controls sit in a
          bar underneath instead. */}
      {compact && (
        <div className="mt-3 flex items-center justify-between gap-3 px-4">
          <p className="font-body text-xs text-white/60">Drag to explore, pinch to zoom, tap an organization</p>
          <div className="flex shrink-0 overflow-hidden rounded-xl border border-white/15 bg-n-dark/85">
            {mapControls.map((control, index) => (
              <button
                key={control.label}
                type="button"
                onClick={control.onClick}
                aria-label={control.label}
                title={control.label}
                className={`flex h-11 w-11 items-center justify-center text-white/85 transition-colors hover:bg-white/10 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-white/70 ${index > 0 ? "border-l border-white/10" : ""}`}
              >
                <svg width="20" height="20" viewBox="0 0 20 20" aria-hidden="true">
                  <path d={control.path} fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </button>
            ))}
          </div>
        </div>
      )}

      {sheetId && byId.get(sheetId) && (
        <PartnerSheet partner={byId.get(sheetId) as PublicPartnership} partnersById={byId} onClose={closeSheet} />
      )}
    </div>
  );
}

// The globe uses a few travelling pulses to show movement through the network.
// Keeping this to eight dots and advancing them from one requestAnimationFrame
// loop preserves that cue without asking the browser to animate every spoke.
function MapFlowDots({
  nodes,
  drawn,
  reduced,
  focusedId,
}: {
  nodes: NodeLayout[];
  drawn: boolean;
  reduced: boolean;
  focusedId: string | null;
}) {
  const dotRefs = useRef<Array<SVGCircleElement | null>>([]);
  const routes = useMemo(() => {
    const candidates = focusedId ? nodes.filter((node) => node.id === focusedId) : nodes;
    const stride = Math.max(1, Math.ceil(candidates.length / 8));
    return candidates.filter((_, index) => index % stride === 0).slice(0, 8);
  }, [focusedId, nodes]);

  useEffect(() => {
    if (!drawn || reduced || routes.length === 0) return;
    let frame = 0;
    let running = !document.hidden;
    const duration = 5600;

    const draw = (now: number) => {
      if (!running) return;
      routes.forEach((node, index) => {
        const dot = dotRefs.current[index];
        if (!dot) return;
        const progress = ((now + index * (duration / routes.length)) % duration) / duration;
        const dx = node.x - CENTER.x;
        const dy = node.y - CENTER.y;
        const distance = Math.hypot(dx, dy) || 1;
        const start = NOVUS_RADIUS + 8;
        const end = distance - node.r - 4;
        const traveled = start + (end - start) * progress;
        const x = CENTER.x + (dx / distance) * traveled;
        const y = CENTER.y + (dy / distance) * traveled;
        dot.setAttribute("transform", `translate(${x.toFixed(1)} ${y.toFixed(1)})`);
        dot.setAttribute("opacity", `${Math.sin(Math.PI * progress).toFixed(2)}`);
      });
      frame = requestAnimationFrame(draw);
    };

    const onVisibilityChange = () => {
      running = !document.hidden;
      if (running) frame = requestAnimationFrame(draw);
      else cancelAnimationFrame(frame);
    };

    frame = requestAnimationFrame(draw);
    document.addEventListener("visibilitychange", onVisibilityChange);
    return () => {
      running = false;
      cancelAnimationFrame(frame);
      document.removeEventListener("visibilitychange", onVisibilityChange);
    };
  }, [drawn, reduced, routes]);

  return (
    <g aria-hidden="true" className="pointer-events-none">
      {routes.map((node, index) => (
        <circle key={node.id} ref={(element) => { dotRefs.current[index] = element; }} r={2.6} fill={PEACH} opacity={0} />
      ))}
    </g>
  );
}

function NodeMark({ partner, node }: { partner: PublicPartnership; node: NodeLayout }) {
  const src = partner.logo ? optimizedLogo(partner.logo) : null;
  const [failed, setFailed] = useState<string | null>(null);
  if (src && src !== failed) {
    const radius = node.r * (1 - logoInset(partner.id) / 50);
    return (
      <image
        href={src}
        onError={() => setFailed(src)}
        x={node.x - radius}
        y={node.y - radius}
        width={radius * 2}
        height={radius * 2}
        preserveAspectRatio="xMidYMid meet"
        clipPath={`url(#pmap-clip-${node.id})`}
      />
    );
  }
  const text = monogram(partner);
  return (
    <text x={node.x} y={node.y + 3} textAnchor="middle"
      className="fill-n-ink font-display font-bold"
      style={{ fontSize: text.length > 4 ? 7.5 : 10 }}>
      {text}
    </text>
  );
}

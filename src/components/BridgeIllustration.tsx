import "./CoreValuesBridge.css";

// The four piers align with the interactive core values below.
const W = 1200;
const H = 230;
const DECK = 176;
const TOWER_TOP = 50;
const TOWERS = [150, 450, 750, 1050] as const;
const HALF = 16;
const SADDLE_Y = TOWER_TOP + 8;

type Pt = { x: number; y: number };
type Span = { p0: Pt; p1: Pt; p2: Pt };

// Quadratic Bézier with the control point centred in x, so x(t) is linear and
// a hanger at a given x lands exactly on the cable.
function cableY({ p0, p1, p2 }: Span, t: number) {
  const u = 1 - t;
  return u * u * p0.y + 2 * u * t * p1.y + t * t * p2.y;
}

function hangersFor(span: Span, deckY: number, step: number) {
  const out: Pt[] = [];
  for (let x = span.p0.x + step; x < span.p2.x - step / 2; x += step) {
    const y = cableY(span, (x - span.p0.x) / (span.p2.x - span.p0.x));
    if (y < deckY - 4) out.push({ x, y });
  }
  return out;
}

const spanPath = ({ p0, p1, p2 }: Span) => `M${p0.x} ${p0.y} Q${p1.x} ${p1.y} ${p2.x} ${p2.y}`;

function Tower({ x }: { x: number }) {
  return (
    <g transform={`translate(${x} ${TOWER_TOP})`} className="bridge-tower">
      <path className="bridge-face" d="M-14 7H14L17 151H-17Z" />
      <path className="bridge-shade" d="M7 8H14L17 151H10Z" />
      <path className="bridge-fine" d="M-14 16H14M-14 21H14M-8 117V34H5V117Z" />
      <path className="bridge-face" d="M-17 0H17V8H-17ZM-21 151H21V160H-21Z" />
    </g>
  );
}

export default function BridgeIllustration({ active = null }: { active?: number | null }) {
  const front: Span[] = TOWERS.slice(1).map((x, i) => ({
    p0: { x: TOWERS[i] + HALF, y: SADDLE_Y },
    p1: { x: (TOWERS[i] + x) / 2, y: 216 },
    p2: { x: x - HALF, y: SADDLE_Y },
  }));
  const end = TOWERS[0] - HALF;
  front.push(
    { p0: { x: 0, y: DECK }, p1: { x: end / 2, y: 140 }, p2: { x: end, y: SADDLE_Y } },
    { p0: { x: W - end, y: SADDLE_Y }, p1: { x: W - end / 2, y: 140 }, p2: { x: W, y: DECK } },
  );
  const hangers = front.flatMap(span => hangersFor(span, DECK, 18));
  const truss = Array.from({ length: W / 24 }, (_, i) => {
    const x = i * 24;
    return `M${x} ${DECK} L${x + 12} ${DECK + 12} L${x + 24} ${DECK}`;
  }).join(" ");
  return (
    <svg
      viewBox={`0 0 ${W} ${H}`}
      preserveAspectRatio="xMidYMax meet"
      aria-hidden="true"
      focusable="false"
      fill="none"
      stroke="currentColor"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="bridge-illustration w-full"
    >
      <path className="bridge-cable" d={front.map(spanPath).join(" ")} />
      <g className="bridge-hangers">
        {hangers.map(({ x, y }) => <path key={x} d={`M${x} ${y}V${DECK}`} />)}
      </g>
      {TOWERS.map((x, i) => (
        <g key={x} className={active === i ? "bridge-selected" : undefined}>
          <Tower x={x} />
        </g>
      ))}

      <g className="bridge-deck">
        <path className="bridge-face" d={`M0 ${DECK}H${W}v12H0Z`} />
        <path className="bridge-fine" d={truss} />
      </g>
    </svg>
  );
}

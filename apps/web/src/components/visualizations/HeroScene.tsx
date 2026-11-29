import { useReducedMotion } from 'framer-motion';
import { useId } from 'react';
import { AnimatedPath } from '../motion/AnimatedPath.tsx';
import { CargoShip } from './Ships.tsx';

// A quadratic curve between two points. The same numbers drive the line and the ship, so they
// cannot drift apart.
const ROUTE = 'M 90 330 Q 400 60 710 300';
const ALT_ROUTE = 'M 90 330 Q 330 430 710 300';
// Where the ship rests when motion is reduced: the middle of the curve, tilted along it.
const REST = { x: 400, y: 187, deg: -3 };

const PORTS = [
  { x: 90, y: 330, label: 'Origin' },
  { x: 710, y: 300, label: 'Destination' },
];
const NETWORK = [
  'M 90 330 Q 200 250 300 230',
  'M 300 230 Q 430 200 520 250',
  'M 520 250 Q 620 270 710 300',
  'M 300 230 Q 340 330 420 360',
  'M 420 360 Q 560 380 710 300',
];
const NODES = [
  [300, 230],
  [520, 250],
  [420, 360],
];

/**
 * Original animated maritime illustration: deep ocean, a faint network, two ports, a route that
 * draws itself and a cargo ship that follows it. It is an illustration, not vessel tracking, and
 * says so in its caption. `incident` adds an amber alert marker and the dashed alternative route.
 */
export default function HeroScene({
  incident = false,
  className = '',
  caption = true,
}: {
  incident?: boolean;
  className?: string;
  caption?: boolean;
}) {
  const reduce = useReducedMotion();
  const uid = useId().replace(/:/g, '');
  const sea = `sea-${uid}`;
  const glow = `glow-${uid}`;

  return (
    <figure className={`m-0 ${className}`}>
      <svg
        viewBox="0 0 800 460"
        role="img"
        aria-label="Illustration of a cargo ship following a sea route between two ports. Illustrative shipment route, not live tracking."
        className="h-auto w-full rounded-2xl"
      >
        <defs>
          <linearGradient id={sea} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#0b1020" />
            <stop offset="1" stopColor="#17265a" />
          </linearGradient>
          <radialGradient id={glow} cx="0.5" cy="0.35" r="0.6">
            <stop offset="0" stopColor="#6d5dfb" stopOpacity="0.35" />
            <stop offset="1" stopColor="#6d5dfb" stopOpacity="0" />
          </radialGradient>
        </defs>
        <rect width="800" height="460" fill={`url(#${sea})`} />
        <rect width="800" height="460" fill={`url(#${glow})`} />

        <g stroke="#ffffff" strokeOpacity="0.07" strokeWidth="1">
          {[80, 160, 240, 320, 400].map((y) => (
            <line key={y} x1="0" x2="800" y1={y} y2={y} />
          ))}
          {[100, 200, 300, 400, 500, 600, 700].map((x) => (
            <line key={x} y1="0" y2="460" x1={x} x2={x} />
          ))}
        </g>

        <g stroke="#66a0ff" strokeOpacity="0.35" strokeWidth="1.5" fill="none">
          {NETWORK.map((d) => (
            <path key={d} d={d} />
          ))}
        </g>
        {NODES.map(([x, y]) => (
          <circle key={`${x}-${y}`} cx={x} cy={y} r="4" fill="#66a0ff" fillOpacity="0.8" />
        ))}

        {incident && (
          <path
            d={ALT_ROUTE}
            fill="none"
            stroke="#f5be61"
            strokeWidth="2.5"
            strokeDasharray="8 8"
            strokeLinecap="round"
          />
        )}

        <AnimatedPath
          d={ROUTE}
          stroke="#36d6c3"
          strokeWidth={3.5}
          inView={false}
          duration={2.2}
          delay={0.3}
        />

        {PORTS.map((p) => (
          <g key={p.label}>
            <circle cx={p.x} cy={p.y} r="14" fill="#36d6c3" fillOpacity="0.18" />
            <circle cx={p.x} cy={p.y} r="6" fill="#36d6c3" stroke="#0b1020" strokeWidth="2" />
            <text
              x={p.x}
              y={p.y + 32}
              textAnchor="middle"
              fill="#a5aec5"
              fontSize="14"
              fontFamily="Inter, sans-serif"
            >
              {p.label}
            </text>
          </g>
        ))}

        {incident && (
          <g>
            <circle cx="400" cy="187" r="16" fill="#f5be61" fillOpacity="0.2" />
            <path d="M400 177l9 16h-18z" fill="#f5be61" />
            <rect x="398.8" y="183" width="2.4" height="5" fill="#0b1020" />
            <circle cx="400" cy="190.6" r="1.3" fill="#0b1020" />
          </g>
        )}

        {reduce ? (
          <g transform={`translate(${REST.x} ${REST.y}) rotate(${REST.deg})`}>
            <CargoShip x={-30} y={-24} width={60} height={28} />
          </g>
        ) : (
          <g>
            <animateMotion
              path={ROUTE}
              dur="16s"
              begin="2.2s"
              repeatCount="indefinite"
              rotate="auto"
            />
            <CargoShip x={-30} y={-24} width={60} height={28} />
          </g>
        )}
      </svg>
      {caption && (
        <figcaption className="mt-2 text-xs text-muted">Illustrative shipment route.</figcaption>
      )}
    </figure>
  );
}

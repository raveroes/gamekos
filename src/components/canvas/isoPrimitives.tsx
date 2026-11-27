// ─── Shared 2.5D Isometric Projection & Primitives ──────────────────
export const OX = 700;
export const OY = 560;

export function iso(u: number, v: number, z = 0): [number, number] {
  return [OX + (u - v), OY + (u + v) * 0.5 - z];
}

export function pts(coords: Array<[number, number, number?]>): string {
  return coords
    .map(([u, v, z = 0]) => {
      const [x, y] = iso(u, v, z);
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(' ');
}

export function IsoBox({
  u,
  v,
  z = 0,
  w,
  d,
  h,
  topFill,
  leftFill,
  rightFill,
  stroke = '#1E293B',
  strokeWidth = 1,
}: {
  u: number;
  v: number;
  z?: number;
  w: number;
  d: number;
  h: number;
  topFill: string;
  leftFill: string;
  rightFill: string;
  stroke?: string;
  strokeWidth?: number;
}) {
  return (
    <g>
      <polygon
        points={pts([
          [u + w, v, z],
          [u + w, v + d, z],
          [u + w, v + d, z + h],
          [u + w, v, z + h],
        ])}
        fill={rightFill}
        stroke={stroke}
        strokeWidth={strokeWidth}
        strokeLinejoin="round"
      />
      <polygon
        points={pts([
          [u, v + d, z],
          [u + w, v + d, z],
          [u + w, v + d, z + h],
          [u, v + d, z + h],
        ])}
        fill={leftFill}
        stroke={stroke}
        strokeWidth={strokeWidth}
        strokeLinejoin="round"
      />
      <polygon
        points={pts([
          [u, v, z + h],
          [u + w, v, z + h],
          [u + w, v + d, z + h],
          [u, v + d, z + h],
        ])}
        fill={topFill}
        stroke={stroke}
        strokeWidth={strokeWidth}
        strokeLinejoin="round"
      />
    </g>
  );
}

export function PillLabel({
  x,
  y,
  text,
  accent = false,
  muted = false,
}: {
  x: number;
  y: number;
  text: string;
  accent?: boolean;
  muted?: boolean;
}) {
  const width = Math.max(82, text.length * 6.5 + 18);
  return (
    <g transform={`translate(${x}, ${y})`} className="pointer-events-none">
      <rect
        x={-width / 2}
        y={-11}
        width={width}
        height={20}
        rx={10}
        fill={muted ? '#1E293B' : '#0F172A'}
        fillOpacity={0.9}
        stroke={accent ? '#F59E0B' : muted ? '#64748B' : '#FAF7F2'}
        strokeWidth={1.3}
      />
      <text
        x={0}
        y={2.5}
        textAnchor="middle"
        fill={muted ? '#94A3B8' : '#FAF7F2'}
        fontSize={9.5}
        fontWeight={800}
        letterSpacing={0.4}
      >
        {text}
      </text>
    </g>
  );
}

export function ChibiTenant({
  x,
  y,
  shirtColor,
  hairColor,
  delayMs = 0,
  walkClass,
}: {
  x: number;
  y: number;
  shirtColor: string;
  hairColor: string;
  delayMs?: number;
  walkClass?: string;
}) {
  return (
    <g transform={`translate(${x}, ${y})`}>
      <g className={walkClass} style={walkClass ? { animationDelay: `${delayMs}ms` } : undefined}>
        <ellipse cx={0} cy={2} rx={8} ry={4} fill="#1E293B" opacity={0.25} />
        <g
          className="animate-chibi-bob"
          style={{ animationDelay: `${delayMs}ms` }}
        >
          <rect
            x={-6}
            y={-15}
            width={12}
            height={14}
            rx={5}
            fill={shirtColor}
            stroke="#1E293B"
            strokeWidth={1.2}
          />
          <circle
            cx={0}
            cy={-23}
            r={8.5}
            fill="#FDE68A"
            stroke="#1E293B"
            strokeWidth={1.2}
          />
          <path
            d="M-8.5 -24 C-8 -33, 8 -33, 8.5 -24 C5 -27, -5 -27, -8.5 -24 Z"
            fill={hairColor}
          />
          <circle cx={-3} cy={-22.5} r={1.1} fill="#1E293B" />
          <circle cx={3} cy={-22.5} r={1.1} fill="#1E293B" />
        </g>
      </g>
    </g>
  );
}

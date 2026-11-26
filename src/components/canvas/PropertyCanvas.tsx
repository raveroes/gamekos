import { useMemo } from 'react';
import {
  TransformComponent,
  TransformWrapper,
  useControls,
} from 'react-zoom-pan-pinch';
import { Minus, Plus, RotateCcw } from 'lucide-react';
import { FACILITY_CATALOG, ORNAMENT_CATALOG } from '../../data/catalog';
import { calcActualRent, calcMaxMarketRent } from '../../lib/rent';
import { useGameStore } from '../../store/useGameStore';
import type { FacilityId, Room } from '../../types/game';

export interface PropertyCanvasProps {
  /** ID kamar yang sedang dipilih */
  selectedRoomId: string | null;
  /** Callback saat ruangan isometrik di-tap */
  onSelectRoom: (roomId: string) => void;
  /** Opsional: progres renovasi kamar (0–100) berdasarkan roomId */
  renovationProgressByRoom?: Record<string, number>;
  /** Opsional: sisa waktu konstruksi fasilitas berdasarkan FacilityId */
  facilityConstructionTimers?: Partial<Record<FacilityId, number>>;
}

// ── Proyeksi Isometrik 2.5D (2:1) ───────────────────────────────────
// u: kanan-bawah, v: kiri-bawah, z: atas
const OX = 460;
const OY = 560;

function iso(u: number, v: number, z = 0): [number, number] {
  return [OX + (u - v), OY + (u + v) * 0.5 - z];
}

function pts(coords: Array<[number, number, number?]>): string {
  return coords
    .map(([u, v, z = 0]) => {
      const [x, y] = iso(u, v, z);
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(' ');
}

function formatRupiahCompact(value: number): string {
  const sign = value < 0 ? '-' : '';
  const abs = Math.abs(value);
  if (abs >= 1_000_000_000) {
    const num = (abs / 1_000_000_000).toFixed(2).replace(/\.?0+$/, '').replace('.', ',');
    return `${sign}Rp ${num} M`;
  }
  if (abs >= 1_000_000) {
    const num = (abs / 1_000_000).toFixed(1).replace(/\.0$/, '').replace('.', ',');
    return `${sign}Rp ${num} jt`;
  }
  if (abs >= 1_000) {
    return `${sign}Rp ${Math.round(abs / 1_000).toLocaleString('id-ID')} rb`;
  }
  return `${sign}Rp ${Math.round(abs).toLocaleString('id-ID')}`;
}

function ZoomControls() {
  const { zoomIn, zoomOut, resetTransform } = useControls();

  return (
    <div
      role="group"
      aria-label="Kontrol Zoom Kanvas"
      className="absolute top-[148px] right-3 z-20 flex flex-col gap-1.5"
    >
      <button
        type="button"
        onClick={() => zoomIn(0.25)}
        aria-label="Perbesar"
        className="w-9 h-9 rounded-xl bg-[#FAF7F2] border-[1.5px] border-[#E2D9C8] border-b-4 text-[#1E293B] flex items-center justify-center shadow-sm hover:bg-[#F2ECE1] active:translate-y-0.5 transition cursor-pointer"
      >
        <Plus className="w-4 h-4" />
      </button>
      <button
        type="button"
        onClick={() => zoomOut(0.25)}
        aria-label="Perkecil"
        className="w-9 h-9 rounded-xl bg-[#FAF7F2] border-[1.5px] border-[#E2D9C8] border-b-4 text-[#1E293B] flex items-center justify-center shadow-sm hover:bg-[#F2ECE1] active:translate-y-0.5 transition cursor-pointer"
      >
        <Minus className="w-4 h-4" />
      </button>
      <button
        type="button"
        onClick={() => resetTransform()}
        aria-label="Reset View"
        title="Reset"
        className="w-9 h-9 rounded-xl bg-[#FAF7F2] border-[1.5px] border-[#E2D9C8] border-b-4 text-[#1E293B] flex items-center justify-center shadow-sm hover:bg-[#F2ECE1] active:translate-y-0.5 transition cursor-pointer"
      >
        <RotateCcw className="w-3.5 h-3.5" />
      </button>
    </div>
  );
}

// ── Komponen Bantu Primitif 3D Isometrik ────────────────────────────
function IsoBox({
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
      {/* Sisi kanan-depan (u + w) */}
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
      {/* Sisi kiri-depan (v + d) */}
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
      {/* Sisi atas (z + h) */}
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

function IsoTree({ u, v, scale = 1 }: { u: number; v: number; scale?: number }) {
  const [cx, cy] = iso(u, v, 0);
  return (
    <g transform={`translate(${cx}, ${cy}) scale(${scale})`}>
      <ellipse cx={0} cy={4} rx={22} ry={11} fill="#4D7C5B" opacity={0.45} />
      <rect x={-4} y={-22} width={8} height={24} rx={3} fill="#78350F" />
      <circle cx={-11} cy={-26} r={14} fill="#3F7D4C" />
      <circle cx={11} cy={-25} r={13} fill="#4B9259" />
      <circle cx={0} cy={-36} r={16} fill="#5AA869" />
      <circle cx={-4} cy={-40} r={7} fill="#74C282" opacity={0.7} />
    </g>
  );
}

function IsoMotorbike({ u, v, color = '#EF4444' }: { u: number; v: number; color?: string }) {
  const [cx, cy] = iso(u, v, 0);
  return (
    <g transform={`translate(${cx}, ${cy})`}>
      <ellipse cx={0} cy={3} rx={13} ry={6} fill="#1E293B" opacity={0.35} />
      <circle cx={-7} cy={0} r={4} fill="#0F172A" />
      <circle cx={7} cy={-2} r={4} fill="#0F172A" />
      <path d="M-9 -2 L4 -8 L10 -12 L12 -10 L6 -2 Z" fill={color} stroke="#1E293B" strokeWidth={1} />
      <rect x={-5} y={-8} width={8} height={3} rx={1.5} fill="#334155" />
    </g>
  );
}

function ChibiTenant({
  x,
  y,
  shirtColor,
  hairColor,
  delayMs = 0,
}: {
  x: number;
  y: number;
  shirtColor: string;
  hairColor: string;
  delayMs?: number;
}) {
  return (
    <g transform={`translate(${x}, ${y})`}>
      <ellipse cx={0} cy={2} rx={8} ry={4} fill="#1E293B" opacity={0.25} />
      <g
        className="animate-chibi-bob"
        style={{ animationDelay: `${delayMs}ms` }}
      >
        {/* Badan */}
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
        {/* Kepala */}
        <circle
          cx={0}
          cy={-23}
          r={8.5}
          fill="#FDE68A"
          stroke="#1E293B"
          strokeWidth={1.2}
        />
        {/* Rambut */}
        <path
          d="M-8.5 -24 C-8 -33, 8 -33, 8.5 -24 C5 -27, -5 -27, -8.5 -24 Z"
          fill={hairColor}
        />
        {/* Mata */}
        <circle cx={-3} cy={-22.5} r={1.1} fill="#1E293B" />
        <circle cx={3} cy={-22.5} r={1.1} fill="#1E293B" />
        {/* Pipi */}
        <circle cx={-5} cy={-20.5} r={1.3} fill="#FB7185" opacity={0.55} />
        <circle cx={5} cy={-20.5} r={1.3} fill="#FB7185" opacity={0.55} />
      </g>
    </g>
  );
}

function PillLabel({
  x,
  y,
  text,
  accent = false,
}: {
  x: number;
  y: number;
  text: string;
  accent?: boolean;
}) {
  const width = Math.max(76, text.length * 6.5 + 18);
  return (
    <g transform={`translate(${x}, ${y})`} className="pointer-events-none">
      <rect
        x={-width / 2}
        y={-11}
        width={width}
        height={20}
        rx={10}
        fill="#0F172A"
        fillOpacity={0.88}
        stroke={accent ? '#F59E0B' : '#FAF7F2'}
        strokeWidth={1.2}
      />
      <text
        x={0}
        y={2.5}
        textAnchor="middle"
        fill="#FAF7F2"
        fontSize={9.5}
        fontWeight={800}
        letterSpacing={0.3}
      >
        {text}
      </text>
    </g>
  );
}

// ── Konstanta Dimensi Bangunan ──────────────────────────────────────
const ROOM_W = 104;
const ROOM_D = 88;
const FLOOR_H = 86;
const ROOM_GAP = 6;

const CHIBI_SHIRTS = ['#3B82F6', '#EC4899', '#10B981', '#F59E0B', '#8B5CF6'];
const CHIBI_HAIRS = ['#1E293B', '#78350F', '#451A03', '#334155'];

export function PropertyCanvas({
  selectedRoomId,
  onSelectRoom,
  renovationProgressByRoom,
  facilityConstructionTimers,
}: PropertyCanvasProps) {
  const rooms = useGameStore(s => s.rooms);
  const facilities = useGameStore(s => s.facilities);
  const ornaments = useGameStore(s => s.ornaments);
  const landParcels = useGameStore(s => s.landParcels);

  const hasLift = facilities.some(f => f.id === 'lift' && f.built);

  // Kelompokkan kamar per lantai (Lantai 1 di bawah -> lantai tertinggi di atas)
  const floorsAscending = useMemo(() => {
    const map = new Map<number, Room[]>();
    for (const room of rooms) {
      const list = map.get(room.floor) ?? [];
      list.push(room);
      map.set(room.floor, list);
    }
    return Array.from(map.entries()).sort((a, b) => a[0] - b[0]);
  }, [rooms]);

  const maxRoomsOnFloor = Math.max(
    1,
    ...floorsAscending.map(([, list]) => list.length),
  );
  const buildingWidthU = maxRoomsOnFloor * ROOM_W + (maxRoomsOnFloor - 1) * ROOM_GAP;
  const uStart = -buildingWidthU / 2 - 20;
  const vStart = -55;
  const topFloorNum =
    floorsAscending.length > 0
      ? floorsAscending[floorsAscending.length - 1][0]
      : 1;
  const roofZ = topFloorNum * FLOOR_H;

  const isSampingOwned =
    landParcels.find(p => p.id === 'samping')?.owned ?? false;
  const isBelakangOwned =
    landParcels.find(p => p.id === 'belakang')?.owned ?? false;

  const isBuilt = (id: FacilityId) =>
    facilities.some(f => f.id === id && f.built);
  const isOrnamentBuilt = (id: (typeof ornaments)[number]['id']) =>
    ornaments.some(o => o.id === id && o.built);

  const [signX, signY] = iso(-110, 125, 0);
  const [sampingLabelX, sampingLabelY] = iso(uStart + buildingWidthU + 125, vStart + 35, 34);
  const [belakangLabelX, belakangLabelY] = iso(uStart + 65, vStart - 115, 28);

  return (
    <div
      className="relative w-full h-full bg-[#7CA382] overflow-hidden select-none"
      style={{ touchAction: 'none', overscrollBehavior: 'none' }}
    >
      <TransformWrapper
        initialScale={1.05}
        minScale={0.55}
        maxScale={2.2}
        centerOnInit={true}
        limitToBounds={false}
        wheel={{ step: 0.1 }}
        panning={{ velocityDisabled: true }}
        doubleClick={{ disabled: true }}
      >
        <ZoomControls />

        <TransformComponent
          wrapperClass="!w-full !h-full"
          contentClass="!w-full !h-full flex items-center justify-center"
          wrapperStyle={{ touchAction: 'none', overscrollBehavior: 'none' }}
        >
          <svg
            viewBox="0 0 900 1050"
            className="w-full h-full max-w-[960px] max-h-[1100px] overflow-visible"
            role="img"
            aria-label="Diorama Isometrik Kos"
          >
            <defs>
              <filter id="goldGlow" x="-20%" y="-20%" width="140%" height="140%">
                <feDropShadow dx="0" dy="0" stdDeviation="4" floodColor="#F59E0B" floodOpacity="0.9" />
              </filter>
            </defs>

            {/* ═══════════════════════════════════════════════════════
                1. HAMPARAN RUMPUT & PETAK RUMPUT LEMBUT
               ═══════════════════════════════════════════════════════ */}
            <rect x={-300} y={-200} width={1500} height={1500} fill="#7CA382" />
            <polygon
              points={pts([
                [-380, -320, 0],
                [420, -320, 0],
                [420, 260, 0],
                [-380, 260, 0],
              ])}
              fill="#86AD8C"
            />
            <polygon
              points={pts([
                [-320, -240, 0],
                [360, -240, 0],
                [360, 190, 0],
                [-320, 190, 0],
              ])}
              fill="#6F9675"
              opacity={0.45}
            />

            {/* ═══════════════════════════════════════════════════════
                2. JALAN ASPAL & MARKA DI BAGIAN BAWAH KANVAS
               ═══════════════════════════════════════════════════════ */}
            <polygon
              points={pts([
                [-460, 200, 0],
                [520, 200, 0],
                [520, 320, 0],
                [-460, 320, 0],
              ])}
              fill="#334155"
            />
            {/* Trotoar */}
            <polygon
              points={pts([
                [-460, 186, 0],
                [520, 186, 0],
                [520, 200, 0],
                [-460, 200, 0],
              ])}
              fill="#CBD5E1"
              stroke="#94A3B8"
              strokeWidth={1}
            />
            {/* Garis marka putih putus-putus */}
            {[-340, -220, -100, 20, 140, 260, 380].map(uPos => (
              <polygon
                key={uPos}
                points={pts([
                  [uPos, 256, 0],
                  [uPos + 55, 256, 0],
                  [uPos + 55, 263, 0],
                  [uPos, 263, 0],
                ])}
                fill="#F8FAFC"
                opacity={0.85}
              />
            ))}
            {/* Zebra cross */}
            {[212, 228, 244, 260, 276, 292].map(vPos => (
              <polygon
                key={vPos}
                points={pts([
                  [-160, vPos, 0],
                  [-110, vPos, 0],
                  [-110, vPos + 8, 0],
                  [-160, vPos + 8, 0],
                ])}
                fill="#F8FAFC"
                opacity={0.9}
              />
            ))}

            {/* ═══════════════════════════════════════════════════════
                3. HALAMAN PAVING UTAMA & KOLAM KECIL
               ═══════════════════════════════════════════════════════ */}
            <polygon
              points={pts([
                [uStart - 55, vStart - 18, 0],
                [uStart + buildingWidthU + 25, vStart - 18, 0],
                [uStart + buildingWidthU + 25, vStart + ROOM_D + 115, 0],
                [uStart - 55, vStart + ROOM_D + 115, 0],
              ])}
              fill="#D6D3CD"
              stroke="#B8B2A6"
              strokeWidth={2}
            />

            {/* Kolam / Taman Depan */}
            <polygon
              points={pts([
                [uStart + 10, vStart + ROOM_D + 42, 0],
                [uStart + 105, vStart + ROOM_D + 42, 0],
                [uStart + 105, vStart + ROOM_D + 90, 0],
                [uStart + 10, vStart + ROOM_D + 90, 0],
              ])}
              fill="#38BDF8"
              stroke="#A8A29E"
              strokeWidth={3}
            />
            <polygon
              points={pts([
                [uStart + 24, vStart + ROOM_D + 52, 0],
                [uStart + 70, vStart + ROOM_D + 52, 0],
                [uStart + 70, vStart + ROOM_D + 72, 0],
                [uStart + 24, vStart + ROOM_D + 72, 0],
              ])}
              fill="#7DD3FC"
              opacity={0.65}
            />

            {/* Pagar Kayu Keliling */}
            {[-210, -155, -100, -45, 10, 65, 120].map(uFence => (
              <IsoBox
                key={uFence}
                u={uFence}
                v={176}
                w={40}
                d={5}
                h={14}
                topFill="#D97706"
                leftFill="#B45309"
                rightFill="#92400E"
                stroke="#78350F"
              />
            ))}

            {/* ═══════════════════════════════════════════════════════
                4. LAHAN EKSPANSI (SAMPING & BELAKANG)
               ═══════════════════════════════════════════════════════ */}
            {/* Lahan Belakang */}
            <g>
              <polygon
                points={pts([
                  [uStart - 10, vStart - 160, 0],
                  [uStart + 160, vStart - 160, 0],
                  [uStart + 160, vStart - 35, 0],
                  [uStart - 10, vStart - 35, 0],
                ])}
                fill={isBelakangOwned ? '#D6D3CD' : '#A38B6D'}
                stroke={isBelakangOwned ? '#94A3B8' : '#78350F'}
                strokeWidth={2}
                strokeDasharray={isBelakangOwned ? undefined : '6 4'}
              />
              {!isBelakangOwned && (
                <PillLabel
                  x={belakangLabelX}
                  y={belakangLabelY}
                  text="LAHAN EKSPANSI"
                />
              )}
            </g>

            {/* Lahan Samping */}
            <g>
              <polygon
                points={pts([
                  [uStart + buildingWidthU + 45, vStart - 25, 0],
                  [uStart + buildingWidthU + 225, vStart - 25, 0],
                  [uStart + buildingWidthU + 225, vStart + 165, 0],
                  [uStart + buildingWidthU + 45, vStart + 165, 0],
                ])}
                fill={isSampingOwned ? '#D6D3CD' : '#9E8568'}
                stroke={isSampingOwned ? '#94A3B8' : '#78350F'}
                strokeWidth={2}
                strokeDasharray={isSampingOwned ? undefined : '6 4'}
              />
              {!isSampingOwned && !isBuilt('padel') && (
                <PillLabel
                  x={sampingLabelX}
                  y={sampingLabelY}
                  text="LAHAN EKSPANSI"
                />
              )}
            </g>

            {/* ═══════════════════════════════════════════════════════
                5. FASILITAS & ORNAMEN ISOMETRIK DI HALAMAN
               ═══════════════════════════════════════════════════════ */}
            {/* Warung Kos */}
            {(isBuilt('warung') || typeof facilityConstructionTimers?.warung === 'number') && (() => {
              const wu = uStart + buildingWidthU + 62;
              const wv = vStart + 115;
              const [lx, ly] = iso(wu + 32, wv + 28, 62);
              return (
                <g>
                  <IsoBox u={wu} v={wv} w={64} d={52} h={42} topFill="#FEF3C7" leftFill="#FDE68A" rightFill="#F59E0B" />
                  {/* Tenda Warung */}
                  <polygon
                    points={pts([
                      [wu - 4, wv + 52, 34],
                      [wu + 68, wv + 52, 34],
                      [wu + 68, wv + 68, 22],
                      [wu - 4, wv + 68, 22],
                    ])}
                    fill="#EF4444"
                    stroke="#7F1D1D"
                    strokeWidth={1.2}
                  />
                  <PillLabel x={lx} y={ly} text={FACILITY_CATALOG.warung.label} accent />
                </g>
              );
            })()}

            {/* Laundry Koin */}
            {(isBuilt('laundry') || typeof facilityConstructionTimers?.laundry === 'number') && (() => {
              const lu = uStart + buildingWidthU + 62;
              const lv = vStart + 42;
              const [lx, ly] = iso(lu + 30, lv + 24, 58);
              const [wx, wy] = iso(lu + 18, lv + 48, 16);
              return (
                <g>
                  <IsoBox u={lu} v={lv} w={60} d={48} h={40} topFill="#E0F2FE" leftFill="#BAE6FD" rightFill="#38BDF8" />
                  <circle cx={wx} cy={wy} r={7} fill="#0F172A" stroke="#F8FAFC" strokeWidth={2} />
                  <circle cx={wx + 18} cy={wy + 9} r={7} fill="#0F172A" stroke="#F8FAFC" strokeWidth={2} />
                  <PillLabel x={lx} y={ly} text={FACILITY_CATALOG.laundry.label} accent />
                </g>
              );
            })()}

            {/* Parkiran Motor */}
            {(isBuilt('parkiran') || typeof facilityConstructionTimers?.parkiran === 'number') && (() => {
              const pu = uStart + 145;
              const pv = vStart + ROOM_D + 42;
              const [lx, ly] = iso(pu + 42, pv + 25, 50);
              return (
                <g>
                  {/* Tiang Kanopi */}
                  <IsoBox u={pu} v={pv} w={6} d={6} h={34} topFill="#64748B" leftFill="#475569" rightFill="#334155" />
                  <IsoBox u={pu + 78} v={pv} w={6} d={6} h={34} topFill="#64748B" leftFill="#475569" rightFill="#334155" />
                  {/* Atap Kanopi */}
                  <polygon
                    points={pts([
                      [pu - 4, pv - 4, 34],
                      [pu + 88, pv - 4, 34],
                      [pu + 88, pv + 52, 30],
                      [pu - 4, pv + 52, 30],
                    ])}
                    fill="#3B82F6"
                    fillOpacity={0.8}
                    stroke="#1E3A8A"
                    strokeWidth={1.5}
                  />
                  <IsoMotorbike u={pu + 28} v={pv + 28} color="#EF4444" />
                  <IsoMotorbike u={pu + 56} v={pv + 30} color="#F59E0B" />
                  <PillLabel x={lx} y={ly} text={FACILITY_CATALOG.parkiran.label} accent />
                </g>
              );
            })()}

            {/* Lapangan Padel */}
            {(isBuilt('padel') || typeof facilityConstructionTimers?.padel === 'number') && (() => {
              const du = uStart + buildingWidthU + 135;
              const dv = vStart + 15;
              const [lx, ly] = iso(du + 42, dv + 65, 36);
              return (
                <g>
                  <polygon
                    points={pts([
                      [du, dv, 2],
                      [du + 82, dv, 2],
                      [du + 82, dv + 125, 2],
                      [du, dv + 125, 2],
                    ])}
                    fill="#15803D"
                    stroke="#F8FAFC"
                    strokeWidth={2}
                  />
                  {/* Garis net tengah */}
                  <polyline
                    points={pts([
                      [du, dv + 62, 10],
                      [du + 82, dv + 62, 10],
                    ])}
                    stroke="#F8FAFC"
                    strokeWidth={2}
                  />
                  <PillLabel x={lx} y={ly} text={FACILITY_CATALOG.padel.label} accent />
                </g>
              );
            })()}

            {/* Ornamen: Gazebo, Air Mancur, Taman Vertikal, Papan Neon */}
            {isOrnamentBuilt('gazebo') && (() => {
              const gu = uStart - 45;
              const gv = vStart + ROOM_D + 48;
              const [lx, ly] = iso(gu + 22, gv + 22, 54);
              return (
                <g>
                  <IsoBox u={gu} v={gv} w={44} d={44} h={6} topFill="#D97706" leftFill="#B45309" rightFill="#92400E" />
                  <polygon
                    points={pts([
                      [gu - 4, gv - 4, 28],
                      [gu + 22, gv + 22, 46],
                      [gu + 48, gv - 4, 28],
                    ])}
                    fill="#B45309"
                    stroke="#78350F"
                  />
                  <polygon
                    points={pts([
                      [gu - 4, gv + 48, 28],
                      [gu + 22, gv + 22, 46],
                      [gu + 48, gv + 48, 28],
                    ])}
                    fill="#D97706"
                    stroke="#78350F"
                  />
                  <PillLabel x={lx} y={ly} text={ORNAMENT_CATALOG.gazebo.label} />
                </g>
              );
            })()}

            {isOrnamentBuilt('airMancur') && (() => {
              const [fx, fy] = iso(uStart + 58, vStart + ROOM_D + 66, 10);
              return (
                <g>
                  <circle cx={fx} cy={fy} r={14} fill="#E2D9C8" stroke="#94A3B8" strokeWidth={2} />
                  <circle cx={fx} cy={fy - 4} r={9} fill="#38BDF8" />
                  <circle cx={fx} cy={fy - 11} r={3} fill="#E0F2FE" />
                  <PillLabel x={fx} y={fy - 24} text={ORNAMENT_CATALOG.airMancur.label} />
                </g>
              );
            })()}

            {isOrnamentBuilt('tamanVertikal') && (() => {
              const tu = uStart + buildingWidthU + 30;
              const tv = vStart + 10;
              const [lx, ly] = iso(tu + 10, tv + 20, 48);
              return (
                <g>
                  <IsoBox u={tu} v={tv} w={10} d={42} h={38} topFill="#22C55E" leftFill="#16A34A" rightFill="#15803D" />
                  <PillLabel x={lx} y={ly} text={ORNAMENT_CATALOG.tamanVertikal.label} />
                </g>
              );
            })()}

            {isOrnamentBuilt('papanNeon') && (() => {
              const [nx, ny] = iso(uStart + buildingWidthU / 2, vStart + ROOM_D + 102, 26);
              return (
                <g>
                  <rect x={nx - 26} y={ny - 12} width={52} height={18} rx={4} fill="#0F172A" stroke="#F59E0B" strokeWidth={2} />
                  <text x={nx} y={ny + 1} textAnchor="middle" fill="#FDE047" fontSize={10} fontWeight={900}>
                    KOS ★
                  </text>
                </g>
              );
            })()}

            {/* ═══════════════════════════════════════════════════════
                6. BANGUNAN KOS CUTAWAY 2.5D (LANTAI 1 → ATAS)
               ═══════════════════════════════════════════════════════ */}
            {/* Tangga Sisi Kiri */}
            {floorsAscending.map(([floorNum]) => {
              const zBase = (floorNum - 1) * FLOOR_H;
              return (
                <g key={`stairs-${floorNum}`}>
                  {[0, 1, 2, 3].map(step => (
                    <IsoBox
                      key={step}
                      u={uStart - 34}
                      v={vStart + 12 + step * 14}
                      z={zBase + step * 18}
                      w={26}
                      d={14}
                      h={18}
                      topFill="#D6D3CD"
                      leftFill="#B8B2A6"
                      rightFill="#9E978B"
                      stroke="#57534E"
                    />
                  ))}
                </g>
              );
            })}

            {/* Lift Penumpang (jika sudah dibangun) */}
            {isBuilt('lift') && (
              <g>
                <IsoBox
                  u={uStart + buildingWidthU + 8}
                  v={vStart}
                  z={0}
                  w={30}
                  d={40}
                  h={roofZ + 12}
                  topFill="#CBD5E1"
                  leftFill="#93C5FD"
                  rightFill="#60A5FA"
                  stroke="#1E293B"
                />
              </g>
            )}

            {/* Lantai & Kamar Cutaway */}
            {floorsAscending.map(([floorNum, floorRooms]) => {
              const z0 = (floorNum - 1) * FLOOR_H;

              return (
                <g key={`floor-${floorNum}`}>
                  {floorRooms.map((room, idx) => {
                    const u0 = uStart + idx * (ROOM_W + ROOM_GAP);
                    const v0 = vStart;
                    const isSelected = selectedRoomId === room.id;
                    const isOccupied = room.tenants.length > 0;
                    const isCouple =
                      room.tenants.length >= 2 ||
                      room.tenants.some(t => t.isCouple);

                    const kasurLv = room.furniture.find(f => f.slot === 'kasur')?.level ?? 0;
                    const lemariLv = room.furniture.find(f => f.slot === 'lemari')?.level ?? 0;
                    const mejaLv = room.furniture.find(f => f.slot === 'meja')?.level ?? 0;
                    const acLv = room.furniture.find(f => f.slot === 'ac')?.level ?? 0;

                    const bedColor =
                      kasurLv >= 5 ? '#7C3AED' : kasurLv >= 3 ? '#0D9488' : '#3B82F6';
                    const [c1x, c1y] = iso(u0 + 54, v0 + 52, z0 + 6);
                    const [c2x, c2y] = iso(u0 + 70, v0 + 58, z0 + 6);

                    return (
                      <g
                        key={room.id}
                        onClick={() => onSelectRoom(room.id)}
                        className="cursor-pointer"
                        filter={isSelected ? 'url(#goldGlow)' : undefined}
                      >
                        {/* Ketebalan Slab Lantai Bawah */}
                        <polygon
                          points={pts([
                            [u0, v0 + ROOM_D, z0 - 6],
                            [u0 + ROOM_W, v0 + ROOM_D, z0 - 6],
                            [u0 + ROOM_W, v0 + ROOM_D, z0],
                            [u0, v0 + ROOM_D, z0],
                          ])}
                          fill="#CBD5E1"
                          stroke="#475569"
                          strokeWidth={1}
                        />
                        <polygon
                          points={pts([
                            [u0 + ROOM_W, v0, z0 - 6],
                            [u0 + ROOM_W, v0 + ROOM_D, z0 - 6],
                            [u0 + ROOM_W, v0 + ROOM_D, z0],
                            [u0 + ROOM_W, v0, z0],
                          ])}
                          fill="#94A3B8"
                          stroke="#475569"
                          strokeWidth={1}
                        />

                        {/* Lantai Kayu/Keramik Kamar */}
                        <polygon
                          points={pts([
                            [u0, v0, z0],
                            [u0 + ROOM_W, v0, z0],
                            [u0 + ROOM_W, v0 + ROOM_D, z0],
                            [u0, v0 + ROOM_D, z0],
                          ])}
                          fill={room.type === 'apartemen' || room.type === 'premium' ? '#E7DEC8' : '#D9C5A0'}
                          stroke={isSelected ? '#F59E0B' : '#78350F'}
                          strokeWidth={isSelected ? 2.5 : 1.2}
                        />

                        {/* Dinding Kiri Belakang (u) */}
                        <polygon
                          points={pts([
                            [u0, v0, z0],
                            [u0 + ROOM_W, v0, z0],
                            [u0 + ROOM_W, v0, z0 + FLOOR_H - 6],
                            [u0, v0, z0 + FLOOR_H - 6],
                          ])}
                          fill="#FAF7F2"
                          stroke={isSelected ? '#F59E0B' : '#CBD5E1'}
                          strokeWidth={isSelected ? 2 : 1.2}
                        />

                        {/* Dinding Kanan Belakang (v) */}
                        <polygon
                          points={pts([
                            [u0, v0, z0],
                            [u0, v0 + ROOM_D, z0],
                            [u0, v0 + ROOM_D, z0 + FLOOR_H - 6],
                            [u0, v0, z0 + FLOOR_H - 6],
                          ])}
                          fill="#EFE9DC"
                          stroke={isSelected ? '#F59E0B' : '#CBD5E1'}
                          strokeWidth={isSelected ? 2 : 1.2}
                        />

                        {/* Jendela di Dinding Belakang */}
                        <polygon
                          points={pts([
                            [u0 + 20, v0 + 1, z0 + 28],
                            [u0 + 48, v0 + 1, z0 + 28],
                            [u0 + 48, v0 + 1, z0 + 54],
                            [u0 + 20, v0 + 1, z0 + 54],
                          ])}
                          fill="#BAE6FD"
                          stroke="#78350F"
                          strokeWidth={1.4}
                        />

                        {/* ── Furnitur Dinamis di Dalam Kamar ─────────── */}
                        {/* Kasur */}
                        {kasurLv > 0 && (
                          <g>
                            <IsoBox
                              u={u0 + 14}
                              v={v0 + 14}
                              z={z0}
                              w={36}
                              d={24}
                              h={11}
                              topFill={bedColor}
                              leftFill="#1E3A8A"
                              rightFill="#1D4ED8"
                            />
                            {/* Bantal */}
                            <IsoBox
                              u={u0 + 16}
                              v={v0 + 18}
                              z={z0 + 11}
                              w={9}
                              d={14}
                              h={4}
                              topFill="#FFFFFF"
                              leftFill="#E2E8F0"
                              rightFill="#CBD5E1"
                            />
                          </g>
                        )}

                        {/* Lemari */}
                        {lemariLv > 0 && (
                          <IsoBox
                            u={u0 + 6}
                            v={v0 + 52}
                            z={z0}
                            w={16}
                            d={26}
                            h={38}
                            topFill="#B45309"
                            leftFill="#92400E"
                            rightFill="#78350F"
                          />
                        )}

                        {/* Meja Belajar & Kursi */}
                        {mejaLv > 0 && (
                          <IsoBox
                            u={u0 + 64}
                            v={v0 + 12}
                            z={z0}
                            w={28}
                            d={18}
                            h={14}
                            topFill="#D97706"
                            leftFill="#B45309"
                            rightFill="#92400E"
                          />
                        )}

                        {/* Unit AC */}
                        {acLv > 0 && (
                          <IsoBox
                            u={u0 + 58}
                            v={v0 + 1}
                            z={z0 + 56}
                            w={26}
                            d={8}
                            h={10}
                            topFill="#F8FAFC"
                            leftFill="#E2E8F0"
                            rightFill="#CBD5E1"
                          />
                        )}

                        {/* ── Karakter Chibi Penghuni ──────────────────── */}
                        {isOccupied && (
                          <g>
                            <ChibiTenant
                              x={c1x}
                              y={c1y}
                              shirtColor={CHIBI_SHIRTS[(idx + floorNum) % CHIBI_SHIRTS.length]}
                              hairColor={CHIBI_HAIRS[idx % CHIBI_HAIRS.length]}
                              delayMs={idx * 220}
                            />
                            {isCouple && (
                              <ChibiTenant
                                x={c2x}
                                y={c2y}
                                shirtColor={CHIBI_SHIRTS[(idx + floorNum + 2) % CHIBI_SHIRTS.length]}
                                hairColor={CHIBI_HAIRS[(idx + 1) % CHIBI_HAIRS.length]}
                                delayMs={idx * 220 + 450}
                              />
                            )}
                          </g>
                        )}

                        {/* Highlight Emas jika dipilih */}
                        {isSelected && (
                          <polygon
                            points={pts([
                              [u0, v0, z0],
                              [u0 + ROOM_W, v0, z0],
                              [u0 + ROOM_W, v0 + ROOM_D, z0],
                              [u0, v0 + ROOM_D, z0],
                            ])}
                            fill="#F59E0B"
                            fillOpacity={0.14}
                            stroke="#F59E0B"
                            strokeWidth={3}
                          />
                        )}
                      </g>
                    );
                  })}
                </g>
              );
            })}

            {/* Atap / Rooftop Bangunan */}
            <g>
              <IsoBox
                u={uStart - 6}
                v={vStart - 6}
                z={roofZ - 4}
                w={buildingWidthU + 12}
                d={ROOM_D + 12}
                h={12}
                topFill="#D97706"
                leftFill="#B45309"
                rightFill="#92400E"
                stroke="#78350F"
              />
              {/* Toren Air di Atap */}
              <IsoBox
                u={uStart + 18}
                v={vStart + 16}
                z={roofZ + 8}
                w={22}
                d={22}
                h={24}
                topFill="#38BDF8"
                leftFill="#0284C7"
                rightFill="#0369A1"
              />
            </g>

            {/* ── Floating Dark Badge di Atas Kamar (dirender setelah atap) ── */}
            <g className="pointer-events-none">
              {floorsAscending.map(([floorNum, floorRooms]) => {
                const z0 = (floorNum - 1) * FLOOR_H;
                return floorRooms.map((room, idx) => {
                  const u0 = uStart + idx * (ROOM_W + ROOM_GAP);
                  const v0 = vStart;
                  const isOccupied = room.tenants.length > 0;
                  const actualRent = calcActualRent(room, facilities, hasLift);
                  const maxRent = calcMaxMarketRent(room, hasLift);
                  const roomNumber = `${floorNum}${String(idx + 1).padStart(2, '0')}`;
                  const renovPct = renovationProgressByRoom?.[room.id];
                  const [badgeX, badgeY] = iso(
                    u0 + ROOM_W * 0.5,
                    v0 + ROOM_D * 0.35,
                    z0 + FLOOR_H + 10,
                  );

                  return (
                    <foreignObject
                      key={`badge-${room.id}`}
                      x={badgeX - 66}
                      y={badgeY - 32}
                      width={132}
                      height={44}
                      className="pointer-events-none overflow-visible"
                    >
                      <div className="flex flex-col items-center">
                        <div className="bg-slate-900/90 text-white rounded-md px-2 py-0.5 border border-amber-400/50 shadow-md text-center leading-tight min-w-[92px]">
                          <div
                            className={`text-[9.5px] font-extrabold truncate max-w-[112px] ${
                              isOccupied ? 'text-white' : 'text-emerald-300'
                            }`}
                          >
                            {typeof renovPct === 'number'
                              ? `RENOVASI ${renovPct}%`
                              : isOccupied
                                ? room.tenants.map(t => t.name).join(' & ')
                                : 'KOSONG'}
                          </div>
                          <div className="text-[8.5px] font-semibold text-amber-200 tabular-nums whitespace-nowrap">
                            #{roomNumber} •{' '}
                            {isOccupied
                              ? formatRupiahCompact(actualRent)
                              : formatRupiahCompact(maxRent)}
                          </div>
                          <div className="mt-0.5 h-1 w-full rounded-full bg-slate-700 overflow-hidden">
                            <div
                              className={`h-full ${
                                room.condition >= 70
                                  ? 'bg-emerald-400'
                                  : room.condition >= 40
                                    ? 'bg-amber-400'
                                    : 'bg-red-400'
                              }`}
                              style={{
                                width: `${Math.max(0, Math.min(100, room.condition))}%`,
                              }}
                            />
                          </div>
                        </div>
                      </div>
                    </foreignObject>
                  );
                });
              })}
            </g>

            {/* ═══════════════════════════════════════════════════════
                7. POHON, KENDARAAN & PAPAN PETUNJUK AREA
               ═══════════════════════════════════════════════════════ */}
            <IsoTree u={uStart - 95} v={vStart - 40} scale={1.15} />
            <IsoTree u={uStart - 90} v={vStart + 135} scale={1.0} />
            <IsoTree u={uStart + buildingWidthU + 240} v={vStart + 150} scale={1.1} />

            {/* Motor di Jalan / Depan */}
            <IsoMotorbike u={40} v={230} color="#3B82F6" />
            <IsoMotorbike u={125} v={275} color="#10B981" />

            {/* Papan Petunjuk Area: BLOK A • KOS UTAMA */}
            <PillLabel x={signX} y={signY} text="BLOK A • KOS UTAMA" accent />
          </svg>
        </TransformComponent>
      </TransformWrapper>
    </div>
  );
}

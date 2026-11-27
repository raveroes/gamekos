import {
  BUSINESS_CATALOG,
  LAND_CATALOG,
  SPECIAL_BUILDING_CATALOG,
} from '../../data/catalog';
import type {
  LandParcel,
  LandParcelId,
  SpecialBuilding,
  SpecialBuildingId,
} from '../../types/game';
import { ChibiTenant, IsoBox, PillLabel, iso, pts } from './isoPrimitives';

export interface IsoWorldEnvironmentProps {
  isNight: boolean;
  isDusk: boolean;
  specialBuildings: SpecialBuilding[];
  landParcels: LandParcel[];
  onTapParcel: (parcelId: string) => void;
}

const PARCEL_COORDS: Record<LandParcelId, [number, number]> = {
  tanah_ujung_kiri: [-580, -180],
  tanah_parkiran:   [-350, 230],
  tanah_perempatan: [300, 230],
  tanah_tepi_danau: [-260, 330],
  tanah_blok_timur: [860, -180],
  tanah_sudut_kota: [860, 230],
};

const COTTAGE_COORDS: Record<
  'cottage_1' | 'cottage_2' | 'cottage_3' | 'cottage_4',
  [number, number]
> = {
  cottage_1: [-200, 340],
  cottage_2: [-110, 340],
  cottage_3: [95, 340],
  cottage_4: [185, 340],
};

const URBAN_BLOCKS: Array<{
  u: number;
  v: number;
  w: number;
  d: number;
  h: number;
  roof: string;
  wallL: string;
  wallR: string;
  label?: string;
}> = [
  // Kiri Atas (Ruko & Perumahan)
  { u: -450, v: -410, w: 86, d: 84, h: 62, roof: '#2563EB', wallL: '#FEF3C7', wallR: '#FDE68A' },
  { u: -345, v: -410, w: 88, d: 84, h: 82, roof: '#475569', wallL: '#E2E8F0', wallR: '#94A3B8', label: 'KAWASAN KOTA' },
  { u: -560, v: -300, w: 92, d: 80, h: 68, roof: '#D97706', wallL: '#FAF7F2', wallR: '#E2D9C8' },
  { u: -450, v: -300, w: 86, d: 80, h: 58, roof: '#DC2626', wallL: '#F8FAFC', wallR: '#CBD5E1' },

  // Kanan Atas
  { u: 110, v: -410, w: 92, d: 84, h: 78, roof: '#2563EB', wallL: '#F1F5F9', wallR: '#CBD5E1', label: 'KAWASAN KOTA' },
  { u: 220, v: -410, w: 94, d: 84, h: 90, roof: '#475569', wallL: '#E2E8F0', wallR: '#94A3B8' },
  { u: 335, v: -410, w: 94, d: 84, h: 66, roof: '#DC2626', wallL: '#FEF3C7', wallR: '#FDE68A' },
  { u: 445, v: -310, w: 96, d: 86, h: 84, roof: '#2563EB', wallL: '#F8FAFC', wallR: '#CBD5E1' },
  { u: 445, v: -200, w: 96, d: 86, h: 70, roof: '#D97706', wallL: '#FAF7F2', wallR: '#E2D9C8' },

  // Sisi Kiri Luar
  { u: -560, v: -180, w: 94, d: 82, h: 72, roof: '#475569', wallL: '#E2E8F0', wallR: '#94A3B8' },
  { u: -560, v: -70, w: 94, d: 82, h: 64, roof: '#DC2626', wallL: '#FAF7F2', wallR: '#E2D9C8' },
  { u: -560, v: 45, w: 94, d: 82, h: 76, roof: '#2563EB', wallL: '#F1F5F9', wallR: '#CBD5E1' },

  // Sisi Kanan Luar
  { u: 450, v: -80, w: 96, d: 86, h: 80, roof: '#DC2626', wallL: '#FEF3C7', wallR: '#FDE68A', label: 'KAWASAN KOTA' },
  { u: 450, v: 35, w: 96, d: 86, h: 68, roof: '#475569', wallL: '#E2E8F0', wallR: '#94A3B8' },
];

const PEDESTRIANS: Array<{
  u: number;
  v: number;
  shirt: string;
  hair: string;
  delay: number;
}> = [
  { u: -260, v: 170, shirt: '#10B981', hair: '#1E293B', delay: 0 },
  { u: -155, v: 172, shirt: '#3B82F6', hair: '#78350F', delay: 900 },
  { u: 95, v: 172, shirt: '#EC4899', hair: '#1E293B', delay: 1800 },
  { u: 220, v: 170, shirt: '#F59E0B', hair: '#451A03', delay: 2600 },
  { u: -55, v: 65, shirt: '#8B5CF6', hair: '#1E293B', delay: 500 },
  { u: -55, v: -55, shirt: '#EF4444', hair: '#334155', delay: 1400 },
  { u: 70, v: 30, shirt: '#14B8A6', hair: '#78350F', delay: 2100 },
  { u: -185, v: 278, shirt: '#F97316', hair: '#1E293B', delay: 3200 },
  { u: 135, v: 278, shirt: '#6366F1', hair: '#451A03', delay: 3900 },
];

function IsoTree({ u, v, scale = 1 }: { u: number; v: number; scale?: number }) {
  const [cx, cy] = iso(u, v, 0);
  return (
    <g transform={`translate(${cx}, ${cy}) scale(${scale})`}>
      <ellipse cx={0} cy={4} rx={20} ry={10} fill="#3F6B4E" opacity={0.45} />
      <rect x={-3.5} y={-20} width={7} height={22} rx={3} fill="#78350F" />
      <circle cx={-10} cy={-24} r={13} fill="#3F7D4C" />
      <circle cx={10} cy={-23} r={12} fill="#4B9259" />
      <circle cx={0} cy={-34} r={15} fill="#5AA869" />
    </g>
  );
}

function IsoStreetLamp({ u, v, isNight }: { u: number; v: number; isNight: boolean }) {
  const [cx, cy] = iso(u, v, 0);
  return (
    <g transform={`translate(${cx}, ${cy})`}>
      {isNight && (
        <circle cx={7} cy={-22} r={34} fill="url(#streetLampGlow)" />
      )}
      <rect x={-1.5} y={-34} width={3} height={34} fill="#334155" />
      <rect x={-1.5} y={-34} width={10} height={3} fill="#334155" />
      <circle cx={7} cy={-30} r={3.2} fill={isNight ? '#FEF08A' : '#CBD5E1'} />
    </g>
  );
}

function IsoVehicle({
  u,
  v,
  kind,
  color,
  animClass,
  delayMs,
  isNight,
}: {
  u: number;
  v: number;
  kind: 'sedan' | 'van' | 'scooter';
  color: string;
  animClass: string;
  delayMs: number;
  isNight: boolean;
}) {
  const [cx, cy] = iso(u, v, 0);
  return (
    <g transform={`translate(${cx}, ${cy})`}>
      <g className={animClass} style={{ animationDelay: `${delayMs}ms` }}>
        {kind === 'scooter' ? (
          <>
            <ellipse cx={0} cy={3} rx={11} ry={5} fill="#0F172A" opacity={0.35} />
            <circle cx={-6} cy={0} r={3.5} fill="#0F172A" />
            <circle cx={6} cy={-2} r={3.5} fill="#0F172A" />
            <path d="M-8 -2 L4 -8 L9 -11 L11 -9 L5 -2 Z" fill={color} stroke="#0F172A" strokeWidth={1} />
            {isNight && <polygon points="10,-9 28,-2 24,4" fill="#FEF08A" opacity={0.45} />}
          </>
        ) : kind === 'van' ? (
          <>
            <ellipse cx={0} cy={4} rx={21} ry={9} fill="#0F172A" opacity={0.35} />
            <rect x={-17} y={-14} width={34} height={15} rx={4} fill={color} stroke="#0F172A" strokeWidth={1.2} />
            <rect x={-12} y={-12} width={22} height={6} rx={2} fill="#E0F2FE" />
            <circle cx={-10} cy={2} r={3.5} fill="#0F172A" />
            <circle cx={10} cy={2} r={3.5} fill="#0F172A" />
            {isNight && <polygon points="17,-6 40,2 34,9" fill="#FEF08A" opacity={0.45} />}
          </>
        ) : (
          <>
            <ellipse cx={0} cy={4} rx={18} ry={8} fill="#0F172A" opacity={0.35} />
            <rect x={-14} y={-8} width={28} height={10} rx={4} fill={color} stroke="#0F172A" strokeWidth={1.2} />
            <rect x={-8} y={-14} width={16} height={8} rx={3} fill="#E0F2FE" stroke="#0F172A" strokeWidth={1.1} />
            <circle cx={-8} cy={2} r={3.5} fill="#0F172A" />
            <circle cx={8} cy={2} r={3.5} fill="#0F172A" />
            {isNight && <polygon points="14,-4 36,3 30,9" fill="#FEF08A" opacity={0.45} />}
          </>
        )}
      </g>
    </g>
  );
}

export function IsoWorldEnvironment({
  isNight,
  isDusk,
  specialBuildings,
  landParcels,
  onTapParcel,
}: IsoWorldEnvironmentProps) {
  const isSpecialBuilt = (id: SpecialBuildingId) =>
    specialBuildings.some(sb => sb.id === id && sb.built);

  return (
    <g>
      <defs>
        <radialGradient id="streetLampGlow" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#FEF08A" stopOpacity="0.7" />
          <stop offset="55%" stopColor="#F59E0B" stopOpacity="0.25" />
          <stop offset="100%" stopColor="#F59E0B" stopOpacity="0" />
        </radialGradient>
      </defs>

      {/* ── 1. HAMPARAN RUMPUT DASAR ───────────────────────────────── */}
      <rect x={-600} y={-500} width={2600} height={2400} fill="#7CA382" />
      <polygon
        points={pts([
          [-600, -450, 0],
          [640, -450, 0],
          [640, 335, 0],
          [-600, 335, 0],
        ])}
        fill={isDusk ? '#8FB084' : '#86AD8C'}
      />

      {/* ── 2. BLOK PERUMAHAN & RUKO KOTA SEKELILING ───────────────── */}
      {URBAN_BLOCKS.map((b, i) => {
        const [lx, ly] = iso(b.u + b.w / 2, b.v + b.d / 2, b.h + 22);
        const [wx1, wy1] = iso(b.u + b.w, b.v + 24, b.h * 0.55);
        const [wx2, wy2] = iso(b.u + b.w, b.v + 54, b.h * 0.55);
        return (
          <g key={`urban-${i}`}>
            <IsoBox
              u={b.u}
              v={b.v}
              w={b.w}
              d={b.d}
              h={b.h}
              topFill={b.roof}
              leftFill={b.wallL}
              rightFill={b.wallR}
              stroke="#334155"
            />
            {/* Atap pelana / puncak */}
            <IsoBox
              u={b.u + 10}
              v={b.v + 10}
              z={b.h}
              w={b.w - 20}
              d={b.d - 20}
              h={10}
              topFill={b.roof}
              leftFill={b.roof}
              rightFill="#1E293B"
              stroke="#1E293B"
            />
            {/* Jendela */}
            <circle cx={wx1} cy={wy1} r={4.5} fill={isNight ? '#FDE047' : '#93C5FD'} stroke="#334155" strokeWidth={1} />
            <circle cx={wx2} cy={wy2} r={4.5} fill={isNight ? '#FDE047' : '#93C5FD'} stroke="#334155" strokeWidth={1} />
            {b.label && <PillLabel x={lx} y={ly} text={b.label} muted />}
          </g>
        );
      })}

      {/* ── 3. JARINGAN JALAN RAYA, TROTOAR & PEREMPATAN ───────────────── */}
      {/* Trotoar Jalan Horizontal (di depan kompleks kos) */}
      <polygon
        points={pts([
          [-700, 50, 0],
          [700, 50, 0],
          [700, 210, 0],
          [-700, 210, 0],
        ])}
        fill="#CBD5E1"
        stroke="#94A3B8"
        strokeWidth={1.5}
      />
      {/* Trotoar Jalan Vertikal (antara Blok A dan Blok B) */}
      <polygon
        points={pts([
          [170, -400, 0],
          [270, -400, 0],
          [270, 210, 0],
          [170, 210, 0],
        ])}
        fill="#CBD5E1"
        stroke="#94A3B8"
        strokeWidth={1.5}
      />

      {/* Aspal 2 Jalur Horizontal */}
      <polygon
        points={pts([
          [-700, 65, 0],
          [700, 65, 0],
          [700, 195, 0],
          [-700, 195, 0],
        ])}
        fill="#334155"
      />
      {/* Aspal 2 Jalur Vertikal */}
      <polygon
        points={pts([
          [185, -400, 0],
          [255, -400, 0],
          [255, 210, 0],
          [185, 210, 0],
        ])}
        fill="#334155"
      />

      {/* Marka Putih Putus-putus Horizontal */}
      {[-560, -420, -280, -140, 0, 140, 280, 420, 560].map(uM => (
        <polygon
          key={`mu-${uM}`}
          points={pts([
            [uM, 128, 0],
            [uM + 55, 128, 0],
            [uM + 55, 134, 0],
            [uM, 134, 0],
          ])}
          fill="#F8FAFC"
          opacity={0.85}
        />
      ))}
      {/* Marka Putih Putus-putus Vertikal */}
      {[-300, -180, -60, 60, 180].map(vM => (
        <polygon
          key={`mv-${vM}`}
          points={pts([
            [218, vM, 0],
            [228, vM, 0],
            [228, vM + 50, 0],
            [218, vM + 50, 0],
          ])}
          fill="#F8FAFC"
          opacity={0.85}
        />
      ))}

      {/* Zebra Cross di Perempatan (kedua sisi jalan vertikal) */}
      {[100, 116, 132, 148, 164, 180].map(vZ => (
        <g key={`z-${vZ}`}>
          <polygon
            points={pts([
              [160, vZ, 0],
              [190, vZ, 0],
              [190, vZ + 7, 0],
              [160, vZ + 7, 0],
            ])}
            fill="#F8FAFC"
          />
          <polygon
            points={pts([
              [250, vZ, 0],
              [280, vZ, 0],
              [280, vZ + 7, 0],
              [250, vZ + 7, 0],
            ])}
            fill="#F8FAFC"
          />
        </g>
      ))}

      {/* Halte / Pos Jaga di Perempatan */}
      <IsoBox u={220} v={130} w={30} d={18} h={24} topFill="#F59E0B" leftFill="#FAF7F2" rightFill="#E2D9C8" />

      {/* Pohon Rindang & Lampu Jalan di kedua sisi jalan horizontal */}
      {[-560, -420, -280, -140, 0, 140, 280, 420, 560].map(uPos => (
        <g key={`road-lamp-h-${uPos}`}>
          <IsoTree u={uPos} v={40} scale={0.95} />
          <IsoStreetLamp u={uPos} v={30} isNight={isNight} />
          <IsoTree u={uPos} v={220} scale={0.95} />
          <IsoStreetLamp u={uPos} v={220} isNight={isNight} />
        </g>
      ))}
      {/* Pohon & Lampu Jalan di kedua sisi jalan vertikal */}
      {[-300, -180, -60, 60, 180].map(vPos => (
        <g key={`road-lamp-v-${vPos}`}>
          <IsoTree u={160} v={vPos} scale={0.9} />
          <IsoStreetLamp u={150} v={vPos} isNight={isNight} />
          <IsoTree u={280} v={vPos} scale={0.9} />
          <IsoStreetLamp u={270} v={vPos} isNight={isNight} />
        </g>
      ))}

      {/* ── 4. TEPI DANAU, TANGGUL, DERMAGA & JEMBATAN ────────────── */}
      {/* Tanggul Beton Pembatas Daratan */}
      <IsoBox
        u={-620}
        v={328}
        z={0}
        w={1300}
        d={12}
        h={12}
        topFill="#CBD5E1"
        leftFill="#94A3B8"
        rightFill="#64748B"
        stroke="#475569"
      />

      {/* Perairan Danau Berlapis */}
      <polygon
        points={pts([
          [-620, 340, 0],
          [680, 340, 0],
          [680, 560, 0],
          [-620, 560, 0],
        ])}
        fill={isNight ? '#0369A1' : '#0284C7'}
      />
      <polygon
        points={pts([
          [-560, 365, 0],
          [620, 365, 0],
          [620, 510, 0],
          [-560, 510, 0],
        ])}
        fill={isNight ? '#0284C7' : '#0EA5E9'}
      />
      {/* Riak Gelombang Air */}
      {[-340, -180, 130, 300].map(uWave => (
        <polyline
          key={`wave-${uWave}`}
          points={pts([
            [uWave, 415, 0],
            [uWave + 65, 415, 0],
          ])}
          stroke="#BAE6FD"
          strokeWidth={2}
          strokeLinecap="round"
          opacity={0.65}
        />
      ))}

      {/* Pulau Kecil di Seberang Danau */}
      <polygon
        points={pts([
          [-190, 520, 0],
          [240, 520, 0],
          [240, 660, 0],
          [-190, 660, 0],
        ])}
        fill="#7CA382"
        stroke="#B8B2A6"
        strokeWidth={3}
      />
      <IsoTree u={-110} v={575} scale={1.1} />
      <IsoTree u={150} v={575} scale={1.05} />
      <IsoBox u={-10} v={575} w={54} d={46} h={34} topFill="#D97706" leftFill="#FAF7F2" rightFill="#E2D9C8" />

      {/* Jembatan Lengkung / Gantung Isometrik + Lampu Jembatan */}
      <IsoBox
        u={-42}
        v={335}
        z={4}
        w={98}
        d={190}
        h={10}
        topFill="#D97706"
        leftFill="#B45309"
        rightFill="#92400E"
        stroke="#78350F"
      />
      <IsoBox u={-44} v={345} z={14} w={6} d={170} h={16} topFill="#B45309" leftFill="#78350F" rightFill="#451A03" />
      <IsoBox u={52} v={345} z={14} w={6} d={170} h={16} topFill="#B45309" leftFill="#78350F" rightFill="#451A03" />
      <IsoStreetLamp u={-46} v={420} isNight={isNight} />
      <IsoStreetLamp u={56} v={420} isNight={isNight} />

      {/* Dermaga & Cottage Terapung 1-4 */}
      {(['cottage_1', 'cottage_2', 'cottage_3', 'cottage_4'] as const).map(cid => {
        const [cu, cv] = COTTAGE_COORDS[cid];
        const built = isSpecialBuilt(cid);
        const [lx, ly] = iso(cu + 34, cv + 28, built ? 66 : 22);
        return (
          <g key={cid}>
            {/* Dermaga Kayu */}
            <IsoBox
              u={cu - 6}
              v={cv - 40}
              z={2}
              w={76}
              d={100}
              h={4}
              topFill="#B45309"
              leftFill="#78350F"
              rightFill="#451A03"
            />
            {built ? (
              <>
                <IsoBox
                  u={cu}
                  v={cv}
                  z={6}
                  w={64}
                  d={52}
                  h={32}
                  topFill="#FEF3C7"
                  leftFill="#FAF7F2"
                  rightFill="#E2D9C8"
                />
                {/* Atap Pelana */}
                <IsoBox
                  u={cu + 4}
                  v={cv + 4}
                  z={38}
                  w={56}
                  d={44}
                  h={12}
                  topFill="#DC2626"
                  leftFill="#B91C1C"
                  rightFill="#991B1B"
                />
                <PillLabel x={lx} y={ly} text={SPECIAL_BUILDING_CATALOG[cid].label} accent />
              </>
            ) : (
              <polygon
                points={pts([
                  [cu, cv, 7],
                  [cu + 64, cv, 7],
                  [cu + 64, cv + 52, 7],
                  [cu, cv + 52, 7],
                ])}
                fill="#0EA5E9"
                fillOpacity={0.25}
                stroke="#FDE047"
                strokeWidth={1.5}
                strokeDasharray="5 4"
              />
            )}
          </g>
        );
      })}

      {/* ── 5. 6 KAVLING TANAH "DIJUAL" & USAHA KOMERSIAL ───────────── */}
      {landParcels.map(parcel => {
        const [pu, pv] = PARCEL_COORDS[parcel.id];
        const biz = parcel.builtBusiness
          ? BUSINESS_CATALOG[parcel.builtBusiness]
          : null;
        const [lx, ly] = iso(pu + 45, pv + 40, biz ? 56 : 18);

        return (
          <g
            key={parcel.id}
            onClick={() => onTapParcel(parcel.id)}
            className="cursor-pointer"
          >
            <polygon
              points={pts([
                [pu, pv, 0],
                [pu + 92, pv, 0],
                [pu + 92, pv + 82, 0],
                [pu, pv + 82, 0],
              ])}
              fill={parcel.owned ? '#D6D3CD' : '#FEF08A'}
              fillOpacity={parcel.owned ? 1 : 0.85}
              stroke={parcel.owned ? '#94A3B8' : '#D97706'}
              strokeWidth={2}
              strokeDasharray={parcel.owned ? undefined : '6 4'}
            />
            {!parcel.owned ? (
              <PillLabel x={lx} y={ly} text={`DIJUAL • ${LAND_CATALOG[parcel.id].label}`} accent />
            ) : biz ? (
              <g>
                <IsoBox
                  u={pu + 12}
                  v={pv + 10}
                  w={68}
                  d={58}
                  h={38}
                  topFill="#FEF3C7"
                  leftFill="#F59E0B"
                  rightFill="#D97706"
                />
                <PillLabel x={lx} y={ly} text={biz.label} accent />
              </g>
            ) : (
              <PillLabel x={lx} y={ly} text="SIAP BANGUN USAHA" />
            )}
          </g>
        );
      })}

      {/* ── 6. GEDUNG ISTIMEWA (SPBU & BIOSKOP) ────────────────────── */}
      {isSpecialBuilt('spbu') && (() => {
        const [lx, ly] = iso(405, 290, 68);
        return (
          <g>
            <IsoBox u={360} v={250} w={95} d={75} h={42} topFill="#EF4444" leftFill="#DC2626" rightFill="#B91C1C" />
            <PillLabel x={lx} y={ly} text="SPBU" accent />
          </g>
        );
      })()}
      {isSpecialBuilt('bioskop_foodcourt') && (() => {
        const [lx, ly] = iso(-310, 290, 82);
        return (
          <g>
            <IsoBox u={-410} v={240} w={100} d={80} h={62} topFill="#6366F1" leftFill="#4F46E5" rightFill="#4338CA" />
            <PillLabel x={lx} y={ly} text="Bioskop & Foodcourt" accent />
          </g>
        );
      })()}

      {/* ── 7. LALU LINTAS RAMAI (6+ KENDARAAN) & 9 PEJALAN KAKI ──── */}
      <IsoVehicle u={-140} v={205} kind="sedan" color="#EF4444" animClass="animate-drive-u" delayMs={0} isNight={isNight} />
      <IsoVehicle u={120} v={205} kind="van" color="#F59E0B" animClass="animate-drive-u" delayMs={3200} isNight={isNight} />
      <IsoVehicle u={20} v={200} kind="scooter" color="#10B981" animClass="animate-drive-u" delayMs={5800} isNight={isNight} />
      <IsoVehicle u={220} v={245} kind="sedan" color="#3B82F6" animClass="animate-drive-v" delayMs={1200} isNight={isNight} />
      <IsoVehicle u={-60} v={245} kind="van" color="#8B5CF6" animClass="animate-drive-v" delayMs={4600} isNight={isNight} />
      <IsoVehicle u={160} v={250} kind="scooter" color="#EC4899" animClass="animate-drive-v" delayMs={7100} isNight={isNight} />

      {PEDESTRIANS.map((ped, idx) => {
        const [px, py] = iso(ped.u, ped.v, 2);
        return (
          <ChibiTenant
            key={`ped-${idx}`}
            x={px}
            y={py}
            shirtColor={ped.shirt}
            hairColor={ped.hair}
            delayMs={ped.delay}
            walkClass="animate-walk-patrol"
          />
        );
      })}

    </g>
  );
}

import { useEffect, useMemo, useState } from 'react';
import {
  TransformComponent,
  TransformWrapper,
  useControls,
} from 'react-zoom-pan-pinch';
import { Minus, Plus, RotateCcw } from 'lucide-react';
import {
  TIME_SPEED_MS,
} from '../../data/catalog';
import { calcActualRent, calcMaxMarketRent } from '../../lib/rent';
import { useGameStore } from '../../store/useGameStore';
import type {
  BuildingId,
  LandParcelId,
  Room,
} from '../../types/game';
import { IsoWorldEnvironment } from './IsoWorldEnvironment';
import { IsoBuildingRenderer } from './IsoBuildingRenderer';
import { IsoBox, PillLabel, iso } from './isoPrimitives';

export interface PropertyCanvasProps {
  selectedRoomId: string | null;
  onSelectRoom: (roomId: string) => void;
  onSelectParcel?: (parcelId: LandParcelId) => void;
  renovationProgressByRoom?: Record<string, number>;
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
        className="w-9 h-9 rounded-xl bg-[#FAF7F2] border-[1.5px] border-[#E2D9C8] border-b-4 text-[#1E293B] flex items-center justify-center shadow-sm hover:bg-[#F2ECE1] active:translate-y-0.5 transition cursor-pointer"
      >
        <Plus className="w-4 h-4" />
      </button>
      <button
        type="button"
        onClick={() => zoomOut(0.25)}
        className="w-9 h-9 rounded-xl bg-[#FAF7F2] border-[1.5px] border-[#E2D9C8] border-b-4 text-[#1E293B] flex items-center justify-center shadow-sm hover:bg-[#F2ECE1] active:translate-y-0.5 transition cursor-pointer"
      >
        <Minus className="w-4 h-4" />
      </button>
      <button
        type="button"
        onClick={() => resetTransform()}
        className="w-9 h-9 rounded-xl bg-[#FAF7F2] border-[1.5px] border-[#E2D9C8] border-b-4 text-[#1E293B] flex items-center justify-center shadow-sm hover:bg-[#F2ECE1] active:translate-y-0.5 transition cursor-pointer"
      >
        <RotateCcw className="w-3.5 h-3.5" />
      </button>
    </div>
  );
}

const ROOM_W = 94;
const ROOM_D = 80;
const FLOOR_H = 78;
const ROOM_GAP = 5;
const SPEECH_TEXTS = ['WiFi kencang!', 'Nyaman!', 'Ke warmindo ah', 'Kos viral!', 'Suka di sini!', 'AC-nya dingin'];

export function PropertyCanvas({
  selectedRoomId,
  onSelectRoom,
  onSelectParcel,
  renovationProgressByRoom,
}: PropertyCanvasProps) {
  const rooms = useGameStore(s => s.rooms);
  const facilities = useGameStore(s => s.facilities);
  const ornaments = useGameStore(s => s.ornaments);
  const landParcels = useGameStore(s => s.landParcels);
  const specialBuildings = useGameStore(s => s.specialBuildings);
  const unlockedFloors = useGameStore(s => s.unlockedFloors);
  const timeSpeed = useGameStore(s => s.timeSpeed);
  const lastTickTimestamp = useGameStore(s => s.lastTickTimestamp);
  const totalGameDays = useGameStore(s => s.totalGameDays);

  const [nowMs, setNowMs] = useState(() => Date.now());
  useEffect(() => {
    if (timeSpeed === 0) return;
    const timer = setInterval(() => setNowMs(Date.now()), 1000);
    return () => clearInterval(timer);
  }, [timeSpeed]);

  const msPerDay = TIME_SPEED_MS[timeSpeed] ?? 20_000;
  const inGameHour =
    timeSpeed === 0
      ? (10 + totalGameDays * 3) % 24
      : Math.floor((((nowMs - lastTickTimestamp) % msPerDay) / msPerDay) * 24);

  const isDusk = inGameHour >= 17 && inGameHour <= 18;
  const isNight = inGameHour >= 19 || inGameHour <= 5;

  const hasLift = facilities.some(f => f.id === 'lift' && f.built);
  const isOrnamentBuilt = (id: string) => ornaments.some(o => o.id === id && o.built);

  const blokAStartU = -420;
  const blokAStartV = -140;
  const blokBStartU = 420;
  const blokBStartV = -140;

  const roomsByBuilding = useMemo(() => {
    const group = (bId: BuildingId) => {
      const map = new Map<number, Room[]>();
      for (const room of rooms) {
        if ((room.buildingId ?? 'blok_a') !== bId) continue;
        const list = map.get(room.floor) ?? [];
        list.push(room);
        map.set(room.floor, list);
      }
      return Array.from(map.entries()).sort((a, b) => a[0] - b[0]);
    };
    return { blok_a: group('blok_a'), blok_b: group('blok_b') };
  }, [rooms]);


  const renderFloatingBadges = (
    bId: BuildingId,
    floors: [number, Room[]][],
    uOrigin: number,
    vOrigin: number
  ) => {
    return floors.map(([floorNum, floorRooms]) => {
      const z0 = (floorNum - 1) * FLOOR_H;
      return floorRooms.slice(0, 4).map((room, idx) => {
        const u0 = uOrigin + idx * (ROOM_W + ROOM_GAP);
        const v0 = vOrigin;
        const isOccupied = room.tenants.length > 0;
        const actualRent = calcActualRent(room, facilities, hasLift, ornaments, landParcels);
        const maxRent = calcMaxMarketRent(room, hasLift);
        const prefix = bId === 'blok_a' ? 'A' : 'B';
        const roomNumber = `${prefix}${floorNum}${String(idx + 1).padStart(2, '0')}`;
        const renovPct = renovationProgressByRoom?.[room.id];

        const [badgeX, badgeY] = iso(u0 + ROOM_W * 0.5, v0 + ROOM_D * 0.35, z0 + FLOOR_H + 10);
        const speechText = SPEECH_TEXTS[(idx + floorNum) % SPEECH_TEXTS.length];

        return (
          <foreignObject
            key={`badge-${room.id}`}
            x={badgeX - 66}
            y={badgeY - 36}
            width={132}
            height={54}
            className="pointer-events-none overflow-visible"
          >
            <div className="flex flex-col items-center gap-0.5">
              {isOccupied && (
                <div
                  className="animate-speech-bubble bg-[#FAF7F2] text-[#1E293B] border border-[#E2D9C8] rounded-full px-2 py-0.5 text-[8.5px] font-extrabold shadow-xs whitespace-nowrap"
                  style={{ animationDelay: `${(idx * 1.4 + floorNum) % 5}s` }}
                >
                  💬 {speechText}
                </div>
              )}
              <div className="bg-slate-900/90 text-white rounded-md px-2 py-0.5 border border-amber-400/50 shadow-md text-center leading-tight min-w-[92px]">
                <div className={`text-[9.5px] font-extrabold truncate max-w-[112px] ${isOccupied ? 'text-white' : 'text-emerald-300'}`}>
                  {typeof renovPct === 'number' ? `RENOVASI ${renovPct}%` : isOccupied ? room.tenants.map(t => t.name).join(' & ') : 'KOSONG'}
                </div>
                <div className="text-[8.5px] font-semibold text-amber-200 tabular-nums whitespace-nowrap">
                  {roomNumber} • {isOccupied ? formatRupiahCompact(actualRent) : formatRupiahCompact(maxRent)}
                </div>
                <div className="mt-0.5 h-1 w-full rounded-full bg-slate-700 overflow-hidden">
                  <div
                    className={`h-full ${room.condition >= 70 ? 'bg-emerald-400' : room.condition >= 40 ? 'bg-amber-400' : 'bg-red-400'}`}
                    style={{ width: `${Math.max(0, Math.min(100, room.condition))}%` }}
                  />
                </div>
              </div>
            </div>
          </foreignObject>
        );
      });
    });
  };


  const [perempatanX, perempatanY] = iso(220, 130, 0);
  const [danauX, danauY] = iso(10, 445, 0);

  return (
    <div
      className="relative w-full h-full bg-[#7CA382] overflow-hidden select-none"
      style={{ touchAction: 'none', overscrollBehavior: 'none' }}
    >
      <div className="pointer-events-none absolute top-[148px] left-3 z-20 px-2.5 py-1 rounded-xl bg-slate-900/80 border border-amber-400/50 text-[#FAF7F2] text-[10px] font-extrabold tabular-nums">
        {isNight ? '🌙 Malam' : isDusk ? '🌅 Senja' : '☀️ Siang'} · {String(inGameHour).padStart(2, '0')}:00
      </div>

      <TransformWrapper
        initialScale={0.82}
        minScale={0.4}
        maxScale={2.5}
        centerOnInit={true}
        limitToBounds={false}
        wheel={{ step: 0.1 }}
      >
        <ZoomControls />
        <TransformComponent
          wrapperClass="!w-full !h-full"
          contentClass="!w-full !h-full flex items-center justify-center"
          wrapperStyle={{ touchAction: 'none' }}
        >
          <svg
            viewBox="0 0 1400 1350"
            className="w-full h-full max-w-[1400px] max-h-[1350px] overflow-visible"
          >
            <IsoWorldEnvironment
              isNight={isNight}
              isDusk={isDusk}
              specialBuildings={specialBuildings}
              landParcels={landParcels}
              onTapParcel={(pid) => onSelectParcel?.(pid as LandParcelId)}
            />

            {/* Ornamen Blok A (di dalam halaman paving) */}
            {isOrnamentBuilt('gazebo') && (
              <IsoBox u={blokAStartU - 30} v={blokAStartV + ROOM_D + 40} w={36} d={36} h={28} topFill="#D97706" leftFill="#B45309" rightFill="#92400E" />
            )}
            {isOrnamentBuilt('airMancur') && (() => {
              const [fx, fy] = iso(blokAStartU + 120, blokAStartV + ROOM_D + 60, 8);
              return (
                <g>
                  <circle cx={fx} cy={fy} r={14} fill="#E2D9C8" stroke="#94A3B8" strokeWidth={2} />
                  <circle cx={fx} cy={fy - 4} r={9} fill="#38BDF8" />
                </g>
              );
            })()}
            {isOrnamentBuilt('tamanVertikal') && (
              <IsoBox u={blokAStartU - 40} v={blokAStartV - 40} w={10} d={45} h={40} topFill="#22C55E" leftFill="#16A34A" rightFill="#15803D" />
            )}
            {isOrnamentBuilt('papanNeon') && (() => {
              const [nx, ny] = iso(blokAStartU + (4 * ROOM_W + 3 * ROOM_GAP) / 2, blokAStartV + ROOM_D + 70, 30);
              return (
                <g>
                  <rect x={nx - 26} y={ny - 12} width={52} height={18} rx={4} fill="#0F172A" stroke="#F59E0B" strokeWidth={2} />
                  <text x={nx} y={ny + 1} textAnchor="middle" fill="#FDE047" fontSize={10} fontWeight={900}>KOS ★</text>
                </g>
              );
            })()}

            <IsoBuildingRenderer
              isNight={isNight}
              selectedRoomId={selectedRoomId}
              onSelectRoom={onSelectRoom}
            />

            {/* Overlay Malam/Senja */}
            {isDusk && <rect x={-600} y={-500} width={2600} height={2400} fill="#F97316" opacity={0.12} className="pointer-events-none" />}
            {isNight && <rect x={-600} y={-500} width={2600} height={2400} fill="#0F172A" opacity={0.4} className="pointer-events-none" />}

            {/* Floating Badges & Labels (Top Layer) */}
            <g className="pointer-events-none">
              {renderFloatingBadges('blok_a', roomsByBuilding.blok_a, blokAStartU, blokAStartV)}
              {unlockedFloors.blok_b > 0 && renderFloatingBadges('blok_b', roomsByBuilding.blok_b, blokBStartU, blokBStartV)}
              
              <PillLabel x={iso(blokAStartU + (4 * ROOM_W + 3 * ROOM_GAP) / 2, blokAStartV + ROOM_D + 30, 0)[0]} y={iso(blokAStartU + (4 * ROOM_W + 3 * ROOM_GAP) / 2, blokAStartV + ROOM_D + 30, 0)[1]} text="BLOK A • KOS UTAMA" accent />
              {unlockedFloors.blok_b > 0 && (
                <PillLabel x={iso(blokBStartU + (4 * ROOM_W + 3 * ROOM_GAP) / 2, blokBStartV + ROOM_D + 30, 0)[0]} y={iso(blokBStartU + (4 * ROOM_W + 3 * ROOM_GAP) / 2, blokBStartV + ROOM_D + 30, 0)[1]} text="BLOK B" />
              )}
              <PillLabel x={perempatanX} y={perempatanY} text="PEREMPATAN" />
              <PillLabel x={danauX} y={danauY} text="TEPI DANAU" accent />
            </g>
          </svg>
        </TransformComponent>
      </TransformWrapper>
    </div>
  );
}



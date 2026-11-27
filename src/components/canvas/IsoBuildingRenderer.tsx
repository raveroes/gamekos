import { useMemo } from 'react';
import type {
  BuildingId,
  FurnitureSlot,
  Room,
} from '../../types/game';

import { useGameStore } from '../../store/useGameStore';
import { ChibiTenant, IsoBox, iso, pts } from './isoPrimitives';

const ROOM_W = 94;
const ROOM_D = 80;
const FLOOR_H = 78;
const ROOM_GAP = 5;
const WALL_T = 4;

const CHIBI_SHIRTS = ['#3B82F6', '#EC4899', '#10B981', '#F59E0B', '#8B5CF6'];
const CHIBI_HAIRS = ['#1E293B', '#78350F', '#451A03', '#334155'];
function IsometricStairs({ u, v, z, floors }: { u: number; v: number; z: number; floors: number }) {
  const steps = 8;
  const stepH = FLOOR_H / steps;
  const stepD = ROOM_D / steps;
  const stairW = 20;
  return (
    <g>
      {Array.from({ length: floors }).map((_, f) => {
        const floorZ = z + f * FLOOR_H;
        return (
          <g key={`stairs-f-${f}`}>
            {Array.from({ length: steps }).map((__, s) => (
              <IsoBox key={`step-${f}-${s}`} u={u} v={v + s * stepD} z={floorZ + s * stepH} w={stairW} d={stepD} h={stepH} topFill="#94A3B8" leftFill="#64748B" rightFill="#475569" stroke="#1E293B" />
            ))}
            <line x1={iso(u + stairW, v, floorZ + 10)[0]} y1={iso(u + stairW, v, floorZ + 10)[1]} x2={iso(u + stairW, v + ROOM_D, floorZ + FLOOR_H + 10)[0]} y2={iso(u + stairW, v + ROOM_D, floorZ + FLOOR_H + 10)[1]} stroke="#1E293B" strokeWidth={2} />
          </g>
        );
      })}
    </g>
  );
}

function FurnitureRenderer({ slot, level, u, v, z, isNight }: { slot: FurnitureSlot; level: number; u: number; v: number; z: number; isNight: boolean }) {
  if (level <= 0) return null;
  switch (slot) {
    case 'kasur': {
      const bedColor = level >= 6 ? '#7C3AED' : level >= 4 ? '#059669' : level >= 2 ? '#2563EB' : '#6366F1';
      return (
        <g>
          <IsoBox u={u + 10} v={v + 10} z={z} w={34} d={50} h={6} topFill="#451A03" leftFill="#78350F" rightFill="#451A03" />
          <IsoBox u={u + 12} v={v + 12} z={z + 6} w={30} d={46} h={6} topFill={bedColor} leftFill={bedColor} rightFill={bedColor} />
          <IsoBox u={u + 14} v={v + 14} z={z + 12} w={20} d={10} h={3} topFill="#F8FAFC" leftFill="#E2E8F0" rightFill="#CBD5E1" />
          {level >= 4 && <polygon points={pts([[u + 12, v + 30, z + 12.5], [u + 42, v + 30, z + 12.5], [u + 42, v + 58, z + 12.5], [u + 12, v + 58, z + 12.5]])} fill={level >= 6 ? '#FDE047' : '#F1F5F9'} opacity={0.8} />}
        </g>
      );
    }
    case 'lemari': {
      return (
        <g>
          <IsoBox u={u + 70} v={v + 10} z={z} w={20} d={30} h={54} topFill="#92400E" leftFill="#B45309" rightFill="#78350F" />
          <line x1={iso(u + 70, v + 25, z + 5)[0]} y1={iso(u + 70, v + 25, z + 5)[1]} x2={iso(u + 70, v + 25, z + 50)[0]} y2={iso(u + 70, v + 25, z + 50)[1]} stroke="#451A03" strokeWidth={1} />
          <circle cx={iso(u + 70, v + 23, z + 28)[0]} cy={iso(u + 70, v + 23, z + 28)[1]} r={1.5} fill="#FDE047" />
          <circle cx={iso(u + 70, v + 27, z + 28)[0]} cy={iso(u + 70, v + 27, z + 28)[1]} r={1.5} fill="#FDE047" />
          {level >= 3 && <rect x={iso(u + 70, v + 15, z + 40)[0] - 5} y={iso(u + 70, v + 15, z + 40)[1] - 10} width={10} height={20} fill="#E0F2FE" stroke="#0F172A" strokeWidth={0.5} />}
        </g>
      );
    }
    case 'meja': {
      return (
        <g>
          <IsoBox u={u + 10} v={v + 65} z={z + 18} w={30} d={12} h={2} topFill="#D97706" leftFill="#B45309" rightFill="#92400E" />
          <IsoBox u={u + 10} v={v + 65} z={z} w={2} d={2} h={18} topFill="#B45309" leftFill="#92400E" rightFill="#78350F" />
          <IsoBox u={u + 38} v={v + 65} z={z} w={2} d={2} h={18} topFill="#B45309" leftFill="#92400E" rightFill="#78350F" />
          {level >= 2 && <g><IsoBox u={u + 15} v={v + 67} z={z + 20} w={10} d={8} h={1} topFill="#475569" leftFill="#1E293B" rightFill="#0F172A" />{isNight && <rect x={iso(u + 20, v + 71, z + 21)[0] - 3} y={iso(u + 20, v + 71, z + 21)[1] - 2} width={6} height={4} fill="#BAE6FD" opacity={0.6} />}</g>}
          <IsoBox u={u + 20} v={v + 58} z={z} w={10} d={10} h={10} topFill="#451A03" leftFill="#78350F" rightFill="#451A03" />
        </g>
      );
    }
    case 'ac': {
      return (
        <g>
          <IsoBox u={u + 40} v={v + 2} z={z + 55} w={24} d={8} h={8} topFill="#F8FAFC" leftFill="#E2E8F0" rightFill="#CBD5E1" />
          <g opacity={0.4}><line x1={iso(u + 45, v + 10, z + 55)[0]} y1={iso(u + 45, v + 10, z + 55)[1]} x2={iso(u + 45, v + 15, z + 50)[0]} y2={iso(u + 45, v + 15, z + 50)[1]} stroke="#BAE6FD" strokeWidth={1} /><line x1={iso(u + 55, v + 10, z + 55)[0]} y1={iso(u + 55, v + 10, z + 55)[1]} x2={iso(u + 55, v + 15, z + 50)[0]} y2={iso(u + 55, v + 15, z + 50)[1]} stroke="#BAE6FD" strokeWidth={1} /></g>
        </g>
      );
    }
    default: return null;
  }
}


interface IsoBuildingRendererProps {
  isNight: boolean;
  selectedRoomId: string | null;
  onSelectRoom: (roomId: string) => void;
}

export function IsoBuildingRenderer({ isNight, selectedRoomId, onSelectRoom }: IsoBuildingRendererProps) {
  const rooms = useGameStore(s => s.rooms);
  const unlockedFloors = useGameStore(s => s.unlockedFloors);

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
    return {
      blok_a: group('blok_a'),
      blok_b: group('blok_b'),
    };
  }, [rooms]);

  const renderBuilding = (bId: BuildingId, uOrigin: number, vOrigin: number) => {
    const floors = roomsByBuilding[bId];
    const maxUnlocked = unlockedFloors[bId] ?? 0;
    const buildingWidth = 4 * ROOM_W + 3 * ROOM_GAP;

    return (
      <g key={bId}>
        {/* ── Foundation: Contact Shadow ── */}
        <ellipse
          cx={iso(uOrigin + buildingWidth / 2, vOrigin + ROOM_D / 2, 0)[0]}
          cy={iso(uOrigin + buildingWidth / 2, vOrigin + ROOM_D / 2, 0)[1] + 10}
          rx={buildingWidth / 2 - 8}
          ry={ROOM_D / 2 - 8}
          fill="#1E293B"
          opacity={0.4}
        />
        {/* ── Foundation: Paving Blok Courtyard ── */}
        <IsoBox
          u={uOrigin - 24}
          v={vOrigin - 24}
          z={0}
          w={buildingWidth + 48}
          d={ROOM_D + 48}
          h={2}
          topFill="#F1F5F9"
          leftFill="#CBD5E1"
          rightFill="#94A3B8"
          stroke="#64748B"
          strokeWidth={1}
        />
        {/* ── Foundation: Low Fence / Sidewalk Border ── */}
        <g stroke="#94A3B8" strokeWidth={1} fill="none">
          <line
            x1={iso(uOrigin - 24, vOrigin - 24, 0)[0]}
            y1={iso(uOrigin - 24, vOrigin - 24, 0)[1]}
            x2={iso(uOrigin - 24 + buildingWidth + 48, vOrigin - 24, 0)[0]}
            y2={iso(uOrigin - 24 + buildingWidth + 48, vOrigin - 24, 0)[1]}
          />
          <line
            x1={iso(uOrigin - 24, vOrigin - 24 + ROOM_D + 48, 0)[0]}
            y1={iso(uOrigin - 24, vOrigin - 24 + ROOM_D + 48, 0)[1]}
            x2={iso(uOrigin - 24 + buildingWidth + 48, vOrigin - 24 + ROOM_D + 48, 0)[0]}
            y2={iso(uOrigin - 24 + buildingWidth + 48, vOrigin - 24 + ROOM_D + 48, 0)[1]}
          />
        </g>
        {/* ── Foundation: 3D Concrete Plinth ── */}
        <IsoBox
          u={uOrigin - 12}
          v={vOrigin - 12}
          z={-16}
          w={buildingWidth + 24}
          d={ROOM_D + 24}
          h={16}
          topFill="#D1D5DB"
          leftFill="#9CA3AF"
          rightFill="#6B7280"
          stroke="#4B5563"
          strokeWidth={1}
        />

        {/* Stairs */}
        {maxUnlocked > 0 && (
          <IsometricStairs u={uOrigin - 25} v={vOrigin} z={0} floors={maxUnlocked} />
        )}

        {floors.map(([floorNum, floorRooms]) => {
          const z0 = (floorNum - 1) * FLOOR_H;
          return (
            <g key={`${bId}-f-${floorNum}`}>
              {floorRooms.slice(0, 4).map((room, idx) => {
                const u0 = uOrigin + idx * (ROOM_W + ROOM_GAP);
                const v0 = vOrigin;
                const isSelected = selectedRoomId === room.id;
                const isOccupied = room.tenants.length > 0;
                const [c1x, c1y] = iso(u0 + 48, v0 + 48, z0 + 2);

                return (
                  <g key={room.id} onClick={() => onSelectRoom(room.id)} className="cursor-pointer">
                    {/* Floor Slab */}
                    <polygon
                      points={pts([
                        [u0, v0, z0],
                        [u0 + ROOM_W, v0, z0],
                        [u0 + ROOM_W, v0 + ROOM_D, z0],
                        [u0, v0 + ROOM_D, z0],
                      ])}
                      fill={room.type === 'apartemen' ? '#E5E7EB' : '#D9C5A0'}
                      stroke="#451A03"
                      strokeWidth={isSelected ? 2 : 0.5}
                    />
                    {/* Walls */}
                    <IsoBox u={u0} v={v0 - WALL_T} z={z0} w={ROOM_W} d={WALL_T} h={FLOOR_H} topFill="#FAF7F2" leftFill="#E2D9C8" rightFill="#CBD5E1" stroke="#1E293B" />
                    <IsoBox u={u0 - WALL_T} v={v0} z={z0} w={WALL_T} d={ROOM_D} h={FLOOR_H} topFill="#FAF7F2" leftFill="#E2D9C8" rightFill="#CBD5E1" stroke="#1E293B" />
                    
                    {/* Window */}
                    <polygon
                      points={pts([
                        [u0 + 20, v0 - 0.1, z0 + 25],
                        [u0 + 50, v0 - 0.1, z0 + 25],
                        [u0 + 50, v0 - 0.1, z0 + 55],
                        [u0 + 20, v0 - 0.1, z0 + 55],
                      ])}
                      fill={isNight && isOccupied ? '#FDE047' : '#BAE6FD'}
                      stroke="#1E293B"
                    />

                    {/* Furniture */}
                    {room.furniture.map(f => (
                      <FurnitureRenderer key={f.slot} slot={f.slot} level={f.level} u={u0} v={v0} z={z0} isNight={isNight} />
                    ))}

                    {/* Occupants */}
                    {isOccupied && (
                      <ChibiTenant
                        x={c1x}
                        y={c1y}
                        shirtColor={CHIBI_SHIRTS[(idx + floorNum) % CHIBI_SHIRTS.length]}
                        hairColor={CHIBI_HAIRS[idx % CHIBI_HAIRS.length]}
                        delayMs={idx * 300}
                      />
                    )}
                  </g>
                );
              })}
            </g>
          );
        })}

        {/* Rooftop */}
        {maxUnlocked > 0 && (
          <g>
            <IsoBox u={uOrigin - 10} v={vOrigin - 10} z={maxUnlocked * FLOOR_H} w={buildingWidth + 20} d={ROOM_D + 20} h={4} topFill="#475569" leftFill="#1E293B" rightFill="#0F172A" />
            <g transform={`translate(${iso(uOrigin + 10, vOrigin + 10, maxUnlocked * FLOOR_H + 4)[0]}, ${iso(uOrigin + 10, vOrigin + 10, maxUnlocked * FLOOR_H + 4)[1]})`}>
              <rect x={-8} y={-20} width={16} height={20} rx={4} fill="#2563EB" stroke="#1E293B" />
              <rect x={-10} y={-2} width={20} height={4} fill="#475569" />
            </g>
            {Array.from({ length: 3 }).map((_, i) => (
              <IsoBox key={`ac-out-${i}`} u={uOrigin + 50 + i * 30} v={vOrigin + 5} z={maxUnlocked * FLOOR_H + 4} w={15} d={10} h={12} topFill="#F8FAFC" leftFill="#E2E8F0" rightFill="#CBD5E1" stroke="#1E293B" />
            ))}
            <line
              x1={iso(uOrigin - 10, vOrigin - 10, maxUnlocked * FLOOR_H + 15)[0]}
              y1={iso(uOrigin - 10, vOrigin - 10, maxUnlocked * FLOOR_H + 15)[1]}
              x2={iso(uOrigin + buildingWidth + 10, vOrigin - 10, maxUnlocked * FLOOR_H + 15)[0]}
              y2={iso(uOrigin + buildingWidth + 10, vOrigin - 10, maxUnlocked * FLOOR_H + 15)[1]}
              stroke="#1E293B"
              strokeWidth={1}
            />
          </g>
        )}
      </g>
    );
  };

  return (
    <g>
      {renderBuilding('blok_a', -420, -140)}
      {unlockedFloors.blok_b > 0 && renderBuilding('blok_b', 420, -140)}
    </g>
  );
}


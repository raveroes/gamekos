import { useState } from 'react';
import {
  Building2,
  CheckCircle2,
  Crown,
  Hammer,
  Layers,
  Lock,
  MapPin,
  Sparkles,
  Star,
  Store,
  X,
} from 'lucide-react';
import {
  BLOK_B_REQUIRED_BLOK_A_FLOOR,
  BUSINESS_CATALOG,
  LAND_CATALOG,
  MAX_FLOORS_BY_BUILDING,
  MAX_ROOMS_PER_FLOOR,
  OASIS_ESTETIK_BONUS_RATE,
  ORNAMENT_CATALOG,
  ROOM_CATALOG,
  SPECIAL_BUILDING_CATALOG,
  getFloorUnlockSpec,
} from '../../data/catalog';
import { hasOasisEstetikSet } from '../../lib/rent';
import { computeOwnerLevel, useGameStore } from '../../store/useGameStore';
import type {
  BuildingId,
  BusinessId,
  LandParcelId,
  RoomType,
  SpecialBuildingId,
} from '../../types/game';

export interface BuildDrawerProps {
  onClose: () => void;
  initialTab?: BuildTab;
}

export type BuildTab = 'gedung' | 'kavling' | 'istimewa' | 'ornamen';
type StatusFilter = 'semua' | 'sudah' | 'belum';

const ROOM_TYPES: RoomType[] = ['reguler', 'vip', 'premium', 'apartemen'];
const BUSINESS_IDS = Object.keys(BUSINESS_CATALOG) as BusinessId[];

function formatRupiah(value: number): string {
  return `Rp ${Math.round(value).toLocaleString('id-ID')}`;
}

export function BuildDrawer({ onClose, initialTab = 'gedung' }: BuildDrawerProps) {
  const cash = useGameStore(s => s.cash);
  const reputation = useGameStore(s => s.reputation);
  const unlockedFloors = useGameStore(s => s.unlockedFloors);
  const landParcels = useGameStore(s => s.landParcels);
  const rooms = useGameStore(s => s.rooms);
  const facilities = useGameStore(s => s.facilities);
  const specialBuildings = useGameStore(s => s.specialBuildings);
  const ornaments = useGameStore(s => s.ornaments);

  const unlockFloor = useGameStore(s => s.unlockFloor);
  const buildRoom = useGameStore(s => s.buildRoom);
  const buyLandParcel = useGameStore(s => s.buyLandParcel);
  const buildBusinessOnParcel = useGameStore(s => s.buildBusinessOnParcel);
  const buildSpecialBuilding = useGameStore(s => s.buildSpecialBuilding);
  const buildOrnament = useGameStore(s => s.buildOrnament);

  const [activeTab, setActiveTab] = useState<BuildTab>(initialTab);
  const [filter, setFilter] = useState<StatusFilter>('semua');
  const [selectedBuilding, setSelectedBuilding] = useState<BuildingId>('blok_a');
  const [selectedFloor, setSelectedFloor] = useState<number>(1);
  const [pickingParcelId, setPickingParcelId] = useState<LandParcelId | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  const ownerLevel = computeOwnerLevel(
    rooms.length,
    facilities.filter(f => f.built).length,
    reputation,
  );

  const blokAUnlocked = unlockedFloors.blok_a ?? 1;
  const blokBUnlocked = unlockedFloors.blok_b ?? 0;
  const currentUnlocked = selectedBuilding === 'blok_a' ? blokAUnlocked : blokBUnlocked;
  const maxBuildingFloors = MAX_FLOORS_BY_BUILDING[selectedBuilding];
  const nextFloor = currentUnlocked + 1;
  const canUnlockBlokB = blokAUnlocked >= BLOK_B_REQUIRED_BLOK_A_FLOOR;

  const nextFloorSpec =
    currentUnlocked < maxBuildingFloors
      ? getFloorUnlockSpec(selectedBuilding, nextFloor)
      : null;

  const floorRooms = rooms.filter(
    r => r.buildingId === selectedBuilding && r.floor === selectedFloor,
  );
  const isFloorFull = floorRooms.length >= MAX_ROOMS_PER_FLOOR;

  const builtOrnamentsCount = ornaments.filter(o => o.built).length;
  const oasisActive = hasOasisEstetikSet(ornaments);

  const tabs: { id: BuildTab; label: string }[] = [
    { id: 'gedung', label: 'Lantai & Gedung' },
    { id: 'kavling', label: 'Kavling & Usaha' },
    { id: 'istimewa', label: 'Gedung Istimewa' },
    { id: 'ornamen', label: 'Ornamen' },
  ];

  const matchesFilter = (isOwned: boolean) => {
    if (filter === 'sudah') return isOwned;
    if (filter === 'belum') return !isOwned;
    return true;
  };

  return (
    <section
      role="dialog"
      aria-modal="true"
      aria-label="Menu Bangun"
      className="fixed inset-x-0 bottom-0 z-30 h-[66dvh] max-h-[72dvh] bg-[#FAF7F2] border-t-2 border-[#E2D9C8] rounded-t-2xl shadow-2xl flex flex-col text-[#1E293B] pb-[env(safe-area-inset-bottom)]"
    >
      {/* Handle & Header */}
      <div className="flex justify-center pt-1.5 pb-1 shrink-0">
        <div className="w-10 h-1 rounded-full bg-[#D5CCB9]" />
      </div>
      <div className="px-4 pb-2 border-b border-[#E2D9C8] flex items-center justify-between gap-2 shrink-0">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-xl bg-amber-100 border border-[#E2D9C8] flex items-center justify-center text-amber-800">
            <Hammer className="w-4 h-4" />
          </div>
          <div>
            <h2 className="text-sm font-extrabold">Katalog Bangun v1.1</h2>
            <p className="text-[11px] font-bold text-[#10B981] tabular-nums">
              Kas: {formatRupiah(cash)} · Lv.{ownerLevel}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Tutup Menu Bangun"
          className="w-8 h-8 rounded-xl bg-[#EFE9DC] border-[1.5px] border-[#E2D9C8] border-b-[3px] flex items-center justify-center cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {feedback && (
        <div className="mx-4 mt-2 px-3 py-1.5 rounded-xl bg-amber-100 border border-[#F59E0B] text-xs font-bold text-amber-950 shrink-0">
          {feedback}
        </div>
      )}

      {/* Sub-Tabs */}
      <div className="px-4 pt-2 space-y-2 shrink-0">
        <div
          role="tablist"
          aria-label="Kategori Bangun"
          className="grid grid-cols-4 gap-1 bg-[#EFE9DC] p-1 rounded-xl border border-[#E2D9C8]"
        >
          {tabs.map(tab => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setActiveTab(tab.id)}
                className={`py-1.5 px-1 rounded-lg text-[10.5px] font-bold transition cursor-pointer truncate ${
                  active
                    ? 'bg-[#1E293B] text-[#FAF7F2] shadow-xs'
                    : 'text-slate-600 hover:text-[#1E293B]'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* Filter Status (untuk tab katalog) */}
        {activeTab !== 'gedung' && (
          <div className="flex items-center gap-1.5">
            {(
              [
                { id: 'semua', label: 'Semua' },
                { id: 'belum', label: 'Belum dibeli' },
                { id: 'sudah', label: 'Sudah dibeli' },
              ] as const
            ).map(f => (
              <button
                key={f.id}
                type="button"
                onClick={() => setFilter(f.id)}
                className={`px-2.5 py-1 rounded-lg border text-[11px] font-bold transition cursor-pointer ${
                  filter === f.id
                    ? 'bg-[#F59E0B] border-amber-700 text-white'
                    : 'bg-[#FAF7F2] border-[#E2D9C8] text-slate-600'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Content */}
      <div className="flex-1 overflow-y-auto px-4 py-3 space-y-2.5">
        {/* ═══ TAB 1: LANTAI & GEDUNG ═══════════════════════════════ */}
        {activeTab === 'gedung' && (
          <>
            {/* Pilih Gedung: Blok A vs Blok B */}
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => {
                  setSelectedBuilding('blok_a');
                  setSelectedFloor(1);
                }}
                className={`p-2.5 rounded-2xl border-[1.5px] border-b-4 text-left transition cursor-pointer ${
                  selectedBuilding === 'blok_a'
                    ? 'bg-[#1E293B] border-[#1E293B] text-[#FAF7F2]'
                    : 'bg-[#FAF7F2] border-[#E2D9C8] text-[#1E293B]'
                }`}
              >
                <div className="text-xs font-extrabold">Blok A (Utama)</div>
                <div className="text-[10px] opacity-80 tabular-nums">
                  {blokAUnlocked}/{MAX_FLOORS_BY_BUILDING.blok_a} Lantai Terbuka
                </div>
              </button>

              <button
                type="button"
                onClick={() => {
                  setSelectedBuilding('blok_b');
                  setSelectedFloor(Math.max(1, blokBUnlocked));
                }}
                className={`p-2.5 rounded-2xl border-[1.5px] border-b-4 text-left transition cursor-pointer ${
                  selectedBuilding === 'blok_b'
                    ? 'bg-[#1E293B] border-[#1E293B] text-[#FAF7F2]'
                    : 'bg-[#FAF7F2] border-[#E2D9C8] text-[#1E293B]'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-extrabold">Blok B (Apartemen)</span>
                  {!canUnlockBlokB && <Lock className="w-3.5 h-3.5 text-[#F59E0B]" />}
                </div>
                <div className="text-[10px] opacity-80 tabular-nums">
                  {blokBUnlocked > 0
                    ? `${blokBUnlocked}/${MAX_FLOORS_BY_BUILDING.blok_b} Lantai Terbuka`
                    : `Butuh Blok A Lt.${BLOK_B_REQUIRED_BLOK_A_FLOOR}`}
                </div>
              </button>
            </div>

            {/* Beli / Buka Lantai Berikutnya */}
            {nextFloorSpec && (
              <div className="bg-amber-50/80 border-[1.5px] border-[#F59E0B] border-b-4 rounded-2xl p-3 flex items-center justify-between gap-2">
                <div className="space-y-0.5">
                  <div className="text-xs font-extrabold flex items-center gap-1.5">
                    <Layers className="w-4 h-4 text-[#F59E0B]" />
                    Buka Lantai {nextFloor} ({selectedBuilding === 'blok_a' ? 'Blok A' : 'Blok B'})
                  </div>
                  <div className="text-[10.5px] font-semibold text-slate-600 tabular-nums">
                    Syarat: Lv.{nextFloorSpec.requiredLevel}
                    {selectedBuilding === 'blok_b' && currentUnlocked === 0
                      ? ` · Blok A Lt.${BLOK_B_REQUIRED_BLOK_A_FLOOR}`
                      : ''}
                  </div>
                </div>

                {(() => {
                  const prereqMet =
                    (selectedBuilding === 'blok_a' || canUnlockBlokB) &&
                    ownerLevel >= nextFloorSpec.requiredLevel;
                  const canAfford = cash >= nextFloorSpec.cost;
                  return (
                    <button
                      type="button"
                      disabled={!prereqMet || !canAfford}
                      onClick={() => {
                        if (unlockFloor(selectedBuilding)) {
                          setSelectedFloor(nextFloor);
                          setFeedback(`Lantai ${nextFloor} berhasil dibuka!`);
                        }
                      }}
                      className={`px-3 py-2 rounded-xl border-b-4 text-xs font-extrabold text-white shrink-0 transition cursor-pointer flex flex-col items-end ${
                        prereqMet && canAfford
                          ? 'bg-[#F59E0B] border-amber-700 hover:bg-amber-600'
                          : 'bg-slate-300 border-slate-400 text-slate-600 cursor-not-allowed'
                      }`}
                    >
                      <span>Beli Lantai</span>
                      <span className="text-[10px] tabular-nums">
                        {formatRupiah(nextFloorSpec.cost)}
                      </span>
                    </button>
                  );
                })()}
              </div>
            )}

            {/* Pilih Lantai Terbuka & Slot Kamar (Max 4/lantai) */}
            {currentUnlocked > 0 && (
              <>
                <div className="flex items-center justify-between gap-2">
                  <div className="flex flex-wrap gap-1.5">
                    {Array.from({ length: currentUnlocked }, (_, i) => i + 1).map(fl => (
                      <button
                        key={fl}
                        type="button"
                        onClick={() => setSelectedFloor(fl)}
                        className={`px-2.5 py-1 rounded-xl border-[1.5px] border-b-[3px] text-xs font-bold tabular-nums cursor-pointer ${
                          selectedFloor === fl
                            ? 'bg-[#1E293B] border-[#1E293B] text-[#FAF7F2]'
                            : 'bg-[#FAF7F2] border-[#E2D9C8] text-[#1E293B]'
                        }`}
                      >
                        Lt.{fl}
                      </button>
                    ))}
                  </div>
                  <span
                    className={`px-2 py-1 rounded-lg text-[11px] font-extrabold tabular-nums ${
                      isFloorFull
                        ? 'bg-red-100 text-[#EF4444]'
                        : 'bg-emerald-100 text-[#10B981]'
                    }`}
                  >
                    {isFloorFull
                      ? `Penuh ${MAX_ROOMS_PER_FLOOR}/${MAX_ROOMS_PER_FLOOR}`
                      : `Slot ${floorRooms.length}/${MAX_ROOMS_PER_FLOOR}`}
                  </span>
                </div>

                {/* Daftar Tipe Kamar */}
                <div className="space-y-2">
                  {ROOM_TYPES.map(type => {
                    const cat = ROOM_CATALOG[type];
                    const canAfford = cash >= cat.buildCost;
                    const disabled = isFloorFull || !canAfford;

                    return (
                      <div
                        key={type}
                        className="bg-[#FAF7F2] border-[1.5px] border-[#E2D9C8] border-b-4 rounded-2xl p-3 flex items-center justify-between gap-3"
                      >
                        <div className="space-y-0.5 min-w-0">
                          <div className="flex items-center gap-1.5">
                            <Building2 className="w-4 h-4 text-amber-700 shrink-0" />
                            <span className="text-xs font-extrabold">
                              Kamar {cat.label}
                            </span>
                          </div>
                          <div className="text-[11px] text-slate-600 tabular-nums">
                            Sewa dasar:{' '}
                            <strong className="text-[#10B981]">
                              {formatRupiah(cat.baseRent)}/bln
                            </strong>
                          </div>
                          <div className="text-[10px] font-semibold text-slate-500 tabular-nums">
                            +Total Aset {formatRupiah(cat.buildCost)}
                          </div>
                        </div>

                        <button
                          type="button"
                          disabled={disabled}
                          onClick={() => {
                            if (buildRoom(selectedBuilding, selectedFloor, type)) {
                              setFeedback(
                                `Kamar ${cat.label} dibangun di Lt.${selectedFloor}!`,
                              );
                            }
                          }}
                          className={`px-3 py-2 rounded-xl border-b-4 text-xs font-extrabold text-white shrink-0 transition cursor-pointer flex flex-col items-end ${
                            !disabled
                              ? 'bg-[#10B981] border-emerald-700 hover:bg-emerald-600'
                              : 'bg-slate-300 border-slate-400 text-slate-600 cursor-not-allowed'
                          }`}
                        >
                          <span>
                            {isFloorFull ? `Penuh ${MAX_ROOMS_PER_FLOOR}/${MAX_ROOMS_PER_FLOOR}` : `Bangun Lt.${selectedFloor}`}
                          </span>
                          <span className="text-[10px] tabular-nums opacity-95">
                            {formatRupiah(cat.buildCost)}
                          </span>
                        </button>
                      </div>
                    );
                  })}
                </div>
              </>
            )}
          </>
        )}

        {/* ═══ TAB 2: KAVLING & 8 USAHA KOMERSIAL ════════════════════ */}
        {activeTab === 'kavling' &&
          landParcels
            .filter(p => matchesFilter(p.owned))
            .map(parcel => {
              const info = LAND_CATALOG[parcel.id];
              const canAffordLand = cash >= parcel.purchasePrice;
              const isPicking = pickingParcelId === parcel.id;
              const biz = parcel.builtBusiness
                ? BUSINESS_CATALOG[parcel.builtBusiness]
                : null;

              return (
                <div
                  key={parcel.id}
                  className="bg-[#FAF7F2] border-[1.5px] border-[#E2D9C8] border-b-4 rounded-2xl p-3 space-y-2.5"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="space-y-0.5 min-w-0">
                      <div className="flex items-center gap-1.5">
                        <MapPin className="w-4 h-4 text-[#F59E0B] shrink-0" />
                        <span className="text-xs font-extrabold">{info.label}</span>
                        {!parcel.owned && (
                          <span className="px-1.5 py-0.5 rounded bg-red-100 text-[#EF4444] text-[9px] font-extrabold">
                            DIJUAL
                          </span>
                        )}
                      </div>
                      <p className="text-[11px] text-slate-500">{info.description}</p>
                    </div>

                    {!parcel.owned ? (
                      <button
                        type="button"
                        disabled={!canAffordLand}
                        onClick={() => {
                          if (buyLandParcel(parcel.id)) {
                            setFeedback(`${info.label} berhasil dibeli!`);
                          }
                        }}
                        className={`px-3 py-2 rounded-xl border-b-4 text-xs font-extrabold text-white shrink-0 transition cursor-pointer flex flex-col items-end ${
                          canAffordLand
                            ? 'bg-[#10B981] border-emerald-700 hover:bg-emerald-600'
                            : 'bg-slate-300 border-slate-400 text-slate-600 cursor-not-allowed'
                        }`}
                      >
                        <span>Beli Kavling</span>
                        <span className="text-[10px] tabular-nums">
                          {formatRupiah(parcel.purchasePrice)}
                        </span>
                      </button>
                    ) : biz ? (
                      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl bg-emerald-50 border border-emerald-200 text-[11px] font-extrabold text-[#10B981] shrink-0">
                        <Store className="w-3.5 h-3.5" />
                        {biz.label}
                      </span>
                    ) : (
                      <button
                        type="button"
                        onClick={() =>
                          setPickingParcelId(isPicking ? null : parcel.id)
                        }
                        className="px-3 py-1.5 rounded-xl bg-[#F59E0B] border-b-[3px] border-amber-700 text-white text-xs font-extrabold shrink-0 cursor-pointer"
                      >
                        {isPicking ? 'Tutup Pilihan' : 'Pilih Usaha (8)'}
                      </button>
                    )}
                  </div>

                  {biz && (
                    <div className="bg-[#EFE9DC]/70 border border-[#E2D9C8] rounded-xl px-2.5 py-1.5 text-[11px] flex items-center justify-between tabular-nums">
                      <span className="text-[#10B981] font-bold">
                        +{formatRupiah(biz.monthlyIncome)}/bln
                      </span>
                      <span className="text-amber-700 font-bold">
                        Bonus Kos +{Math.round(biz.facilityBonusRate * 100)}%
                      </span>
                      <span className="text-[#EF4444] font-semibold">
                        Upkeep {formatRupiah(biz.monthlyUpkeep)}
                      </span>
                    </div>
                  )}

                  {isPicking && parcel.owned && !biz && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 pt-2 border-t border-[#E2D9C8]">
                      {BUSINESS_IDS.map(bId => {
                        const bCat = BUSINESS_CATALOG[bId];
                        const canBuildBiz = cash >= bCat.buildCost;
                        return (
                          <div
                            key={bId}
                            className="bg-[#EFE9DC]/60 border border-[#E2D9C8] rounded-xl p-2 flex items-center justify-between gap-2"
                          >
                            <div className="min-w-0">
                              <div className="text-[11px] font-extrabold truncate">
                                {bCat.label}
                              </div>
                              <div className="text-[9.5px] text-[#10B981] font-bold tabular-nums">
                                +{formatRupiah(bCat.monthlyIncome)}/bln · +
                                {Math.round(bCat.facilityBonusRate * 100)}%
                              </div>
                            </div>
                            <button
                              type="button"
                              disabled={!canBuildBiz}
                              onClick={() => {
                                if (buildBusinessOnParcel(parcel.id, bId)) {
                                  setPickingParcelId(null);
                                  setFeedback(`${bCat.label} dibuka di ${info.label}!`);
                                }
                              }}
                              className={`px-2 py-1 rounded-lg border-b-2 text-[10px] font-extrabold text-white shrink-0 cursor-pointer tabular-nums ${
                                canBuildBiz
                                  ? 'bg-[#10B981] border-emerald-700'
                                  : 'bg-slate-300 border-slate-400 text-slate-600 cursor-not-allowed'
                              }`}
                            >
                              {formatRupiah(bCat.buildCost)}
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })}

        {/* ═══ TAB 3: GEDUNG ISTIMEWA & TEPI DANAU ══════════════════ */}
        {activeTab === 'istimewa' &&
          specialBuildings
            .filter(sb => matchesFilter(sb.built))
            .map(sb => {
              const cat = SPECIAL_BUILDING_CATALOG[sb.id as SpecialBuildingId];
              const levelMet = ownerLevel >= cat.requiredLevel;
              const floorMet =
                !cat.requiredBlokAFloor || blokAUnlocked >= cat.requiredBlokAFloor;
              const canBuild = !sb.built && levelMet && floorMet && cash >= sb.buildCost;

              return (
                <div
                  key={sb.id}
                  className="bg-[#FAF7F2] border-[1.5px] border-[#E2D9C8] border-b-4 rounded-2xl p-3 flex items-center justify-between gap-3"
                >
                  <div className="space-y-0.5 min-w-0">
                    <div className="flex items-center gap-1.5">
                      <Crown className="w-4 h-4 text-[#F59E0B] shrink-0" />
                      <span className="text-xs font-extrabold">{cat.label}</span>
                    </div>
                    <p className="text-[10.5px] text-slate-500">{cat.description}</p>
                    <div className="text-[11px] font-bold text-[#10B981] tabular-nums">
                      Pasif +{formatRupiah(sb.monthlyIncome)}/bln · Reputasi +{sb.reputationBonus}
                    </div>
                    {(!levelMet || !floorMet) && (
                      <div className="text-[10px] font-bold text-amber-800">
                        Syarat: Lv.{cat.requiredLevel}
                        {cat.requiredBlokAFloor ? ` & Blok A Lt.${cat.requiredBlokAFloor}` : ''}
                      </div>
                    )}
                  </div>

                  {sb.built ? (
                    <span className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-emerald-50 border border-emerald-200 text-xs font-extrabold text-[#10B981] shrink-0">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      Beroperasi
                    </span>
                  ) : (
                    <button
                      type="button"
                      disabled={!canBuild}
                      onClick={() => {
                        if (buildSpecialBuilding(sb.id)) {
                          setFeedback(`${cat.label} berhasil dibangun!`);
                        }
                      }}
                      className={`px-3 py-2 rounded-xl border-b-4 text-xs font-extrabold text-white shrink-0 transition cursor-pointer flex flex-col items-end ${
                        canBuild
                          ? 'bg-[#10B981] border-emerald-700 hover:bg-emerald-600'
                          : 'bg-slate-300 border-slate-400 text-slate-600 cursor-not-allowed'
                      }`}
                    >
                      <span>Bangun</span>
                      <span className="text-[10px] tabular-nums">
                        {formatRupiah(sb.buildCost)}
                      </span>
                    </button>
                  )}
                </div>
              );
            })}

        {/* ═══ TAB 4: ORNAMEN + SET BONUS OASIS ESTETIK ═════════════ */}
        {activeTab === 'ornamen' && (
          <>
            <div
              className={`border-[1.5px] border-b-4 rounded-2xl p-3 flex items-center justify-between gap-2 ${
                oasisActive
                  ? 'bg-emerald-50 border-[#10B981] text-emerald-950'
                  : 'bg-amber-50/70 border-[#F59E0B] text-amber-950'
              }`}
            >
              <div className="space-y-0.5">
                <div className="text-xs font-extrabold flex items-center gap-1.5">
                  <Sparkles className="w-4 h-4 text-[#F59E0B]" />
                  Set Bonus: Oasis Estetik ({builtOrnamentsCount}/4)
                </div>
                <p className="text-[11px]">
                  Pasang keempat ornamen untuk bonus +{Math.round(OASIS_ESTETIK_BONUS_RATE * 100)}%
                  pendapatan sewa kamar & uang tip harian!
                </p>
              </div>
              {oasisActive && (
                <span className="px-2 py-1 rounded-lg bg-[#10B981] text-white text-[10px] font-extrabold shrink-0">
                  AKTIF
                </span>
              )}
            </div>

            {ornaments
              .filter(o => matchesFilter(o.built))
              .map(orn => {
                const cat = ORNAMENT_CATALOG[orn.id];
                const canAfford = cash >= orn.buildCost;
                return (
                  <div
                    key={orn.id}
                    className="bg-[#FAF7F2] border-[1.5px] border-[#E2D9C8] border-b-4 rounded-2xl p-3 flex items-center justify-between gap-3"
                  >
                    <div className="space-y-0.5 min-w-0">
                      <div className="flex items-center gap-1.5">
                        <Star className="w-4 h-4 fill-[#F59E0B] text-[#F59E0B] shrink-0" />
                        <span className="text-xs font-extrabold">{cat.label}</span>
                      </div>
                      <p className="text-[11px] text-slate-600">{cat.effectDescription}</p>
                    </div>

                    {orn.built ? (
                      <span className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-emerald-50 border border-emerald-200 text-xs font-extrabold text-[#10B981] shrink-0">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        Terpasang
                      </span>
                    ) : (
                      <button
                        type="button"
                        disabled={!canAfford}
                        onClick={() => {
                          if (buildOrnament(orn.id)) {
                            setFeedback(`${cat.label} terpasang!`);
                          }
                        }}
                        className={`px-3 py-2 rounded-xl border-b-4 text-xs font-extrabold text-white shrink-0 transition cursor-pointer flex flex-col items-end ${
                          canAfford
                            ? 'bg-[#10B981] border-emerald-700 hover:bg-emerald-600'
                            : 'bg-slate-300 border-slate-400 text-slate-600 cursor-not-allowed'
                        }`}
                      >
                        <span>Pasang</span>
                        <span className="text-[10px] tabular-nums">
                          {formatRupiah(orn.buildCost)}
                        </span>
                      </button>
                    )}
                  </div>
                );
              })}
          </>
        )}
      </div>
    </section>
  );
}

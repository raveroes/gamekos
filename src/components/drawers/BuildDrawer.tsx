import { useState } from 'react';
import {
  Building2,
  CheckCircle2,
  Clock,
  Hammer,
  Layers,
  Lock,
  MapPin,
  Sparkles,
  Star,
  X,
} from 'lucide-react';
import {
  FACILITY_CATALOG,
  LAND_CATALOG,
  ORNAMENT_CATALOG,
  ROOM_CATALOG,
} from '../../data/catalog';
import { useGameStore } from '../../store/useGameStore';
import type { FacilityId, RoomType } from '../../types/game';

export interface BuildDrawerProps {
  onClose: () => void;
  /** Opsional: progress konstruksi fasilitas (0-100) */
  facilityConstructionProgress?: Partial<Record<FacilityId, number>>;
}

type BuildTab = 'tanah' | 'gedung' | 'fasilitas' | 'ornamen';

const ROOM_TYPES: RoomType[] = ['reguler', 'vip', 'premium', 'apartemen'];

function formatRupiah(value: number): string {
  return `Rp ${Math.round(value).toLocaleString('id-ID')}`;
}

export function BuildDrawer({
  onClose,
  facilityConstructionProgress,
}: BuildDrawerProps) {
  const cash = useGameStore(s => s.cash);
  const landParcels = useGameStore(s => s.landParcels);
  const rooms = useGameStore(s => s.rooms);
  const facilities = useGameStore(s => s.facilities);
  const ornaments = useGameStore(s => s.ornaments);

  const buyLandParcel = useGameStore(s => s.buyLandParcel);
  const buildRoom = useGameStore(s => s.buildRoom);
  const buildFacility = useGameStore(s => s.buildFacility);
  const buildOrnament = useGameStore(s => s.buildOrnament);

  const highestFloor = rooms.reduce((max, r) => Math.max(max, r.floor), 1);
  const [activeTab, setActiveTab] = useState<BuildTab>('gedung');
  const [selectedFloor, setSelectedFloor] = useState<number>(highestFloor);
  const [feedback, setFeedback] = useState<string | null>(null);

  const canAddNewFloor = highestFloor < 5;
  const availableFloors = Array.from(
    { length: Math.min(5, highestFloor + (canAddNewFloor ? 1 : 0)) },
    (_, i) => i + 1,
  );

  const tabs: { id: BuildTab; label: string }[] = [
    { id: 'tanah', label: 'Tanah' },
    { id: 'gedung', label: 'Gedung' },
    { id: 'fasilitas', label: 'Fasilitas' },
    { id: 'ornamen', label: 'Ornamen' },
  ];

  return (
    <section
      role="dialog"
      aria-modal="true"
      aria-label="Menu Bangun"
      className="fixed inset-x-0 bottom-0 z-30 h-[62dvh] max-h-[68dvh] bg-[#FAF7F2] border-t-2 border-[#E2D9C8] rounded-t-2xl shadow-2xl flex flex-col text-[#1E293B] pb-[env(safe-area-inset-bottom)]"
    >
      {/* Handle & Header */}
      <div className="flex justify-center pt-1.5 pb-1 shrink-0">
        <div className="w-10 h-1 rounded-full bg-[#D5CCB9]" />
      </div>
      <div className="px-4 pb-2.5 border-b border-[#E2D9C8] flex items-center justify-between gap-2 shrink-0">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-xl bg-amber-100 border border-[#E2D9C8] flex items-center justify-center text-amber-800">
            <Hammer className="w-4 h-4" />
          </div>
          <div>
            <h2 className="text-sm font-extrabold">Bangun & Perluas Kos</h2>
            <p className="text-[11px] font-bold text-[#10B981] tabular-nums">
              Kas: {formatRupiah(cash)}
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

      {/* 4 Sub-Tab */}
      <div className="px-4 pt-2.5 shrink-0">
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
                className={`py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${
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
      </div>

      {/* Content */}
      <div className="flex-1 overflow-y-auto px-4 py-3 space-y-2.5">
        {activeTab === 'tanah' &&
          landParcels.map(parcel => {
            const info = LAND_CATALOG[parcel.id];
            const canAfford = cash >= parcel.purchasePrice;
            return (
              <div
                key={parcel.id}
                className="bg-[#FAF7F2] border-[1.5px] border-[#E2D9C8] border-b-4 rounded-2xl p-3 flex items-center justify-between gap-3"
              >
                <div className="space-y-0.5 min-w-0">
                  <div className="flex items-center gap-1.5">
                    <MapPin className="w-4 h-4 text-[#F59E0B] shrink-0" />
                    <span className="text-xs font-extrabold truncate">
                      {info.label}
                    </span>
                  </div>
                  <p className="text-[11px] font-bold text-slate-500 tabular-nums">
                    {parcel.purchasePrice === 0
                      ? 'Lahan awal gratis'
                      : `Harga: ${formatRupiah(parcel.purchasePrice)}`}
                  </p>
                </div>

                {parcel.owned ? (
                  <span className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-emerald-50 border border-emerald-200 text-xs font-extrabold text-[#10B981] shrink-0">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    Dimiliki
                  </span>
                ) : (
                  <button
                    type="button"
                    disabled={!canAfford}
                    onClick={() => {
                      if (buyLandParcel(parcel.id)) {
                        setFeedback(`${info.label} berhasil dibeli!`);
                      }
                    }}
                    className={`px-3 py-2 rounded-xl border-b-4 text-xs font-extrabold text-white shrink-0 transition cursor-pointer active:translate-y-0.5 ${
                      canAfford
                        ? 'bg-[#10B981] border-emerald-700 hover:bg-emerald-600'
                        : 'bg-slate-300 border-slate-400 text-slate-600 cursor-not-allowed'
                    }`}
                  >
                    Beli Tanah
                  </button>
                )}
              </div>
            );
          })}

        {activeTab === 'gedung' && (
          <>
            {/* Pilih Lantai / Tambah Lantai Baru */}
            <div className="bg-[#EFE9DC]/70 border-[1.5px] border-[#E2D9C8] rounded-2xl p-2.5 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-extrabold flex items-center gap-1.5">
                  <Layers className="w-4 h-4 text-[#F59E0B]" />
                  Target Lantai Pembangunan
                </span>
                <span className="text-[11px] font-semibold text-slate-500 tabular-nums">
                  Maks 5 Lantai
                </span>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {availableFloors.map(fl => {
                  const isNewFloor = fl > highestFloor;
                  const active = selectedFloor === fl;
                  return (
                    <button
                      key={fl}
                      type="button"
                      onClick={() => setSelectedFloor(fl)}
                      className={`px-2.5 py-1.5 rounded-xl border-[1.5px] border-b-[3px] text-xs font-bold tabular-nums transition cursor-pointer ${
                        active
                          ? 'bg-[#1E293B] border-[#1E293B] text-[#FAF7F2]'
                          : 'bg-[#FAF7F2] border-[#E2D9C8] text-[#1E293B]'
                      }`}
                    >
                      {isNewFloor ? `+ Lantai ${fl} (Baru)` : `Lantai ${fl}`}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Pilihan Tipe Kamar */}
            <div className="space-y-2">
              {ROOM_TYPES.map(type => {
                const cat = ROOM_CATALOG[type];
                const canAfford = cash >= cat.buildCost;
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
                        <span className="font-bold text-[#10B981]">
                          {formatRupiah(cat.baseRent)}/bln
                        </span>
                      </div>
                      <div className="text-[10px] font-semibold text-slate-500 tabular-nums">
                        +Total Aset {formatRupiah(cat.buildCost)}
                      </div>
                    </div>

                    <button
                      type="button"
                      disabled={!canAfford}
                      onClick={() => {
                        if (buildRoom(selectedFloor, type)) {
                          setFeedback(
                            `Kamar ${cat.label} dibangun di Lantai ${selectedFloor}!`,
                          );
                        }
                      }}
                      className={`px-3 py-2 rounded-xl border-b-4 text-xs font-extrabold text-white shrink-0 transition cursor-pointer active:translate-y-0.5 flex flex-col items-end ${
                        canAfford
                          ? 'bg-[#10B981] border-emerald-700 hover:bg-emerald-600'
                          : 'bg-slate-300 border-slate-400 text-slate-600 cursor-not-allowed'
                      }`}
                    >
                      <span>Bangun Lt.{selectedFloor}</span>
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

        {activeTab === 'fasilitas' &&
          facilities.map(fac => {
            const cat = FACILITY_CATALOG[fac.id];
            const landOwned =
              !fac.requiresLand ||
              (landParcels.find(p => p.id === fac.requiresLand)?.owned ?? false);
            const canAfford = cash >= fac.buildCost;
            const progress = facilityConstructionProgress?.[fac.id];
            const isConstructing = !fac.built && typeof progress === 'number';

            return (
              <div
                key={fac.id}
                className="bg-[#FAF7F2] border-[1.5px] border-[#E2D9C8] border-b-4 rounded-2xl p-3 space-y-2"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="space-y-0.5 min-w-0">
                    <div className="text-xs font-extrabold">{cat.label}</div>
                    <div className="text-[11px] text-slate-600 tabular-nums space-x-2">
                      <span>
                        Income:{' '}
                        <strong className="text-[#10B981]">
                          +{formatRupiah(fac.monthlyIncome)}/bln
                        </strong>
                      </span>
                      <span>
                        Bonus Sewa:{' '}
                        <strong className="text-amber-700">
                          +{Math.round(fac.facilityBonusRate * 100)}%
                        </strong>
                      </span>
                    </div>
                    <div className="text-[10px] font-semibold text-[#EF4444] tabular-nums">
                      Upkeep: {formatRupiah(fac.monthlyUpkeep)}/bln
                    </div>
                    {!landOwned && fac.requiresLand && (
                      <div className="inline-flex items-center gap-1 text-[10px] font-bold text-amber-800 bg-amber-100 px-2 py-0.5 rounded-md mt-1">
                        <Lock className="w-3 h-3" />
                        Butuh {LAND_CATALOG[fac.requiresLand].label}
                      </div>
                    )}
                  </div>

                  {fac.built ? (
                    <span className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-emerald-50 border border-emerald-200 text-xs font-extrabold text-[#10B981] shrink-0">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      Aktif Lv.{fac.level}
                    </span>
                  ) : isConstructing ? (
                    <span className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-amber-100 border border-[#F59E0B] text-xs font-extrabold text-amber-900 shrink-0 tabular-nums">
                      <Clock className="w-3.5 h-3.5" />
                      {progress}%
                    </span>
                  ) : (
                    <button
                      type="button"
                      disabled={!landOwned || !canAfford}
                      onClick={() => {
                        if (buildFacility(fac.id)) {
                          setFeedback(`${cat.label} berhasil dibangun!`);
                        }
                      }}
                      className={`px-3 py-2 rounded-xl border-b-4 text-xs font-extrabold text-white shrink-0 transition cursor-pointer active:translate-y-0.5 flex flex-col items-end ${
                        landOwned && canAfford
                          ? 'bg-[#10B981] border-emerald-700 hover:bg-emerald-600'
                          : 'bg-slate-300 border-slate-400 text-slate-600 cursor-not-allowed'
                      }`}
                    >
                      <span>Bangun</span>
                      <span className="text-[10px] tabular-nums opacity-95">
                        {formatRupiah(fac.buildCost)}
                      </span>
                    </button>
                  )}
                </div>

                {isConstructing && (
                  <div className="h-2 w-full rounded-full bg-[#E2D9C8] overflow-hidden">
                    <div
                      className="h-full bg-[#F59E0B] transition-all"
                      style={{ width: `${Math.max(0, Math.min(100, progress))}%` }}
                    />
                  </div>
                )}
              </div>
            );
          })}

        {activeTab === 'ornamen' &&
          ornaments.map(orn => {
            const cat = ORNAMENT_CATALOG[orn.id];
            const canAfford = cash >= orn.buildCost;
            return (
              <div
                key={orn.id}
                className="bg-[#FAF7F2] border-[1.5px] border-[#E2D9C8] border-b-4 rounded-2xl p-3 flex items-center justify-between gap-3"
              >
                <div className="space-y-0.5 min-w-0">
                  <div className="flex items-center gap-1.5">
                    <Sparkles className="w-4 h-4 text-[#F59E0B] shrink-0" />
                    <span className="text-xs font-extrabold">{cat.label}</span>
                  </div>
                  <div className="text-[11px] font-bold text-amber-700 inline-flex items-center gap-1 tabular-nums">
                    <Star className="w-3 h-3 fill-[#F59E0B] text-[#F59E0B]" />
                    Reputasi +{orn.reputationBonus} · Aset +{formatRupiah(orn.assetValue)}
                  </div>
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
                        setFeedback(`${cat.label} terpasang! Reputasi +${orn.reputationBonus}.`);
                      }
                    }}
                    className={`px-3 py-2 rounded-xl border-b-4 text-xs font-extrabold text-white shrink-0 transition cursor-pointer active:translate-y-0.5 flex flex-col items-end ${
                      canAfford
                        ? 'bg-[#10B981] border-emerald-700 hover:bg-emerald-600'
                        : 'bg-slate-300 border-slate-400 text-slate-600 cursor-not-allowed'
                    }`}
                  >
                    <span>Pasang</span>
                    <span className="text-[10px] tabular-nums opacity-95">
                      {formatRupiah(orn.buildCost)}
                    </span>
                  </button>
                )}
              </div>
            );
          })}
      </div>
    </section>
  );
}

import { useEffect, useMemo, useState } from 'react';
import {
  AirVent,
  Archive,
  ArrowRightLeft,
  ArrowUp,
  BedDouble,
  Briefcase,
  ChevronLeft,
  ChevronRight,
  Clock,
  Hammer,
  Heart,
  LampDesk,
  LogOut,
  MessageCircle,
  Sparkles,
  User,
  Users,
  Volume2,
  Wrench,
  X,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import {
  FURNITURE_CATALOG,
  ROOM_CATALOG,
  ROOM_REPAIR_COST_PER_POINT,
} from '../../data/catalog';
import { calcActualRent, calcMaxMarketRent } from '../../lib/rent';
import { useGameStore } from '../../store/useGameStore';
import type { FurnitureSlot, Room } from '../../types/game';

export interface RoomBottomSheetProps {
  roomId: string;
  onSelectRoom: (roomId: string) => void;
  onClose: () => void;
}

type RoomTabId = 'fasilitas' | 'penghuni' | 'harga' | 'rawat';

const FURNITURE_SLOTS: FurnitureSlot[] = ['kasur', 'lemari', 'meja', 'ac'];

const FURNITURE_ICONS: Record<FurnitureSlot, LucideIcon> = {
  kasur: BedDouble,
  lemari: Archive,
  meja: LampDesk,
  ac: AirVent,
};

const OCCUPATIONS = [
  'Mahasiswa Teknik',
  'Desainer Grafis',
  'Staff Akuntansi',
  'Software Engineer',
  'Content Creator',
  'Perawat Klinik',
];

function formatRupiah(value: number): string {
  return `Rp ${Math.round(value).toLocaleString('id-ID')}`;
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

function getRoomDisplayNumber(rooms: Room[], target: Room): string {
  const sameFloor = rooms.filter(r => r.floor === target.floor);
  const idx = Math.max(0, sameFloor.findIndex(r => r.id === target.id));
  return `${target.floor}${String(idx + 1).padStart(2, '0')}`;
}

function hashSeed(input: string): number {
  let hash = 0;
  for (let i = 0; i < input.length; i++) {
    hash = (hash * 31 + input.charCodeAt(i)) | 0;
  }
  return Math.abs(hash);
}

export function RoomBottomSheet({
  roomId,
  onSelectRoom,
  onClose,
}: RoomBottomSheetProps) {
  const rooms = useGameStore(s => s.rooms);
  const facilities = useGameStore(s => s.facilities);
  const ornaments = useGameStore(s => s.ornaments);
  const landParcels = useGameStore(s => s.landParcels);
  const cash = useGameStore(s => s.cash);
  const totalGameDays = useGameStore(s => s.totalGameDays);

  const upgradeFurniture = useGameStore(s => s.upgradeFurniture);
  const setRoomRentMultiplier = useGameStore(s => s.setRoomRentMultiplier);
  const repairRoom = useGameStore(s => s.repairRoom);
  const chatTenant = useGameStore(s => s.chatTenant);
  const moveTenant = useGameStore(s => s.moveTenant);
  const warnTenant = useGameStore(s => s.warnTenant);
  const evictTenant = useGameStore(s => s.evictTenant);

  const [activeTab, setActiveTab] = useState<RoomTabId>('fasilitas');
  const [selectedSlot, setSelectedSlot] = useState<FurnitureSlot>('kasur');
  const [feedback, setFeedback] = useState<string | null>(null);

  const currentIndex = rooms.findIndex(r => r.id === roomId);
  const room = currentIndex >= 0 ? rooms[currentIndex] : undefined;

  useEffect(() => {
    if (!feedback) return;
    const timer = setTimeout(() => setFeedback(null), 2200);
    return () => clearTimeout(timer);
  }, [feedback]);

  const hasLift = facilities.some(f => f.id === 'lift' && f.built);
  const facilityBonusPct = useMemo(
    () =>
      Math.round(
        facilities
          .filter(f => f.built)
          .reduce((sum, f) => sum + f.facilityBonusRate, 0) * 100,
      ),
    [facilities],
  );

  if (!room) return null;

  const prevRoom = rooms[(currentIndex - 1 + rooms.length) % rooms.length];
  const nextRoom = rooms[(currentIndex + 1) % rooms.length];
  const roomNumber = getRoomDisplayNumber(rooms, room);
  const roomCat = ROOM_CATALOG[room.type];

  const actualRent = calcActualRent(room, facilities, hasLift, ornaments, landParcels);
  const maxMarketRent = calcMaxMarketRent(room, hasLift);

  const isOccupied = room.tenants.length > 0;
  const isCouple =
    room.tenants.length >= 2 || room.tenants.some(t => t.isCouple);
  const avgSatisfaction = isOccupied
    ? Math.round(
        room.tenants.reduce((sum, t) => sum + t.satisfaction, 0) /
          room.tenants.length,
      )
    : 0;
  const filledHearts = Math.round(avgSatisfaction / 20);

  const selectedFurn = room.furniture.find(f => f.slot === selectedSlot) ?? {
    slot: selectedSlot,
    level: 0,
  };
  const furnCat = FURNITURE_CATALOG[selectedSlot];
  const isMaxFurnLevel = selectedFurn.level >= 7;
  const nextUpgradeCost = !isMaxFurnLevel
    ? furnCat.upgradeCosts[selectedFurn.level]
    : 0;
  const nextRentBonus = !isMaxFurnLevel
    ? furnCat.rentBonusPerLevel[selectedFurn.level]
    : 0;
  const canAffordUpgrade = !isMaxFurnLevel && cash >= nextUpgradeCost;

  const missingCondition = Math.max(0, 100 - room.condition);
  const repairCost = missingCondition * ROOM_REPAIR_COST_PER_POINT;
  const canAffordRepair = missingCondition > 0 && cash >= repairCost;

  const rentPct = Math.round(room.customRentMultiplier * 100);
  const occupancyChance =
    rentPct <= 85
      ? { label: 'Sangat Tinggi (95%)', color: 'text-[#10B981]' }
      : rentPct <= 92
        ? { label: 'Tinggi (82%)', color: 'text-emerald-700' }
        : { label: 'Normal (68%)', color: 'text-amber-700' };

  const handleQuickAction = (action: 'chat' | 'move' | 'warn' | 'evict') => {
    if (!isOccupied) {
      setFeedback('Kamar masih kosong — belum ada penghuni.');
      return;
    }
    if (action === 'chat') {
      chatTenant(room.id);
      setFeedback('Obrolan hangat! Kepuasan penghuni +5.');
    } else if (action === 'warn') {
      warnTenant(room.id);
      setFeedback('Teguran disampaikan ke penghuni.');
    } else if (action === 'evict') {
      evictTenant(room.id);
      setFeedback('Penghuni telah dikeluarkan dari kamar.');
    } else if (action === 'move') {
      const emptyTarget = rooms.find(
        r => r.id !== room.id && r.tenants.length === 0,
      );
      if (!emptyTarget) {
        setFeedback('Tidak ada kamar kosong untuk pindah.');
        return;
      }
      const moved = moveTenant(room.id, emptyTarget.id);
      if (moved) {
        onSelectRoom(emptyTarget.id);
        setFeedback(
          `Penghuni dipindahkan ke Kamar #${getRoomDisplayNumber(rooms, emptyTarget)}.`,
        );
      }
    }
  };

  const handleUpgrade = () => {
    if (isMaxFurnLevel) return;
    if (!canAffordUpgrade) {
      setFeedback('Kas belum mencukupi untuk upgrade furnitur ini.');
      return;
    }
    const ok = upgradeFurniture(room.id, selectedSlot);
    if (ok) {
      setFeedback(
        `${furnCat.label} berhasil naik ke Lv.${selectedFurn.level + 1}!`,
      );
    }
  };

  const handleRepair = () => {
    if (missingCondition <= 0) {
      setFeedback('Kondisi kamar sudah prima 100%.');
      return;
    }
    if (!canAffordRepair) {
      setFeedback('Kas belum mencukupi untuk perawatan kamar.');
      return;
    }
    if (repairRoom(room.id)) {
      setFeedback('Perawatan selesai! Kondisi kamar kembali 100%.');
    }
  };

  const tabs: { id: RoomTabId; label: string }[] = [
    { id: 'fasilitas', label: 'Fasilitas' },
    { id: 'penghuni', label: 'Penghuni' },
    { id: 'harga', label: 'Harga' },
    { id: 'rawat', label: 'Rawat' },
  ];

  return (
    <section
      aria-label={`Detail Kamar #${roomNumber}`}
      className="fixed bottom-0 inset-x-0 z-30 h-[54dvh] min-h-[52dvh] max-h-[56dvh] bg-[#FAF7F2] border-t-2 border-[#E2D9C8] rounded-t-2xl shadow-2xl flex flex-col text-[#1E293B] pb-[env(safe-area-inset-bottom)]"
    >
      {/* Drag Handle */}
      <div className="flex justify-center pt-1.5 pb-1 shrink-0">
        <div className="w-10 h-1 rounded-full bg-[#D5CCB9]" />
      </div>

      {/* ── Header Kamar ───────────────────────────────────────────── */}
      <div className="px-3 pb-2 border-b border-[#E2D9C8] flex items-center justify-between gap-2 shrink-0">
        <div className="flex items-center gap-1.5 min-w-0">
          <button
            type="button"
            onClick={() => rooms.length > 1 && onSelectRoom(prevRoom.id)}
            disabled={rooms.length <= 1}
            aria-label="Kamar Sebelumnya"
            className="w-8 h-8 rounded-xl bg-[#EFE9DC] border-[1.5px] border-[#E2D9C8] border-b-[3px] flex items-center justify-center hover:bg-[#E5DEC9] disabled:opacity-40 active:translate-y-0.5 transition cursor-pointer shrink-0"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>

          <div className="min-w-0 px-1">
            <div className="flex items-center gap-1.5">
              <h2 className="text-sm font-extrabold text-[#1E293B] tabular-nums">
                Kamar #{roomNumber}
              </h2>
              <span className="px-1.5 py-0.5 rounded-md bg-amber-100 border border-[#E2D9C8] text-[10px] font-bold text-amber-900">
                {roomCat.label}
              </span>
            </div>
            <div className="text-[11px] font-bold text-[#10B981] tabular-nums truncate">
              {isOccupied
                ? `${formatRupiah(actualRent)}/bln`
                : `Kosong · Est. ${formatRupiahCompact(maxMarketRent)}/bln`}
            </div>
          </div>

          <button
            type="button"
            onClick={() => rooms.length > 1 && onSelectRoom(nextRoom.id)}
            disabled={rooms.length <= 1}
            aria-label="Kamar Berikutnya"
            className="w-8 h-8 rounded-xl bg-[#EFE9DC] border-[1.5px] border-[#E2D9C8] border-b-[3px] flex items-center justify-center hover:bg-[#E5DEC9] disabled:opacity-40 active:translate-y-0.5 transition cursor-pointer shrink-0"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>

        <button
          type="button"
          onClick={onClose}
          aria-label="Tutup Detail Kamar"
          className="w-8 h-8 rounded-xl bg-[#EFE9DC] border-[1.5px] border-[#E2D9C8] border-b-[3px] flex items-center justify-center text-slate-600 hover:text-[#1E293B] active:translate-y-0.5 transition cursor-pointer shrink-0"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* ── Strip Penghuni + 4 Aksi Cepat ──────────────────────────── */}
      <div className="px-3 py-2 border-b border-[#E2D9C8] bg-[#F4EFE6]/70 flex items-center justify-between gap-2 shrink-0 flex-wrap">
        <div className="flex items-center gap-2 min-w-0">
          <div className="w-8 h-8 rounded-full bg-amber-200 border-[1.5px] border-[#E2D9C8] flex items-center justify-center text-amber-900 shrink-0">
            {isCouple ? (
              <Users className="w-4 h-4" />
            ) : (
              <User className="w-4 h-4" />
            )}
          </div>
          <div className="min-w-0">
            <div className="text-xs font-bold truncate">
              {isOccupied
                ? room.tenants.map(t => t.name).join(' & ')
                : 'Kamar Kosong'}
            </div>
            <div
              className="flex items-center gap-0.5"
              aria-label={`Kepuasan ${avgSatisfaction} dari 100`}
            >
              {Array.from({ length: 5 }).map((_, i) => (
                <Heart
                  key={i}
                  className={`w-3 h-3 ${
                    isOccupied && i < filledHearts
                      ? 'fill-[#EF4444] text-[#EF4444]'
                      : 'text-[#D5CCB9]'
                  }`}
                />
              ))}
              {isOccupied && (
                <span className="ml-1 text-[10px] font-bold text-slate-500 tabular-nums">
                  {avgSatisfaction}%
                </span>
              )}
            </div>
          </div>
        </div>

        {/* 4 Tombol Aksi Cepat */}
        <div className="flex items-center gap-1">
          <QuickActionBtn
            icon={MessageCircle}
            label="Obrolan"
            onClick={() => handleQuickAction('chat')}
          />
          <QuickActionBtn
            icon={ArrowRightLeft}
            label="Pindah"
            onClick={() => handleQuickAction('move')}
          />
          <QuickActionBtn
            icon={Volume2}
            label="Tegur"
            onClick={() => handleQuickAction('warn')}
          />
          <QuickActionBtn
            icon={LogOut}
            label="Usir"
            danger
            onClick={() => handleQuickAction('evict')}
          />
        </div>
      </div>

      {/* Feedback Toast Bar */}
      {feedback && (
        <div
          role="status"
          className="mx-3 mt-1.5 px-2.5 py-1 rounded-xl bg-amber-100 border border-[#F59E0B] text-[11px] font-bold text-amber-950 shrink-0"
        >
          {feedback}
        </div>
      )}

      {/* ── 4 Sub-Tab Navigasi ─────────────────────────────────────── */}
      <div className="px-3 pt-2 shrink-0">
        <div
          role="tablist"
          aria-label="Tab Manajemen Kamar"
          className="grid grid-cols-4 gap-1 bg-[#EFE9DC] p-1 rounded-xl border border-[#E2D9C8]"
        >
          {tabs.map(tab => {
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => setActiveTab(tab.id)}
                className={`py-1 rounded-lg text-xs font-bold transition cursor-pointer ${
                  isActive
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

      {/* ── Konten Tab (Scrollable) ────────────────────────────────── */}
      <div className="flex-1 overflow-y-auto px-3 py-2.5 space-y-2.5">
        {activeTab === 'fasilitas' && (
          <>
            {/* Ringkasan Sewa Aktual vs Harga Pasaran Maks + Bonus Fasilitas */}
            <div className="grid grid-cols-3 gap-1.5 bg-[#EFE9DC]/70 border border-[#E2D9C8] rounded-xl p-2 text-center">
              <div>
                <div className="text-[10px] font-semibold text-slate-500">
                  Sewa Aktual
                </div>
                <div className="text-xs font-extrabold text-[#10B981] tabular-nums">
                  {formatRupiahCompact(actualRent)}
                </div>
              </div>
              <div className="border-x border-[#E2D9C8]">
                <div className="text-[10px] font-semibold text-slate-500">
                  Pasaran Maks
                </div>
                <div className="text-xs font-extrabold text-[#1E293B] tabular-nums">
                  {formatRupiahCompact(maxMarketRent)}
                </div>
              </div>
              <div>
                <div className="text-[10px] font-semibold text-slate-500">
                  Bonus Fasilitas
                </div>
                <div className="text-xs font-extrabold text-amber-700 tabular-nums">
                  +{facilityBonusPct}%
                </div>
              </div>
            </div>

            {/* Grid 2x2 Furnitur (Kiri) + Detail & Tombol Upgrade (Kanan) */}
            <div className="grid grid-cols-12 gap-2 items-stretch">
              {/* Kiri: Grid 2x2 */}
              <div className="col-span-6 grid grid-cols-2 gap-1.5">
                {FURNITURE_SLOTS.map(slot => {
                  const furn = room.furniture.find(f => f.slot === slot) ?? {
                    slot,
                    level: 0,
                  };
                  const Icon = FURNITURE_ICONS[slot];
                  const cat = FURNITURE_CATALOG[slot];
                  const isSlotSelected = selectedSlot === slot;
                  const canUpgrade =
                    furn.level < 7 && cash >= (cat.upgradeCosts[furn.level] ?? Infinity);

                  return (
                    <button
                      key={slot}
                      type="button"
                      onClick={() => setSelectedSlot(slot)}
                      className={`relative rounded-xl p-2 border-[1.5px] border-b-[3px] flex flex-col items-start justify-between gap-1 text-left transition cursor-pointer ${
                        isSlotSelected
                          ? 'bg-amber-50 border-[#F59E0B] ring-1 ring-[#F59E0B]'
                          : 'bg-[#FAF7F2] border-[#E2D9C8] hover:bg-[#F3EDE2]'
                      }`}
                    >
                      <div className="w-full flex items-center justify-between">
                        <Icon className="w-4 h-4 text-amber-700" />
                        {canUpgrade && (
                          <span
                            title="Kas cukup untuk upgrade"
                            className="w-4 h-4 rounded-full bg-emerald-100 text-[#10B981] flex items-center justify-center"
                          >
                            <ArrowUp className="w-2.5 h-2.5 stroke-[3]" />
                          </span>
                        )}
                      </div>
                      <div className="w-full">
                        <div className="text-[11px] font-bold truncate">
                          {cat.label}
                        </div>
                        <div className="text-[10px] font-extrabold text-slate-500 tabular-nums">
                          Lv {furn.level}/7
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>

              {/* Kanan: Detail Furnitur Terpilih + Tombol Beli/Upgrade */}
              <div className="col-span-6 bg-[#FAF7F2] border-[1.5px] border-[#E2D9C8] border-b-[3px] rounded-xl p-2.5 flex flex-col justify-between gap-2">
                <div className="space-y-1">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-extrabold">
                      {furnCat.label}
                    </span>
                    <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-[#EFE9DC] tabular-nums">
                      Lv {selectedFurn.level}
                    </span>
                  </div>

                  {!isMaxFurnLevel ? (
                    <div className="text-[11px] text-slate-600 space-y-0.5">
                      <div>
                        Harga Pasar:{' '}
                        <span className="font-bold text-[#10B981] tabular-nums">
                          +{formatRupiahCompact(nextRentBonus)}/bln
                        </span>
                      </div>
                      <div>
                        Efek Nyaman:{' '}
                        <span className="font-bold text-amber-700">
                          +Kepuasan
                        </span>
                      </div>
                    </div>
                  ) : (
                    <p className="text-[11px] font-bold text-amber-700">
                      Kualitas furnitur maksimal untuk kamar ini.
                    </p>
                  )}
                </div>

                {isMaxFurnLevel ? (
                  <div className="w-full py-2 px-2 rounded-xl bg-amber-100 border border-[#F59E0B] text-center text-[11px] font-extrabold text-amber-900 flex items-center justify-center gap-1">
                    <Sparkles className="w-3.5 h-3.5" />
                    Sudah level tertinggi ✨
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={handleUpgrade}
                    disabled={!canAffordUpgrade}
                    className={`w-full py-2 px-2 rounded-xl border-b-4 text-xs font-extrabold text-white transition flex flex-col items-center justify-center cursor-pointer active:translate-y-0.5 ${
                      canAffordUpgrade
                        ? 'bg-[#10B981] border-emerald-700 hover:bg-emerald-600'
                        : 'bg-slate-300 border-slate-400 text-slate-600 cursor-not-allowed'
                    }`}
                  >
                    <span>
                      {selectedFurn.level === 0 ? 'Beli Lv 1' : `Upgrade Lv ${selectedFurn.level + 1}`}
                    </span>
                    <span className="text-[10px] font-bold tabular-nums opacity-95">
                      {formatRupiahCompact(nextUpgradeCost)}
                    </span>
                  </button>
                )}
              </div>
            </div>
          </>
        )}

        {activeTab === 'penghuni' && (
          <div className="space-y-2">
            {!isOccupied ? (
              <div className="bg-[#EFE9DC]/60 border border-[#E2D9C8] rounded-xl p-4 text-center space-y-1">
                <p className="text-xs font-bold text-[#1E293B]">
                  Belum ada penghuni di kamar ini
                </p>
                <p className="text-[11px] text-slate-500">
                  Tingkatkan reputasi kos atau turunkan tarif sewa agar calon penghuni segera masuk.
                </p>
              </div>
            ) : (
              room.tenants.map(tenant => {
                const seed = hashSeed(tenant.id);
                const job = OCCUPATIONS[seed % OCCUPATIONS.length];
                const monthsStayed = Math.max(1, ((totalGameDays + seed) % 6) + 1);
                return (
                  <div
                    key={tenant.id}
                    className="bg-[#FAF7F2] border-[1.5px] border-[#E2D9C8] border-b-[3px] rounded-xl p-2.5 space-y-2"
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <span className="w-7 h-7 rounded-full bg-amber-200 flex items-center justify-center text-amber-900">
                          <User className="w-4 h-4" />
                        </span>
                        <div>
                          <div className="text-xs font-extrabold">
                            {tenant.name}
                          </div>
                          <div className="text-[10px] text-slate-500 flex items-center gap-2">
                            <span className="inline-flex items-center gap-0.5">
                              <Briefcase className="w-3 h-3" />
                              {job}
                            </span>
                            <span className="inline-flex items-center gap-0.5 tabular-nums">
                              <Clock className="w-3 h-3" />
                              {monthsStayed} bln
                            </span>
                          </div>
                        </div>
                      </div>
                      <span className="text-[11px] font-extrabold text-amber-700 tabular-nums">
                        Puas {tenant.satisfaction}%
                      </span>
                    </div>

                    <div className="grid grid-cols-3 gap-1.5 pt-1.5 border-t border-[#E2D9C8] text-[10px]">
                      <div className="bg-[#EFE9DC]/70 rounded-lg px-2 py-1">
                        <span className="text-slate-500 block">Kondisi</span>
                        <span className="font-bold tabular-nums">
                          {room.condition}%
                        </span>
                      </div>
                      <div className="bg-[#EFE9DC]/70 rounded-lg px-2 py-1">
                        <span className="text-slate-500 block">Tarif</span>
                        <span className="font-bold tabular-nums">
                          {rentPct}% Pasar
                        </span>
                      </div>
                      <div className="bg-[#EFE9DC]/70 rounded-lg px-2 py-1">
                        <span className="text-slate-500 block">Fasilitas</span>
                        <span className="font-bold tabular-nums">
                          +{facilityBonusPct}%
                        </span>
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        )}

        {activeTab === 'harga' && (
          <div className="bg-[#FAF7F2] border-[1.5px] border-[#E2D9C8] border-b-[3px] rounded-xl p-3 space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <div className="text-xs font-extrabold">Penyesuaian Tarif Sewa</div>
                <div className="text-[11px] text-slate-500">
                  Atur tarif antara 80%–100% dari harga pasaran maks
                </div>
              </div>
              <span className="px-2 py-1 rounded-lg bg-[#EFE9DC] border border-[#E2D9C8] text-xs font-extrabold tabular-nums">
                {rentPct}%
              </span>
            </div>

            <input
              type="range"
              min={80}
              max={100}
              step={1}
              value={rentPct}
              aria-label="Persentase Tarif Sewa"
              onChange={e =>
                setRoomRentMultiplier(room.id, Number(e.target.value) / 100)
              }
              className="w-full accent-[#F59E0B] cursor-pointer"
            />

            <div className="flex items-center justify-between text-xs pt-1 border-t border-[#E2D9C8]">
              <div>
                <span className="text-slate-500 text-[11px] block">
                  Tarif Baru
                </span>
                <span className="font-extrabold text-[#1E293B] tabular-nums">
                  {formatRupiah(
                    Math.round(
                      maxMarketRent *
                        room.customRentMultiplier *
                        (1 + facilityBonusPct / 100) *
                        (isCouple ? 1.4 : 1),
                    ),
                  )}
                  /bln
                </span>
              </div>
              <div className="text-right">
                <span className="text-slate-500 text-[11px] block">
                  Peluang Okupansi
                </span>
                <span className={`font-extrabold ${occupancyChance.color}`}>
                  {occupancyChance.label}
                </span>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'rawat' && (
          <div className="bg-[#FAF7F2] border-[1.5px] border-[#E2D9C8] border-b-[3px] rounded-xl p-3 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1.5">
                <Wrench className="w-4 h-4 text-amber-700" />
                <span className="text-xs font-extrabold">
                  Kondisi Fisik Kamar
                </span>
              </div>
              <span className="text-xs font-extrabold tabular-nums">
                {room.condition}%
              </span>
            </div>

            <div className="h-3 w-full rounded-full bg-[#E2D9C8] overflow-hidden">
              <div
                className={`h-full rounded-full transition-all ${
                  room.condition >= 70
                    ? 'bg-[#10B981]'
                    : room.condition >= 40
                      ? 'bg-[#F59E0B]'
                      : 'bg-[#EF4444]'
                }`}
                style={{ width: `${Math.max(0, Math.min(100, room.condition))}%` }}
              />
            </div>

            {missingCondition <= 0 ? (
              <div className="py-2 rounded-xl bg-emerald-50 border border-emerald-200 text-center text-xs font-bold text-emerald-800">
                Kondisi kamar sudah prima (100%) ✨
              </div>
            ) : (
              <button
                type="button"
                onClick={handleRepair}
                disabled={!canAffordRepair}
                className={`w-full py-2.5 px-3 rounded-xl border-b-4 text-xs font-extrabold flex items-center justify-center gap-2 transition cursor-pointer active:translate-y-0.5 ${
                  canAffordRepair
                    ? 'bg-[#10B981] border-emerald-700 text-white hover:bg-emerald-600'
                    : 'bg-slate-300 border-slate-400 text-slate-600 cursor-not-allowed'
                }`}
              >
                <Hammer className="w-4 h-4" />
                <span>
                  Perawatan Instan ({formatRupiah(repairCost)})
                </span>
              </button>
            )}
          </div>
        )}
      </div>
    </section>
  );
}

function QuickActionBtn({
  icon: Icon,
  label,
  danger = false,
  onClick,
}: {
  icon: LucideIcon;
  label: string;
  danger?: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`px-2 py-1 rounded-lg border-[1.5px] border-b-[3px] text-[10px] font-bold flex items-center gap-1 transition cursor-pointer active:translate-y-0.5 ${
        danger
          ? 'bg-red-50 border-red-200 text-[#EF4444] hover:bg-red-100'
          : 'bg-[#FAF7F2] border-[#E2D9C8] text-[#1E293B] hover:bg-[#EFE9DC]'
      }`}
    >
      <Icon className="w-3 h-3 shrink-0" />
      <span className="hidden sm:inline">{label}</span>
    </button>
  );
}

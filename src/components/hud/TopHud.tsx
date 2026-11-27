import { useEffect, useRef, useState } from 'react';
import {
  Award,
  Bell,
  Calendar,
  Cloud,
  CloudOff,
  FastForward,
  Home,
  Pause,
  Play,
  Receipt,
  Sparkles,
  Users,
  Wallet,
  Zap,
} from 'lucide-react';
import { BASE_MONTHLY_OPEX, BUSINESS_CATALOG } from '../../data/catalog';
import { computeOwnerLevel, useGameStore } from '../../store/useGameStore';
import type { TimeSpeed } from '../../types/game';

export interface TopHudProps {
  /** Nama properti kos yang ditampilkan di kartu kiri */
  kosName?: string;
  /** Status sinkronisasi cloud: true = Synced, false = Lokal */
  isCloudSynced?: boolean;
  /** Jumlah calon penghuni dalam antrean (opsional) */
  queueCount?: number;
  /** Callback saat tombol lonceng riwayat event ditekan */
  onOpenEventLog?: () => void;
  /** Callback saat banner ticker event aktif ditekan */
  onOpenActiveEvent?: () => void;
}

interface FloatingDelta {
  id: number;
  amount: number;
}

/** Format nominal Rupiah ke bentuk ringkas (rb / jt / M) untuk HUD mobile. */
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

export function TopHud({
  kosName = 'Kos Nusantara',
  isCloudSynced = false,
  queueCount,
  onOpenEventLog,
  onOpenActiveEvent,
}: TopHudProps) {
  const cash = useGameStore(s => s.cash);
  const reputation = useGameStore(s => s.reputation);
  const currentDay = useGameStore(s => s.currentDay);
  const currentMonth = useGameStore(s => s.currentMonth);
  const timeSpeed = useGameStore(s => s.timeSpeed);
  const rooms = useGameStore(s => s.rooms);
  const facilities = useGameStore(s => s.facilities);
  const landParcels = useGameStore(s => s.landParcels);
  const specialBuildings = useGameStore(s => s.specialBuildings);
  const ornaments = useGameStore(s => s.ornaments);
  const investments = useGameStore(s => s.investments);
  const loans = useGameStore(s => s.loans);
  const activeEvent = useGameStore(s => s.activeEvent);
  const eventLog = useGameStore(s => s.eventLog);
  const devModeEnabled = useGameStore(s => s.settings.devModeEnabled);
  const setTimeSpeed = useGameStore(s => s.setTimeSpeed);

  // Animasi teks hijau melayang saat kas bertambah
  const prevCashRef = useRef<number>(cash);
  const deltaIdRef = useRef<number>(0);
  const [cashDeltas, setCashDeltas] = useState<FloatingDelta[]>([]);

  useEffect(() => {
    const prev = prevCashRef.current;
    prevCashRef.current = cash;
    const diff = cash - prev;
    if (diff > 0) {
      const id = ++deltaIdRef.current;
      setCashDeltas(list => [...list.slice(-2), { id, amount: diff }]);
      const timer = setTimeout(() => {
        setCashDeltas(list => list.filter(item => item.id !== id));
      }, 1450);
      return () => clearTimeout(timer);
    }
  }, [cash]);

  // Kalkulasi statistik properti & keuangan
  const totalTenants = rooms.reduce((sum, r) => sum + r.tenants.length, 0);
  const occupiedRooms = rooms.filter(r => r.tenants.length > 0).length;
  const builtFacilities = facilities.filter(f => f.built);

  const totalPropertyAsset =
    rooms.reduce((sum, r) => sum + r.buildCost, 0) +
    builtFacilities.reduce((sum, f) => sum + f.buildCost, 0) +
    landParcels
      .filter(p => p.owned)
      .reduce(
        (sum, p) =>
          sum +
          p.purchasePrice +
          (p.builtBusiness ? BUSINESS_CATALOG[p.builtBusiness].buildCost : 0),
        0,
      ) +
    specialBuildings
      .filter(sb => sb.built)
      .reduce((sum, sb) => sum + sb.buildCost, 0) +
    ornaments.filter(o => o.built).reduce((sum, o) => sum + o.assetValue, 0);

  const totalInvestmentValue = investments.reduce(
    (sum, inv) => sum + inv.unitsOwned * inv.currentPrice,
    0,
  );
  const netWorth = cash + totalPropertyAsset + totalInvestmentValue;

  const businessUpkeep = landParcels
    .filter(p => p.owned && p.builtBusiness !== null)
    .reduce(
      (sum, p) => sum + (p.builtBusiness ? BUSINESS_CATALOG[p.builtBusiness].monthlyUpkeep : 0),
      0,
    );

  const estimatedMonthlyBill =
    BASE_MONTHLY_OPEX +
    builtFacilities.reduce((sum, f) => sum + f.monthlyUpkeep, 0) +
    businessUpkeep +
    loans.reduce((sum, loan) => sum + loan.monthlyPayment, 0);

  const clampedReputation = Math.max(0, Math.min(100, reputation));
  const ownerLevel = computeOwnerLevel(rooms.length, builtFacilities.length, clampedReputation);

  const speedOptions: { value: TimeSpeed; label: string; icon: React.ReactNode }[] = [
    { value: 0, label: '0', icon: <Pause className="w-3 h-3" /> },
    { value: 1, label: '1x', icon: <Play className="w-3 h-3" /> },
    { value: 2, label: '2x', icon: <FastForward className="w-3 h-3" /> },
  ];
  if (devModeEnabled) {
    speedOptions.push({ value: 5, label: '5x', icon: <Zap className="w-3 h-3" /> });
  }

  return (
    <header className="sticky top-0 z-30 w-full px-3 pt-2.5 pb-1.5 pointer-events-none">
      <div className="max-w-2xl mx-auto space-y-2 pointer-events-auto">
        {/* ── Baris Utama: Kartu Kiri & Kartu Kanan ─────────────────── */}
        <div className="grid grid-cols-12 gap-2 items-stretch">
          {/* Kartu Kiri: Identitas Kos, Level Pemilik & Reputasi */}
          <section
            aria-label="Info Kos dan Reputasi"
            className="col-span-5 bg-[#FAF7F2] border-[1.5px] border-[#E2D9C8] border-b-4 rounded-2xl p-2.5 text-[#1E293B] shadow-sm flex flex-col justify-between gap-2"
          >
            <div className="flex items-start justify-between gap-1.5">
              <div className="min-w-0">
                <div className="flex items-center gap-1 text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                  <Home className="w-3 h-3 text-amber-600 shrink-0" />
                  <span className="truncate">Properti</span>
                </div>
                <h1 className="text-sm font-bold leading-tight truncate text-[#1E293B] mt-0.5">
                  {kosName}
                </h1>
              </div>

              <span className="shrink-0 inline-flex items-center gap-1 px-1.5 py-0.5 rounded-lg bg-amber-100/80 border border-[#E2D9C8] text-[11px] font-bold text-amber-900 tabular-nums">
                <Award className="w-3 h-3 text-[#F59E0B]" />
                Lv.{ownerLevel}
              </span>
            </div>

            {/* Progress Bar Reputasi (0–100, aksen #F59E0B) */}
            <div className="space-y-1">
              <div className="flex items-center justify-between text-[11px] font-semibold">
                <span className="text-slate-600">Reputasi</span>
                <span className="tabular-nums font-bold text-[#1E293B]">
                  {clampedReputation}
                  <span className="text-slate-400 font-normal">/100</span>
                </span>
              </div>
              <div
                role="progressbar"
                aria-valuenow={clampedReputation}
                aria-valuemin={0}
                aria-valuemax={100}
                aria-label="Reputasi Kos"
                className="h-2 w-full rounded-full bg-[#E2D9C8]/70 overflow-hidden"
              >
                <div
                  className="h-full rounded-full bg-[#F59E0B] transition-all duration-300 ease-out"
                  style={{ width: `${clampedReputation}%` }}
                />
              </div>
            </div>
          </section>

          {/* Kartu Kanan: Kalender, Kontrol Waktu, Kas, Net Worth, Tagihan */}
          <section
            aria-label="Kalender dan Ringkasan Keuangan"
            className="col-span-7 bg-[#FAF7F2] border-[1.5px] border-[#E2D9C8] border-b-4 rounded-2xl p-2.5 text-[#1E293B] shadow-sm flex flex-col justify-between gap-2"
          >
            {/* Baris Atas: Kalender & Toggle Kecepatan */}
            <div className="flex items-center justify-between gap-1.5">
              <div className="flex items-center gap-1.5 min-w-0">
                <Calendar className="w-3.5 h-3.5 text-amber-700 shrink-0" />
                <span className="text-xs font-bold text-[#1E293B] tabular-nums truncate">
                  Bulan {currentMonth}, Hari {currentDay}
                </span>
              </div>

              <div
                role="group"
                aria-label="Kecepatan Waktu"
                className="inline-flex items-center bg-[#EFE9DC] border border-[#E2D9C8] rounded-xl p-0.5 shrink-0"
              >
                {speedOptions.map(opt => {
                  const isActive = timeSpeed === opt.value;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => setTimeSpeed(opt.value)}
                      aria-pressed={isActive}
                      aria-label={`Kecepatan ${opt.label === '0' ? 'Jeda' : opt.label}`}
                      className={`inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-lg text-[11px] font-bold tabular-nums transition-all cursor-pointer ${
                        isActive
                          ? 'bg-[#1E293B] text-[#FAF7F2] shadow-xs'
                          : 'text-slate-600 hover:text-[#1E293B]'
                      }`}
                    >
                      {opt.icon}
                      <span>{opt.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Baris Bawah: Kas, Total Aset, Tagihan/bln */}
            <div className="grid grid-cols-3 gap-1.5 pt-1 border-t border-[#E2D9C8]/80">
              {/* Kas + Animasi Delta Hijau Melayang */}
              <div className="relative min-w-0">
                <div className="flex items-center gap-1 text-[10px] font-semibold text-slate-500">
                  <Wallet className="w-3 h-3 text-[#10B981] shrink-0" />
                  <span className="truncate">Kas</span>
                </div>
                <div className="text-xs font-extrabold text-[#1E293B] tabular-nums truncate">
                  {formatRupiahCompact(cash)}
                </div>

                {/* Floating +Kas */}
                <div className="pointer-events-none absolute -top-3 left-0 right-0 overflow-visible">
                  {cashDeltas.map(delta => (
                    <span
                      key={delta.id}
                      className="animate-float-up-fade inline-block text-[11px] font-extrabold text-[#10B981] tabular-nums drop-shadow-xs whitespace-nowrap"
                    >
                      +{formatRupiahCompact(delta.amount)}
                    </span>
                  ))}
                </div>
              </div>

              {/* Total Aset (Net Worth) */}
              <div className="min-w-0">
                <div className="text-[10px] font-semibold text-slate-500 truncate">
                  Total Aset
                </div>
                <div className="text-xs font-extrabold text-[#1E293B] tabular-nums truncate">
                  {formatRupiahCompact(netWorth)}
                </div>
              </div>

              {/* Estimasi Tagihan/bln */}
              <div className="min-w-0">
                <div className="flex items-center gap-0.5 text-[10px] font-semibold text-slate-500">
                  <Receipt className="w-3 h-3 text-[#EF4444] shrink-0" />
                  <span className="truncate">Tagihan/bln</span>
                </div>
                <div className="text-xs font-extrabold text-[#EF4444] tabular-nums truncate">
                  {formatRupiahCompact(estimatedMonthlyBill)}
                </div>
              </div>
            </div>
          </section>
        </div>

        {/* ── Baris Chip Bawah HUD ──────────────────────────────────── */}
        <div className="flex items-center justify-between gap-1.5 flex-wrap">
          <div className="flex items-center gap-1.5 flex-wrap">
            {/* Chip Penghuni / Antrean */}
            <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-[#FAF7F2] border-[1.5px] border-[#E2D9C8] border-b-[3px] text-[11px] font-semibold text-[#1E293B] tabular-nums shadow-xs">
              <Users className="w-3.5 h-3.5 text-amber-700 shrink-0" />
              <span>
                {totalTenants} Penghuni
                <span className="text-slate-400 font-normal">
                  {' '}
                  ({occupiedRooms}/{rooms.length})
                </span>
              </span>
              {typeof queueCount === 'number' && (
                <span className="pl-1.5 border-l border-[#E2D9C8] text-amber-800 font-bold">
                  Antrean: {queueCount}
                </span>
              )}
            </div>

            {/* Chip Status Cloud Sync */}
            <div
              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-xl bg-[#FAF7F2] border-[1.5px] border-[#E2D9C8] border-b-[3px] text-[11px] font-semibold shadow-xs ${
                isCloudSynced ? 'text-emerald-700' : 'text-slate-600'
              }`}
            >
              {isCloudSynced ? (
                <>
                  <Cloud className="w-3.5 h-3.5 text-[#10B981]" />
                  <span>Synced</span>
                </>
              ) : (
                <>
                  <CloudOff className="w-3.5 h-3.5 text-amber-600" />
                  <span>Lokal</span>
                </>
              )}
            </div>
          </div>

          {/* Ikon Lonceng Riwayat Event */}
          <button
            type="button"
            onClick={onOpenEventLog}
            aria-label="Buka Riwayat Event"
            className="relative inline-flex items-center gap-1 px-2.5 py-1 rounded-xl bg-[#FAF7F2] border-[1.5px] border-[#E2D9C8] border-b-[3px] text-[11px] font-semibold text-[#1E293B] hover:bg-[#F3EDE2] active:translate-y-0.5 transition cursor-pointer shadow-xs"
          >
            <Bell className="w-3.5 h-3.5 text-amber-700" />
            <span className="tabular-nums">{eventLog.length}</span>
            {activeEvent && (
              <span
                aria-hidden="true"
                className="w-2 h-2 rounded-full bg-[#EF4444] animate-pulse"
              />
            )}
          </button>
        </div>

        {/* ── Banner Ticker Status Aktif (jika ada) ─────────────────── */}
        {activeEvent && (
          <button
            type="button"
            onClick={onOpenActiveEvent}
            className="w-full flex items-center justify-between gap-2 px-3 py-1.5 rounded-xl bg-[#FAF7F2] border-[1.5px] border-[#F59E0B] border-b-[3px] text-left text-xs text-[#1E293B] shadow-xs hover:bg-amber-50/70 transition cursor-pointer"
          >
            <div className="flex items-center gap-2 min-w-0">
              <Sparkles className="w-3.5 h-3.5 text-[#F59E0B] shrink-0" />
              <span className="font-bold truncate">{activeEvent.event.title}</span>
              <span className="text-slate-600 truncate hidden sm:inline">
                — {activeEvent.event.description}
              </span>
            </div>
            <span className="shrink-0 text-[11px] font-bold text-amber-700">
              Tanggapi →
            </span>
          </button>
        )}
      </div>
    </header>
  );
}

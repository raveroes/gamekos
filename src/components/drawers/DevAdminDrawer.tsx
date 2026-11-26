import { useState } from 'react';
import {
  CalendarClock,
  Coins,
  FastForward,
  Flame,
  Hammer,
  TrendingDown,
  TrendingUp,
  Wrench,
  X,
  Zap,
} from 'lucide-react';
import { useGameStore } from '../../store/useGameStore';

export interface DevAdminDrawerProps {
  onClose: () => void;
}

export function DevAdminDrawer({ onClose }: DevAdminDrawerProps) {
  const cash = useGameStore(s => s.cash);
  const timeSpeed = useGameStore(s => s.timeSpeed);
  const devInjectCash = useGameStore(s => s.devInjectCash);
  const devSkipDays = useGameStore(s => s.devSkipDays);
  const devJumpToMonthEnd = useGameStore(s => s.devJumpToMonthEnd);
  const setTimeSpeed = useGameStore(s => s.setTimeSpeed);
  const devMaxAllRoomsAndFacilities = useGameStore(s => s.devMaxAllRoomsAndFacilities);
  const triggerRandomEvent = useGameStore(s => s.triggerRandomEvent);
  const devTriggerViral = useGameStore(s => s.devTriggerViral);
  const devShiftMarketPrices = useGameStore(s => s.devShiftMarketPrices);

  const [customCash, setCustomCash] = useState('5000000');

  return (
    <section
      role="dialog"
      aria-modal="true"
      aria-label="Dev Admin Panel"
      className="fixed inset-x-0 bottom-0 z-40 h-[62dvh] max-h-[68dvh] bg-[#FAF7F2] border-t-2 border-[#F59E0B] rounded-t-2xl shadow-2xl flex flex-col text-[#1E293B] pb-[env(safe-area-inset-bottom)]"
    >
      <div className="flex justify-center pt-1.5 pb-1 shrink-0">
        <div className="w-10 h-1 rounded-full bg-[#F59E0B]/60" />
      </div>
      <div className="px-4 pb-2.5 border-b border-[#E2D9C8] flex items-center justify-between gap-2 shrink-0">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-xl bg-amber-100 border border-[#F59E0B] flex items-center justify-center text-amber-800">
            <Wrench className="w-4 h-4" />
          </div>
          <div>
            <h2 className="text-sm font-extrabold">Dev / Admin Console</h2>
            <p className="text-[11px] font-bold text-[#10B981] tabular-nums">
              Kas: Rp {Math.round(cash).toLocaleString('id-ID')}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Tutup Dev Console"
          className="w-8 h-8 rounded-xl bg-[#EFE9DC] border-[1.5px] border-[#E2D9C8] border-b-[3px] flex items-center justify-center cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto px-4 py-3 space-y-3">
        {/* Suntik Kas */}
        <div className="bg-[#FAF7F2] border-[1.5px] border-[#E2D9C8] border-b-4 rounded-2xl p-3 space-y-2">
          <div className="text-xs font-extrabold flex items-center gap-1.5">
            <Coins className="w-4 h-4 text-[#F59E0B]" />
            Suntik Kas
          </div>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => devInjectCash(10_000_000)}
              className="py-2 rounded-xl bg-[#10B981] border-b-4 border-emerald-700 text-white text-xs font-extrabold tabular-nums cursor-pointer"
            >
              +Rp 10 Jt
            </button>
            <button
              type="button"
              onClick={() => devInjectCash(100_000_000)}
              className="py-2 rounded-xl bg-[#10B981] border-b-4 border-emerald-700 text-white text-xs font-extrabold tabular-nums cursor-pointer"
            >
              +Rp 100 Jt
            </button>
          </div>
          <div className="flex gap-2">
            <input
              type="number"
              value={customCash}
              onChange={e => setCustomCash(e.target.value)}
              className="flex-1 px-3 py-1.5 rounded-xl bg-white border-[1.5px] border-[#E2D9C8] text-xs font-bold tabular-nums outline-none"
              placeholder="Nominal bebas"
            />
            <button
              type="button"
              onClick={() => devInjectCash(Number(customCash) || 0)}
              className="px-3 py-1.5 rounded-xl bg-[#1E293B] text-white text-xs font-extrabold cursor-pointer"
            >
              Tambah
            </button>
          </div>
        </div>

        {/* Kontrol Waktu */}
        <div className="bg-[#FAF7F2] border-[1.5px] border-[#E2D9C8] border-b-4 rounded-2xl p-3 space-y-2">
          <div className="text-xs font-extrabold flex items-center gap-1.5">
            <CalendarClock className="w-4 h-4 text-[#F59E0B]" />
            Kontrol Waktu
          </div>
          <div className="grid grid-cols-3 gap-1.5">
            <button
              type="button"
              onClick={() => devSkipDays(1)}
              className="py-2 px-2 rounded-xl bg-[#EFE9DC] border-[1.5px] border-[#E2D9C8] border-b-[3px] text-[11px] font-extrabold inline-flex items-center justify-center gap-1 cursor-pointer"
            >
              <FastForward className="w-3.5 h-3.5" />
              Skip +1 Hari
            </button>
            <button
              type="button"
              onClick={devJumpToMonthEnd}
              className="py-2 px-2 rounded-xl bg-[#EFE9DC] border-[1.5px] border-[#E2D9C8] border-b-[3px] text-[11px] font-extrabold cursor-pointer"
            >
              Lompat Tgl 1
            </button>
            <button
              type="button"
              onClick={() => setTimeSpeed(5)}
              className={`py-2 px-2 rounded-xl border-[1.5px] border-b-[3px] text-[11px] font-extrabold inline-flex items-center justify-center gap-1 cursor-pointer ${
                timeSpeed === 5
                  ? 'bg-[#F59E0B] border-amber-700 text-white'
                  : 'bg-[#EFE9DC] border-[#E2D9C8] text-[#1E293B]'
              }`}
            >
              <Zap className="w-3.5 h-3.5" />
              Speed 5x
            </button>
          </div>
        </div>

        {/* Ekspansi Instan */}
        <div className="bg-[#FAF7F2] border-[1.5px] border-[#E2D9C8] border-b-4 rounded-2xl p-3 space-y-2">
          <div className="text-xs font-extrabold flex items-center gap-1.5">
            <Hammer className="w-4 h-4 text-[#F59E0B]" />
            Ekspansi Instan
          </div>
          <button
            type="button"
            onClick={devMaxAllRoomsAndFacilities}
            className="w-full py-2 rounded-xl bg-[#F59E0B] border-b-4 border-amber-700 text-white text-xs font-extrabold cursor-pointer"
          >
            Selesaikan Konstruksi & Upgrade Semua Furnitur Lv 7
          </button>
        </div>

        {/* Kontrol Event & Pasar */}
        <div className="bg-[#FAF7F2] border-[1.5px] border-[#E2D9C8] border-b-4 rounded-2xl p-3 space-y-2">
          <div className="text-xs font-extrabold flex items-center gap-1.5">
            <Flame className="w-4 h-4 text-[#EF4444]" />
            Kontrol Event & Pasar Investasi
          </div>
          <div className="grid grid-cols-2 gap-1.5">
            <button
              type="button"
              onClick={triggerRandomEvent}
              className="py-2 rounded-xl bg-[#EFE9DC] border-[1.5px] border-[#E2D9C8] border-b-[3px] text-[11px] font-extrabold cursor-pointer"
            >
              Picu Random Event
            </button>
            <button
              type="button"
              onClick={devTriggerViral}
              className="py-2 rounded-xl bg-amber-100 border-[1.5px] border-[#F59E0B] border-b-[3px] text-[11px] font-extrabold text-amber-900 cursor-pointer"
            >
              Trigger Kos Viral (+15)
            </button>
            <button
              type="button"
              onClick={() => devShiftMarketPrices(0.15)}
              className="py-2 rounded-xl bg-emerald-100 border-[1.5px] border-emerald-300 border-b-[3px] text-[11px] font-extrabold text-emerald-900 inline-flex items-center justify-center gap-1 cursor-pointer"
            >
              <TrendingUp className="w-3.5 h-3.5" />
              Pasar +15%
            </button>
            <button
              type="button"
              onClick={() => devShiftMarketPrices(-0.15)}
              className="py-2 rounded-xl bg-red-100 border-[1.5px] border-red-300 border-b-[3px] text-[11px] font-extrabold text-red-900 inline-flex items-center justify-center gap-1 cursor-pointer"
            >
              <TrendingDown className="w-3.5 h-3.5" />
              Pasar -15%
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}

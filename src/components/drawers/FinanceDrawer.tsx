import { useState } from 'react';
import {
  CheckCircle2,
  Landmark,
  Receipt,
  TrendingUp,
  Wallet,
  X,
} from 'lucide-react';
import { BASE_MONTHLY_OPEX } from '../../data/catalog';
import { calcActualRent } from '../../lib/rent';
import { useGameStore } from '../../store/useGameStore';

export interface FinanceDrawerProps {
  onClose: () => void;
}

const LOAN_PACKAGES = [
  { id: 'mikro', label: 'Kredit Mikro', principal: 10_000_000, months: 6 },
  { id: 'ekspansi', label: 'Kredit Ekspansi', principal: 25_000_000, months: 12 },
  { id: 'properti', label: 'Kredit Properti', principal: 60_000_000, months: 24 },
];

function formatRupiah(value: number): string {
  const sign = value < 0 ? '-' : '';
  return `${sign}Rp ${Math.abs(Math.round(value)).toLocaleString('id-ID')}`;
}

export function FinanceDrawer({ onClose }: FinanceDrawerProps) {
  const cash = useGameStore(s => s.cash);
  const rooms = useGameStore(s => s.rooms);
  const facilities = useGameStore(s => s.facilities);
  const loans = useGameStore(s => s.loans);
  const lastMonthSummary = useGameStore(s => s.lastMonthSummary);

  const takeLoan = useGameStore(s => s.takeLoan);
  const repayLoan = useGameStore(s => s.repayLoan);

  const [feedback, setFeedback] = useState<string | null>(null);

  const hasLift = facilities.some(f => f.id === 'lift' && f.built);
  const roomRentIncome = rooms.reduce(
    (sum, r) => sum + calcActualRent(r, facilities, hasLift),
    0,
  );
  const facilityIncome = facilities
    .filter(f => f.built)
    .reduce((sum, f) => sum + f.monthlyIncome, 0);
  const facilityUpkeep = facilities
    .filter(f => f.built)
    .reduce((sum, f) => sum + f.monthlyUpkeep, 0);
  const loanPayments = loans.reduce((sum, l) => sum + l.monthlyPayment, 0);

  const projectedIncome = roomRentIncome + facilityIncome;
  const projectedExpenses = BASE_MONTHLY_OPEX + facilityUpkeep + loanPayments;
  const projectedNet = projectedIncome - projectedExpenses;

  return (
    <section
      role="dialog"
      aria-modal="true"
      aria-label="Menu Keuangan"
      className="fixed inset-x-0 bottom-0 z-30 h-[62dvh] max-h-[68dvh] bg-[#FAF7F2] border-t-2 border-[#E2D9C8] rounded-t-2xl shadow-2xl flex flex-col text-[#1E293B] pb-[env(safe-area-inset-bottom)]"
    >
      {/* Handle & Header */}
      <div className="flex justify-center pt-1.5 pb-1 shrink-0">
        <div className="w-10 h-1 rounded-full bg-[#D5CCB9]" />
      </div>
      <div className="px-4 pb-2.5 border-b border-[#E2D9C8] flex items-center justify-between gap-2 shrink-0">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-xl bg-amber-100 border border-[#E2D9C8] flex items-center justify-center text-amber-800">
            <Wallet className="w-4 h-4" />
          </div>
          <div>
            <h2 className="text-sm font-extrabold">Keuangan & Pinjaman</h2>
            <p className="text-[11px] font-bold text-[#10B981] tabular-nums">
              Kas: {formatRupiah(cash)}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Tutup Menu Keuangan"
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

      {/* Body */}
      <div className="flex-1 overflow-y-auto px-4 py-3 space-y-4">
        {/* ── Laporan Tutup Buku Tanggal 1 ─────────────────────────── */}
        <div className="bg-[#FAF7F2] border-[1.5px] border-[#E2D9C8] border-b-4 rounded-2xl p-3 space-y-2.5">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-600 flex items-center gap-1.5">
              <Receipt className="w-3.5 h-3.5 text-[#F59E0B]" />
              Laporan Tutup Buku Tanggal 1
            </h3>
            {lastMonthSummary && (
              <span className="px-2 py-0.5 rounded-md bg-[#EFE9DC] text-[10px] font-bold tabular-nums">
                Bulan {lastMonthSummary.month}
              </span>
            )}
          </div>

          {/* Proyeksi / Rincian Bulan Berjalan */}
          <div className="space-y-1 text-xs">
            <Row label="Sewa Kamar" value={formatRupiah(roomRentIncome)} positive />
            <Row label="Pemasukan Fasilitas" value={formatRupiah(facilityIncome)} positive />
            <Row
              label="Operasional & Perawatan"
              value={`-${formatRupiah(BASE_MONTHLY_OPEX + facilityUpkeep)}`}
              negative
            />
            <Row
              label="Cicilan Pinjaman"
              value={`-${formatRupiah(loanPayments)}`}
              negative
            />
            <div className="pt-1.5 border-t border-[#E2D9C8] flex items-center justify-between font-extrabold">
              <span>Proyeksi Arus Kas Bersih</span>
              <span
                className={`tabular-nums ${
                  projectedNet >= 0 ? 'text-[#10B981]' : 'text-[#EF4444]'
                }`}
              >
                {projectedNet >= 0 ? '+' : ''}
                {formatRupiah(projectedNet)}
              </span>
            </div>
          </div>

          {lastMonthSummary && (
            <div className="bg-[#EFE9DC]/70 border border-[#E2D9C8] rounded-xl p-2.5 text-[11px] flex items-center justify-between">
              <div>
                <span className="text-slate-500 block">
                  Realisasi Bulan {lastMonthSummary.month} (Okupansi{' '}
                  {Math.round(lastMonthSummary.occupancyRate * 100)}%)
                </span>
                <span className="font-bold tabular-nums">
                  Masuk {formatRupiah(lastMonthSummary.totalIncome)} · Keluar{' '}
                  {formatRupiah(lastMonthSummary.totalExpenses)}
                </span>
              </div>
              <span
                className={`font-extrabold tabular-nums ${
                  lastMonthSummary.netProfit >= 0 ? 'text-[#10B981]' : 'text-[#EF4444]'
                }`}
              >
                {lastMonthSummary.netProfit >= 0 ? '+' : ''}
                {formatRupiah(lastMonthSummary.netProfit)}
              </span>
            </div>
          )}
        </div>

        {/* ── Pinjaman Bank ────────────────────────────────────────── */}
        <div className="space-y-2">
          <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
            <Landmark className="w-3.5 h-3.5 text-[#F59E0B]" />
            Pinjaman Bank Aktif ({loans.length})
          </h3>

          {loans.length === 0 ? (
            <div className="bg-[#EFE9DC]/60 border border-[#E2D9C8] rounded-xl p-3 text-xs text-slate-500 text-center">
              Tidak ada pinjaman aktif saat ini.
            </div>
          ) : (
            loans.map(loan => {
              const canRepay = cash >= loan.remainingBalance;
              return (
                <div
                  key={loan.id}
                  className="bg-[#FAF7F2] border-[1.5px] border-[#E2D9C8] border-b-4 rounded-2xl p-3 flex items-center justify-between gap-2"
                >
                  <div className="space-y-0.5 text-xs">
                    <div className="font-extrabold tabular-nums">
                      Sisa Pokok: {formatRupiah(loan.remainingBalance)}
                    </div>
                    <div className="text-[11px] text-[#EF4444] font-bold tabular-nums">
                      Cicilan: {formatRupiah(loan.monthlyPayment)}/bln ·{' '}
                      {loan.monthsRemaining} bln lagi
                    </div>
                  </div>

                  <button
                    type="button"
                    disabled={!canRepay}
                    onClick={() => {
                      if (repayLoan(loan.id)) {
                        setFeedback('Pinjaman berhasil dilunasi!');
                      }
                    }}
                    className={`px-3 py-2 rounded-xl border-b-4 text-xs font-extrabold text-white shrink-0 transition cursor-pointer active:translate-y-0.5 inline-flex items-center gap-1 ${
                      canRepay
                        ? 'bg-[#10B981] border-emerald-700 hover:bg-emerald-600'
                        : 'bg-slate-300 border-slate-400 text-slate-600 cursor-not-allowed'
                    }`}
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    Lunasi
                  </button>
                </div>
              );
            })
          )}

          {/* Pengajuan Kredit Baru */}
          <h4 className="text-[11px] font-extrabold uppercase tracking-wider text-slate-500 pt-2 flex items-center gap-1.5">
            <TrendingUp className="w-3.5 h-3.5 text-[#10B981]" />
            Ajukan Kredit Modal Ekspansi (Bunga 1%/bln)
          </h4>

          <div className="space-y-2">
            {LOAN_PACKAGES.map(pkg => {
              const monthlyEst = Math.round(
                (pkg.principal * (1 + 0.01 * pkg.months)) / pkg.months,
              );
              return (
                <div
                  key={pkg.id}
                  className="bg-[#FAF7F2] border-[1.5px] border-[#E2D9C8] border-b-4 rounded-2xl p-3 flex items-center justify-between gap-2"
                >
                  <div className="space-y-0.5">
                    <div className="text-xs font-extrabold">{pkg.label}</div>
                    <div className="text-[11px] text-slate-600 tabular-nums">
                      Tenor {pkg.months} bln · Cicilan {formatRupiah(monthlyEst)}/bln
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      if (takeLoan(pkg.principal, pkg.months)) {
                        setFeedback(
                          `${pkg.label} cair +${formatRupiah(pkg.principal)}!`,
                        );
                      }
                    }}
                    className="px-3 py-2 rounded-xl bg-[#F59E0B] border-b-4 border-amber-700 text-white text-xs font-extrabold hover:bg-amber-600 active:translate-y-0.5 transition cursor-pointer shrink-0 tabular-nums"
                  >
                    +{formatRupiah(pkg.principal)}
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}

function Row({
  label,
  value,
  positive = false,
  negative = false,
}: {
  label: string;
  value: string;
  positive?: boolean;
  negative?: boolean;
}) {
  return (
    <div className="flex items-center justify-between">
      <span className="text-slate-600">{label}</span>
      <span
        className={`font-bold tabular-nums ${
          positive
            ? 'text-[#10B981]'
            : negative
              ? 'text-[#EF4444]'
              : 'text-[#1E293B]'
        }`}
      >
        {value}
      </span>
    </div>
  );
}

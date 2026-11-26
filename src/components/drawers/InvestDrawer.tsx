import { useState } from 'react';
import {
  ArrowDownRight,
  ArrowUpRight,
  TrendingUp,
  X,
} from 'lucide-react';
import { INVESTMENT_CATALOG } from '../../data/catalog';
import { useGameStore } from '../../store/useGameStore';
import type { InvestmentId } from '../../types/game';

export interface InvestDrawerProps {
  onClose: () => void;
}

function formatRupiah(value: number): string {
  return `Rp ${Math.round(value).toLocaleString('id-ID')}`;
}

function Sparkline({
  data,
  positive,
}: {
  data: number[];
  positive: boolean;
}) {
  if (data.length < 2) return null;
  const min = Math.min(...data);
  const max = Math.max(...data);
  const range = max - min || 1;
  const w = 88;
  const h = 28;

  const points = data
    .map((val, i) => {
      const x = (i / (data.length - 1)) * w;
      const y = h - ((val - min) / range) * (h - 4) - 2;
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(' ');

  return (
    <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`} className="overflow-visible shrink-0">
      <polyline
        fill="none"
        stroke={positive ? '#10B981' : '#EF4444'}
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
        points={points}
      />
    </svg>
  );
}

export function InvestDrawer({ onClose }: InvestDrawerProps) {
  const cash = useGameStore(s => s.cash);
  const investments = useGameStore(s => s.investments);
  const buyInvestment = useGameStore(s => s.buyInvestment);
  const sellInvestment = useGameStore(s => s.sellInvestment);

  const [activeAssetId, setActiveAssetId] = useState<InvestmentId | null>(null);
  const [tradeMode, setTradeMode] = useState<'buy' | 'sell'>('buy');
  const [unitsInput, setUnitsInput] = useState<string>('1');
  const [feedback, setFeedback] = useState<string | null>(null);

  const totalPortfolio = investments.reduce(
    (sum, inv) => sum + inv.unitsOwned * inv.currentPrice,
    0,
  );

  const activeHolding = activeAssetId
    ? investments.find(i => i.id === activeAssetId)
    : undefined;
  const activeCatalog = activeAssetId
    ? INVESTMENT_CATALOG.find(c => c.id === activeAssetId)
    : undefined;

  const parsedUnits = Math.max(0, Math.floor(Number(unitsInput) || 0));
  const buySubtotal = activeHolding ? parsedUnits * activeHolding.currentPrice : 0;
  const buyFee = activeCatalog ? Math.round(buySubtotal * activeCatalog.buyFeeRate) : 0;
  const buyTotal = buySubtotal + buyFee;
  const sellProceeds = activeHolding ? parsedUnits * activeHolding.currentPrice : 0;

  const openTrade = (id: InvestmentId, mode: 'buy' | 'sell') => {
    setActiveAssetId(id);
    setTradeMode(mode);
    setUnitsInput('1');
  };

  return (
    <section
      role="dialog"
      aria-modal="true"
      aria-label="Pasar Investasi"
      className="fixed inset-x-0 bottom-0 z-30 h-[64dvh] max-h-[70dvh] bg-[#FAF7F2] border-t-2 border-[#E2D9C8] rounded-t-2xl shadow-2xl flex flex-col text-[#1E293B] pb-[env(safe-area-inset-bottom)]"
    >
      {/* Handle & Header */}
      <div className="flex justify-center pt-1.5 pb-1 shrink-0">
        <div className="w-10 h-1 rounded-full bg-[#D5CCB9]" />
      </div>
      <div className="px-4 pb-2.5 border-b border-[#E2D9C8] flex items-center justify-between gap-2 shrink-0">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-xl bg-amber-100 border border-[#E2D9C8] flex items-center justify-center text-amber-800">
            <TrendingUp className="w-4 h-4" />
          </div>
          <div>
            <h2 className="text-sm font-extrabold">Pasar Investasi</h2>
            <p className="text-[11px] font-bold text-slate-600 tabular-nums">
              Portofolio:{' '}
              <span className="text-[#10B981]">{formatRupiah(totalPortfolio)}</span>
              {' · '}Kas: {formatRupiah(cash)}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Tutup Menu Investasi"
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
      <div className="flex-1 overflow-y-auto px-4 py-3 space-y-2.5">
        {investments.map(inv => {
          const cat = INVESTMENT_CATALOG.find(c => c.id === inv.id);
          if (!cat) return null;

          const diffPct =
            inv.day1ReferencePrice > 0
              ? ((inv.currentPrice - inv.day1ReferencePrice) / inv.day1ReferencePrice) * 100
              : 0;
          const isPositive = diffPct >= 0;
          const holdingValue = inv.unitsOwned * inv.currentPrice;

          return (
            <div
              key={inv.id}
              className="bg-[#FAF7F2] border-[1.5px] border-[#E2D9C8] border-b-4 rounded-2xl p-3 space-y-2"
            >
              <div className="flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <span className="text-xs font-extrabold">{cat.label}</span>
                    <span
                      className={`inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-md text-[10px] font-extrabold tabular-nums ${
                        isPositive
                          ? 'bg-emerald-100 text-[#10B981]'
                          : 'bg-red-100 text-[#EF4444]'
                      }`}
                    >
                      {isPositive ? (
                        <ArrowUpRight className="w-3 h-3" />
                      ) : (
                        <ArrowDownRight className="w-3 h-3" />
                      )}
                      {isPositive ? '+' : ''}
                      {diffPct.toFixed(1)}%
                    </span>
                  </div>
                  <div className="text-xs font-extrabold text-[#1E293B] tabular-nums mt-0.5">
                    {formatRupiah(inv.currentPrice)}
                    <span className="text-[10px] font-semibold text-slate-400">
                      {' '}
                      /unit
                    </span>
                  </div>
                </div>

                <Sparkline data={inv.history} positive={isPositive} />
              </div>

              <div className="flex items-center justify-between gap-2 pt-2 border-t border-[#E2D9C8]/80">
                <div className="text-[11px] tabular-nums">
                  <span className="text-slate-500">Dimiliki: </span>
                  <strong className="text-[#1E293B]">
                    {inv.unitsOwned.toLocaleString('id-ID')} unit
                  </strong>
                  {inv.unitsOwned > 0 && (
                    <span className="text-[#10B981] font-bold">
                      {' '}
                      ({formatRupiah(holdingValue)})
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => openTrade(inv.id, 'buy')}
                    className="px-3 py-1.5 rounded-xl bg-[#10B981] border-b-[3px] border-emerald-700 text-white text-[11px] font-extrabold cursor-pointer active:translate-y-0.5"
                  >
                    Beli
                  </button>
                  <button
                    type="button"
                    disabled={inv.unitsOwned <= 0}
                    onClick={() => openTrade(inv.id, 'sell')}
                    className={`px-3 py-1.5 rounded-xl border-b-[3px] text-[11px] font-extrabold transition cursor-pointer active:translate-y-0.5 ${
                      inv.unitsOwned > 0
                        ? 'bg-[#EF4444] border-red-700 text-white'
                        : 'bg-slate-200 border-slate-300 text-slate-400 cursor-not-allowed'
                    }`}
                  >
                    Jual
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* ── Modal Transaksi Beli / Jual ─────────────────────────────── */}
      {activeHolding && activeCatalog && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Transaksi Investasi"
          className="fixed inset-0 z-40 bg-black/40 flex items-center justify-center p-4"
        >
          <div className="w-full max-w-sm bg-[#FAF7F2] border-[1.5px] border-[#E2D9C8] border-b-4 rounded-2xl p-4 space-y-3 shadow-2xl">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-extrabold">
                {tradeMode === 'buy' ? 'Beli' : 'Jual'} {activeCatalog.label}
              </h3>
              <button
                type="button"
                onClick={() => setActiveAssetId(null)}
                aria-label="Tutup Transaksi"
                className="w-7 h-7 rounded-lg bg-[#EFE9DC] border border-[#E2D9C8] flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-1">
              <label className="text-xs font-bold text-slate-600 block">
                Jumlah Unit
              </label>
              <input
                type="number"
                min={1}
                max={tradeMode === 'sell' ? activeHolding.unitsOwned : undefined}
                value={unitsInput}
                onChange={e => setUnitsInput(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-white border-[1.5px] border-[#E2D9C8] text-sm font-extrabold tabular-nums outline-none focus:border-[#F59E0B]"
              />
            </div>

            {tradeMode === 'sell' && (
              <div className="grid grid-cols-3 gap-1.5">
                {[0.25, 0.5, 1].map(pct => {
                  const qty = Math.max(1, Math.floor(activeHolding.unitsOwned * pct));
                  return (
                    <button
                      key={pct}
                      type="button"
                      onClick={() => setUnitsInput(String(qty))}
                      className="py-1.5 rounded-xl bg-[#EFE9DC] border border-[#E2D9C8] text-xs font-extrabold tabular-nums cursor-pointer hover:bg-amber-100"
                    >
                      {Math.round(pct * 100)}%
                    </button>
                  );
                })}
              </div>
            )}

            <div className="bg-[#EFE9DC]/70 border border-[#E2D9C8] rounded-xl p-2.5 space-y-1 text-xs tabular-nums">
              <div className="flex justify-between">
                <span className="text-slate-600">Harga/unit</span>
                <span className="font-bold">{formatRupiah(activeHolding.currentPrice)}</span>
              </div>
              {tradeMode === 'buy' ? (
                <>
                  <div className="flex justify-between">
                    <span className="text-slate-600">
                      Biaya/Spread ({(activeCatalog.buyFeeRate * 100).toFixed(2)}%)
                    </span>
                    <span className="font-bold text-[#EF4444]">
                      +{formatRupiah(buyFee)}
                    </span>
                  </div>
                  <div className="flex justify-between pt-1 border-t border-[#E2D9C8] font-extrabold">
                    <span>Total Bayar</span>
                    <span>{formatRupiah(buyTotal)}</span>
                  </div>
                </>
              ) : (
                <div className="flex justify-between pt-1 border-t border-[#E2D9C8] font-extrabold text-[#10B981]">
                  <span>Estimasi Terima</span>
                  <span>+{formatRupiah(sellProceeds)}</span>
                </div>
              )}
            </div>

            {tradeMode === 'buy' ? (
              <button
                type="button"
                disabled={parsedUnits <= 0 || cash < buyTotal}
                onClick={() => {
                  if (buyInvestment(activeHolding.id, parsedUnits)) {
                    setFeedback(`Berhasil beli ${parsedUnits} unit ${activeCatalog.label}!`);
                    setActiveAssetId(null);
                  }
                }}
                className={`w-full py-2.5 rounded-xl border-b-4 text-xs font-extrabold text-white transition cursor-pointer ${
                  parsedUnits > 0 && cash >= buyTotal
                    ? 'bg-[#10B981] border-emerald-700 hover:bg-emerald-600'
                    : 'bg-slate-300 border-slate-400 text-slate-600 cursor-not-allowed'
                }`}
              >
                Konfirmasi Beli
              </button>
            ) : (
              <button
                type="button"
                disabled={parsedUnits <= 0 || parsedUnits > activeHolding.unitsOwned}
                onClick={() => {
                  if (sellInvestment(activeHolding.id, parsedUnits)) {
                    setFeedback(`Berhasil jual ${parsedUnits} unit ${activeCatalog.label}!`);
                    setActiveAssetId(null);
                  }
                }}
                className={`w-full py-2.5 rounded-xl border-b-4 text-xs font-extrabold text-white transition cursor-pointer ${
                  parsedUnits > 0 && parsedUnits <= activeHolding.unitsOwned
                    ? 'bg-[#EF4444] border-red-700 hover:bg-red-600'
                    : 'bg-slate-300 border-slate-400 text-slate-600 cursor-not-allowed'
                }`}
              >
                Konfirmasi Jual
              </button>
            )}
          </div>
        </div>
      )}
    </section>
  );
}

import { Bell, ShieldCheck, Sparkles, X } from 'lucide-react';
import { useGameStore } from '../../store/useGameStore';

export interface EventModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function EventModal({ isOpen, onClose }: EventModalProps) {
  const activeEvent = useGameStore(s => s.activeEvent);
  const eventLog = useGameStore(s => s.eventLog);
  const resolveEvent = useGameStore(s => s.resolveEvent);

  if (!isOpen && !activeEvent) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Event dan Riwayat Kos"
      className="fixed inset-0 z-40 bg-black/45 flex items-center justify-center p-4"
    >
      <div className="w-full max-w-md bg-[#FAF7F2] border-[1.5px] border-[#E2D9C8] border-b-4 rounded-2xl p-4 space-y-3 text-[#1E293B] shadow-2xl max-h-[82dvh] flex flex-col">
        <div className="flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2">
            <Bell className="w-4 h-4 text-[#F59E0B]" />
            <h2 className="text-sm font-extrabold">
              {activeEvent ? 'Keputusan Event Aktif' : 'Riwayat Kejadian Kos'}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup Modal Event"
            className="w-8 h-8 rounded-xl bg-[#EFE9DC] border-[1.5px] border-[#E2D9C8] border-b-[3px] flex items-center justify-center cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Popup Active Event */}
        {activeEvent && (
          <div className="bg-amber-50 border-[1.5px] border-[#F59E0B] border-b-4 rounded-2xl p-3 space-y-2.5 shrink-0">
            <div className="flex items-center gap-1.5">
              <Sparkles className="w-4 h-4 text-[#F59E0B] shrink-0" />
              <h3 className="text-sm font-extrabold">{activeEvent.event.title}</h3>
            </div>
            <p className="text-xs text-slate-700 leading-relaxed">
              {activeEvent.event.description}
            </p>
            {activeEvent.event.options && (
              <div className="space-y-1.5">
                {activeEvent.event.options.map((opt, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => resolveEvent(idx)}
                    className={`w-full text-left px-3 py-2 rounded-xl border-[1.5px] border-b-[3px] text-xs font-bold transition cursor-pointer active:translate-y-0.5 flex items-center justify-between gap-2 ${
                      opt.isSafeDefault
                        ? 'bg-emerald-50 border-emerald-300 text-emerald-950 hover:bg-emerald-100'
                        : 'bg-[#FAF7F2] border-[#E2D9C8] text-[#1E293B] hover:bg-amber-100'
                    }`}
                  >
                    <span>{opt.label}</span>
                    {opt.isSafeDefault && (
                      <span className="shrink-0 inline-flex items-center gap-0.5 text-[10px] font-extrabold text-[#10B981]">
                        <ShieldCheck className="w-3.5 h-3.5" />
                        Aman
                      </span>
                    )}
                  </button>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Laci Riwayat Kejadian (eventLog) */}
        <div className="flex-1 overflow-y-auto space-y-1.5 text-xs">
          <div className="text-[11px] font-extrabold uppercase tracking-wider text-slate-500">
            Log Notifikasi ({eventLog.length})
          </div>
          {eventLog.length === 0 ? (
            <p className="text-slate-400 italic text-center py-6">
              Belum ada riwayat kejadian.
            </p>
          ) : (
            eventLog.map((log, idx) => {
              const isAutoOffline = log.message.includes(
                '[Diamankan Otomatis saat Offline]',
              );
              return (
                <div
                  key={idx}
                  className={`px-2.5 py-2 rounded-xl border ${
                    isAutoOffline
                      ? 'bg-amber-50 border-[#F59E0B] text-amber-950'
                      : log.type === 'income'
                        ? 'bg-emerald-50/70 border-emerald-200 text-emerald-950'
                        : log.type === 'expense'
                          ? 'bg-red-50/70 border-red-200 text-red-950'
                          : 'bg-[#EFE9DC]/70 border-[#E2D9C8] text-[#1E293B]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 mb-0.5">
                    <span className="font-extrabold text-[10px] text-amber-800 tabular-nums">
                      Hari {log.day}
                    </span>
                    {isAutoOffline && (
                      <span className="px-1.5 py-0.5 rounded bg-[#F59E0B] text-white text-[9px] font-extrabold">
                        Diamankan Otomatis saat Offline
                      </span>
                    )}
                  </div>
                  <p className="leading-snug">{log.message}</p>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}

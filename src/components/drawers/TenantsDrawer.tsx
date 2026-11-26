import { useState } from 'react';
import {
  Clock,
  DoorOpen,
  Megaphone,
  User,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import { AD_CHANNELS, ROOM_CATALOG } from '../../data/catalog';
import { useGameStore } from '../../store/useGameStore';
import type { AdChannelId } from '../../types/game';

export interface TenantsDrawerProps {
  onClose: () => void;
}

const AD_IDS: AdChannelId[] = ['brosur', 'spanduk', 'aplikasi', 'sosmed'];

function formatRupiah(value: number): string {
  return `Rp ${Math.round(value).toLocaleString('id-ID')}`;
}

export function TenantsDrawer({ onClose }: TenantsDrawerProps) {
  const cash = useGameStore(s => s.cash);
  const rooms = useGameStore(s => s.rooms);
  const activeAds = useGameStore(s => s.activeAds);
  const tenantQueue = useGameStore(s => s.tenantQueue);

  const activateAd = useGameStore(s => s.activateAd);
  const assignApplicantToRoom = useGameStore(s => s.assignApplicantToRoom);

  const [selectedRoomByApplicant, setSelectedRoomByApplicant] = useState<
    Record<string, string>
  >({});
  const [feedback, setFeedback] = useState<string | null>(null);

  const emptyRooms = rooms.filter(r => r.tenants.length === 0);

  return (
    <section
      role="dialog"
      aria-modal="true"
      aria-label="Menu Penghuni"
      className="fixed inset-x-0 bottom-0 z-30 h-[62dvh] max-h-[68dvh] bg-[#FAF7F2] border-t-2 border-[#E2D9C8] rounded-t-2xl shadow-2xl flex flex-col text-[#1E293B] pb-[env(safe-area-inset-bottom)]"
    >
      {/* Handle & Header */}
      <div className="flex justify-center pt-1.5 pb-1 shrink-0">
        <div className="w-10 h-1 rounded-full bg-[#D5CCB9]" />
      </div>
      <div className="px-4 pb-2.5 border-b border-[#E2D9C8] flex items-center justify-between gap-2 shrink-0">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-xl bg-amber-100 border border-[#E2D9C8] flex items-center justify-center text-amber-800">
            <Users className="w-4 h-4" />
          </div>
          <div>
            <h2 className="text-sm font-extrabold">Penghuni & Pemasaran</h2>
            <p className="text-[11px] font-bold text-slate-500 tabular-nums">
              {emptyRooms.length} kamar kosong · {tenantQueue.length} antrean
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Tutup Menu Penghuni"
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
        {/* ── Bagian Iklan ─────────────────────────────────────────── */}
        <div className="space-y-2">
          <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
            <Megaphone className="w-3.5 h-3.5 text-[#F59E0B]" />
            Kanal Iklan & Promosi
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {AD_IDS.map(adId => {
              const info = AD_CHANNELS[adId];
              const active = activeAds.find(a => a.id === adId);
              const canAfford = cash >= info.cost;

              return (
                <div
                  key={adId}
                  className="bg-[#FAF7F2] border-[1.5px] border-[#E2D9C8] border-b-4 rounded-2xl p-3 flex items-center justify-between gap-2"
                >
                  <div className="min-w-0 space-y-0.5">
                    <div className="flex items-center gap-1.5">
                      <span className="text-xs font-extrabold">{info.label}</span>
                      {active && (
                        <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-md bg-emerald-100 text-[10px] font-bold text-emerald-800 tabular-nums">
                          <Clock className="w-2.5 h-2.5" />
                          {active.daysRemaining}h
                        </span>
                      )}
                    </div>
                    <p className="text-[10px] text-slate-500 line-clamp-1">
                      {info.description}
                    </p>
                    <p className="text-[10px] font-bold text-amber-700 tabular-nums">
                      Peluang +{Math.round(info.arrivalChancePerDay * 100)}%/hari ·{' '}
                      {info.durationDays} hari
                    </p>
                  </div>

                  <button
                    type="button"
                    disabled={!canAfford}
                    onClick={() => {
                      if (activateAd(adId)) {
                        setFeedback(`Iklan ${info.label} diaktifkan!`);
                      }
                    }}
                    className={`px-2.5 py-1.5 rounded-xl border-b-4 text-[11px] font-extrabold text-white shrink-0 transition cursor-pointer active:translate-y-0.5 flex flex-col items-end ${
                      canAfford
                        ? 'bg-[#10B981] border-emerald-700 hover:bg-emerald-600'
                        : 'bg-slate-300 border-slate-400 text-slate-600 cursor-not-allowed'
                    }`}
                  >
                    <span>{active ? 'Perpanjang' : 'Aktifkan'}</span>
                    <span className="text-[9.5px] tabular-nums opacity-95">
                      {formatRupiah(info.cost)}
                    </span>
                  </button>
                </div>
              );
            })}
          </div>
        </div>

        {/* ── Bagian Calon Penghuni ────────────────────────────────── */}
        <div className="space-y-2">
          <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
            <UserPlus className="w-3.5 h-3.5 text-[#10B981]" />
            Antrean Calon Penghuni ({tenantQueue.length})
          </h3>

          {tenantQueue.length === 0 ? (
            <div className="bg-[#EFE9DC]/70 border-[1.5px] border-[#E2D9C8] rounded-2xl p-4 text-center text-xs text-slate-500">
              Belum ada calon penghuni di antrean. Aktifkan iklan untuk menarik penyewa baru!
            </div>
          ) : (
            <div className="space-y-2">
              {tenantQueue.map(applicant => {
                const chosenRoomId =
                  selectedRoomByApplicant[applicant.id] ?? emptyRooms[0]?.id ?? '';
                const prefLabel = ROOM_CATALOG[applicant.preferredType].label;

                return (
                  <div
                    key={applicant.id}
                    className="bg-[#FAF7F2] border-[1.5px] border-[#E2D9C8] border-b-4 rounded-2xl p-3 space-y-2"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="w-8 h-8 rounded-full bg-amber-100 border border-[#E2D9C8] flex items-center justify-center text-amber-800 shrink-0">
                          {applicant.isCouple ? (
                            <Users className="w-4 h-4" />
                          ) : (
                            <User className="w-4 h-4" />
                          )}
                        </span>
                        <div className="min-w-0">
                          <div className="text-xs font-extrabold truncate">
                            {applicant.name}
                          </div>
                          <div className="text-[10px] font-semibold text-slate-500">
                            {applicant.isCouple ? 'Pasangan' : 'Tunggal'} · Minat:{' '}
                            <strong className="text-[#1E293B]">{prefLabel}</strong>
                          </div>
                        </div>
                      </div>

                      <div className="text-right shrink-0">
                        <div className="text-[10px] text-slate-500">Budget</div>
                        <div className="text-xs font-extrabold text-[#10B981] tabular-nums">
                          {formatRupiah(applicant.budget)}
                        </div>
                      </div>
                    </div>

                    {emptyRooms.length === 0 ? (
                      <div className="text-[11px] font-bold text-[#EF4444] bg-red-50 border border-red-200 rounded-xl px-2.5 py-1.5">
                        Semua kamar terisi — bangun kamar baru untuk menerima penyewa ini.
                      </div>
                    ) : (
                      <div className="flex items-center gap-2">
                        <select
                          aria-label={`Pilih kamar untuk ${applicant.name}`}
                          value={chosenRoomId}
                          onChange={e =>
                            setSelectedRoomByApplicant(prev => ({
                              ...prev,
                              [applicant.id]: e.target.value,
                            }))
                          }
                          className="flex-1 px-2.5 py-1.5 rounded-xl bg-[#EFE9DC] border-[1.5px] border-[#E2D9C8] text-xs font-bold text-[#1E293B] outline-none"
                        >
                          {emptyRooms.map(r => (
                            <option key={r.id} value={r.id}>
                              Lt.{r.floor} · {ROOM_CATALOG[r.type].label}
                            </option>
                          ))}
                        </select>

                        <button
                          type="button"
                          onClick={() => {
                            if (assignApplicantToRoom(applicant.id, chosenRoomId)) {
                              setFeedback(`${applicant.name} berhasil masuk kamar!`);
                            }
                          }}
                          className="px-3 py-1.5 rounded-xl bg-[#10B981] border-b-4 border-emerald-700 text-white text-xs font-extrabold inline-flex items-center gap-1 hover:bg-emerald-600 active:translate-y-0.5 transition cursor-pointer shrink-0"
                        >
                          <DoorOpen className="w-3.5 h-3.5" />
                          Masukkan
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}

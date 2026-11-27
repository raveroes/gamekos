import { useState } from 'react';
import {
  Cloud,
  CloudOff,
  LogOut,
  RefreshCw,
  RotateCcw,
  Settings,
  ShieldAlert,
  Wrench,
  X,
} from 'lucide-react';
import { useGameStore } from '../../store/useGameStore';

export interface SettingsDrawerProps {
  userEmail: string | null;
  isCloudSynced: boolean;
  lastSyncedAt: number | null;
  onForceSync: () => void;
  onSignOut: () => void;
  onClose: () => void;
}

export function SettingsDrawer({
  userEmail,
  isCloudSynced,
  lastSyncedAt,
  onForceSync,
  onSignOut,
  onClose,
}: SettingsDrawerProps) {
  const settings = useGameStore(s => s.settings);
  const toggleDevMode = useGameStore(s => s.toggleDevMode);
  const toggleSound = useGameStore(s => s.toggleSound);
  const resetGame = useGameStore(s => s.resetGame);

  const [confirmReset, setConfirmReset] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  const appVersion = import.meta.env.VITE_APP_VERSION || 'v1.0.0';
  const lastSyncLabel = lastSyncedAt
    ? new Date(lastSyncedAt).toLocaleTimeString('id-ID', {
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
      })
    : 'Belum ada sinkronisasi';

  return (
    <section
      role="dialog"
      aria-modal="true"
      aria-label="Pengaturan Game"
      className="fixed inset-x-0 bottom-0 z-30 h-[58dvh] max-h-[64dvh] bg-[#FAF7F2] border-t-2 border-[#E2D9C8] rounded-t-2xl shadow-2xl flex flex-col text-[#1E293B] pb-[env(safe-area-inset-bottom)]"
    >
      {/* Handle & Header */}
      <div className="flex justify-center pt-1.5 pb-1 shrink-0">
        <div className="w-10 h-1 rounded-full bg-[#D5CCB9]" />
      </div>
      <div className="px-4 pb-2.5 border-b border-[#E2D9C8] flex items-center justify-between gap-2 shrink-0">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-xl bg-amber-100 border border-[#E2D9C8] flex items-center justify-center text-amber-800">
            <Settings className="w-4 h-4" />
          </div>
          <div>
            <h2 className="text-sm font-extrabold">Pengaturan Game</h2>
            <p className="text-[11px] font-semibold text-slate-500">
              Versi {appVersion}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Tutup Pengaturan"
          className="w-8 h-8 rounded-xl bg-[#EFE9DC] border-[1.5px] border-[#E2D9C8] border-b-[3px] flex items-center justify-center cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {feedback && (
        <div className="mx-4 mt-2 px-3 py-1.5 rounded-xl bg-emerald-100 border border-[#10B981] text-xs font-bold text-emerald-900 shrink-0">
          {feedback}
        </div>
      )}

      <div className="flex-1 overflow-y-auto px-4 py-3 space-y-3">
        {/* Akun & Cloud Sync */}
        <div className="bg-[#FAF7F2] border-[1.5px] border-[#E2D9C8] border-b-4 rounded-2xl p-3 space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              {isCloudSynced ? (
                <Cloud className="w-4 h-4 text-[#10B981] shrink-0" />
              ) : (
                <CloudOff className="w-4 h-4 text-[#F59E0B] shrink-0" />
              )}
              <div className="min-w-0">
                <div className="text-xs font-extrabold truncate">
                  {userEmail ?? 'Mode Lokal (Tanpa Akun)'}
                </div>
                <div className="text-[10px] text-slate-500 tabular-nums">
                  Sinkronisasi terakhir: {lastSyncLabel}
                </div>
              </div>
            </div>

            {isCloudSynced && (
              <button
                type="button"
                onClick={() => {
                  onForceSync();
                  setFeedback('Permintaan sinkronisasi cloud dikirim.');
                }}
                className="px-2.5 py-1.5 rounded-xl bg-[#10B981] border-b-[3px] border-emerald-700 text-white text-[11px] font-extrabold inline-flex items-center gap-1 shrink-0 cursor-pointer active:translate-y-0.5"
              >
                <RefreshCw className="w-3 h-3" />
                Force Sync
              </button>
            )}
          </div>
        </div>

        {/* Saklar Efek Suara */}
        <div className="bg-[#FAF7F2] border-[1.5px] border-[#E2D9C8] border-b-4 rounded-2xl p-3 flex items-center justify-between gap-3">
          <div>
            <div className="text-xs font-extrabold">Efek Suara (Web Audio)</div>
            <div className="text-[10px] text-slate-500">
              Suara koin, bangun properti, dan klik tombol
            </div>
          </div>

          <button
            type="button"
            role="switch"
            aria-checked={settings.soundEnabled}
            onClick={toggleSound}
            className={`w-12 h-7 rounded-full p-1 transition cursor-pointer ${
              settings.soundEnabled ? 'bg-[#10B981]' : 'bg-slate-300'
            }`}
          >
            <span
              className={`block w-5 h-5 rounded-full bg-white shadow transition-transform ${
                settings.soundEnabled ? 'translate-x-5' : 'translate-x-0'
              }`}
            />
          </button>
        </div>

        {/* Saklar Dev / Admin Mode */}
        <div className="bg-[#FAF7F2] border-[1.5px] border-[#E2D9C8] border-b-4 rounded-2xl p-3 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Wrench className="w-4 h-4 text-[#F59E0B] shrink-0" />
            <div>
              <div className="text-xs font-extrabold">Dev / Admin Mode</div>
              <div className="text-[10px] text-slate-500">
                Aktifkan tombol melayang DEV & kecepatan 5x
              </div>
            </div>
          </div>

          <button
            type="button"
            role="switch"
            aria-checked={settings.devModeEnabled}
            onClick={toggleDevMode}
            className={`w-12 h-7 rounded-full p-1 transition cursor-pointer ${
              settings.devModeEnabled ? 'bg-[#10B981]' : 'bg-slate-300'
            }`}
          >
            <span
              className={`block w-5 h-5 rounded-full bg-white shadow transition-transform ${
                settings.devModeEnabled ? 'translate-x-5' : 'translate-x-0'
              }`}
            />
          </button>
        </div>

        {/* Reset Save Game (Konfirmasi 2 Langkah) */}
        <div className="bg-[#FAF7F2] border-[1.5px] border-[#E2D9C8] border-b-4 rounded-2xl p-3 space-y-2">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <ShieldAlert className="w-4 h-4 text-[#EF4444] shrink-0" />
              <div>
                <div className="text-xs font-extrabold">Reset Save Game</div>
                <div className="text-[10px] text-slate-500">
                  Mulai ulang progres kos dari awal
                </div>
              </div>
            </div>

            {!confirmReset ? (
              <button
                type="button"
                onClick={() => setConfirmReset(true)}
                className="px-3 py-1.5 rounded-xl bg-red-50 border border-red-200 border-b-[3px] text-[#EF4444] text-xs font-extrabold inline-flex items-center gap-1 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Reset
              </button>
            ) : (
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setConfirmReset(false)}
                  className="px-2.5 py-1.5 rounded-xl bg-[#EFE9DC] border border-[#E2D9C8] text-xs font-bold cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="button"
                  onClick={() => {
                    resetGame();
                    setConfirmReset(false);
                    setFeedback('Save game telah direset ke awal.');
                  }}
                  className="px-2.5 py-1.5 rounded-xl bg-[#EF4444] border-b-[3px] border-red-700 text-white text-xs font-extrabold cursor-pointer"
                >
                  Ya, Reset!
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Keluar Akun */}
        <button
          type="button"
          onClick={onSignOut}
          className="w-full py-2.5 rounded-2xl bg-[#FAF7F2] border-[1.5px] border-red-200 border-b-4 text-[#EF4444] text-xs font-extrabold inline-flex items-center justify-center gap-1.5 hover:bg-red-50 cursor-pointer"
        >
          <LogOut className="w-4 h-4" />
          Keluar / Ganti Akun
        </button>
      </div>
    </section>
  );
}

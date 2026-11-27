// ─── GameKos – App.tsx (Auth + Main Game Screen) ────────────────────
import { useState, useEffect, useCallback } from 'react';
import { LogIn, UserPlus, CloudOff, Wrench, Calendar, Palette, CreditCard, TrendingUp } from 'lucide-react';
import { supabase, signIn, signUp, signOut } from './lib/supabase';
import { useGameStore } from './store/useGameStore';
import { useCloudSync } from './hooks/useCloudSync';
import { useGameTick } from './hooks/useGameTick';
import { TopHud } from './components/hud/TopHud';
import { BottomDock, type DrawerId } from './components/hud/BottomDock';
import { EventModal } from './components/hud/EventModal';
import { PropertyCanvas } from './components/canvas/PropertyCanvas';
import { RoomBottomSheet } from './components/drawers/RoomBottomSheet';
import { BuildDrawer, type BuildTab } from './components/drawers/BuildDrawer';
import { TenantsDrawer } from './components/drawers/TenantsDrawer';
import { FinanceDrawer } from './components/drawers/FinanceDrawer';
import { InvestDrawer } from './components/drawers/InvestDrawer';
import { SettingsDrawer } from './components/drawers/SettingsDrawer';
import { DevAdminDrawer } from './components/drawers/DevAdminDrawer';
import type { User } from '@supabase/supabase-js';

export default function App() {
  // ── Auth State ────────────────────────────────────────────────
  const [user, setUser] = useState<User | null>(null);
  const [isLocalMode, setIsLocalMode] = useState(false);
  const [authLoading, setAuthLoading] = useState(true);
  const [authError, setAuthError] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isSignUp, setIsSignUp] = useState(false);

  // ── UI State ──────────────────────────────────────────────────
  const [selectedRoomId, setSelectedRoomId] = useState<string | null>(null);
  const [activeDrawer, setActiveDrawer] = useState<DrawerId | null>(null);
  const [buildInitialTab, setBuildInitialTab] = useState<BuildTab>('gedung');
  const [showEventModal, setShowEventModal] = useState(false);
  const [showDevDrawer, setShowDevDrawer] = useState(false);

  // ── Store Selectors ───────────────────────────────────────────
  const tenantQueue = useGameStore(s => s.tenantQueue);
  const settings = useGameStore(s => s.settings);
  const resetGame = useGameStore(s => s.resetGame);

  // ── Hooks ─────────────────────────────────────────────────────
  const userId = isLocalMode ? null : user?.id ?? null;
  const { forceSave, lastSyncedAt } = useCloudSync(userId);
  useGameTick();

  // ── Auth listener ─────────────────────────────────────────────
  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setUser(session?.user ?? null);
      setAuthLoading(false);
    });

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null);
    });

    return () => subscription.unsubscribe();
  }, []);

  // ── Auth handlers ─────────────────────────────────────────────
  const handleAuth = useCallback(async () => {
    setAuthError('');
    try {
      if (isSignUp) {
        await signUp(email, password);
      } else {
        await signIn(email, password);
      }
    } catch (err: unknown) {
      setAuthError(err instanceof Error ? err.message : 'Auth failed');
    }
  }, [email, password, isSignUp]);

  const handleSignOut = useCallback(async () => {
    await signOut();
    setUser(null);
    setIsLocalMode(false);
    setActiveDrawer(null);
    setSelectedRoomId(null);
    setShowDevDrawer(false);
    resetGame();
  }, [resetGame]);

  const handleSelectRoom = useCallback((roomId: string) => {
    setActiveDrawer(null);
    setShowDevDrawer(false);
    setSelectedRoomId(roomId);
  }, []);

  const handleSelectDrawer = useCallback((drawer: DrawerId | null) => {
    if (drawer !== null) {
      setSelectedRoomId(null);
      setShowDevDrawer(false);
      if (drawer === 'bangun') {
        setBuildInitialTab('gedung');
      }
    }
    setActiveDrawer(drawer);
  }, []);

  const handleSelectParcel = useCallback(() => {
    setSelectedRoomId(null);
    setShowDevDrawer(false);
    setBuildInitialTab('kavling');
    setActiveDrawer('bangun');
  }, []);

  // ═══════════════════════════════════════════════════════════════
  //  RENDER: AUTH SCREEN
  // ═══════════════════════════════════════════════════════════════
  if (authLoading) {
    return (
      <div className="min-h-screen bg-[#FAF7F2] flex items-center justify-center">
        <div className="animate-pulse text-lg font-semibold text-amber-800">🏠 Memuat GameKos...</div>
      </div>
    );
  }

  if (!user && !isLocalMode) {
    return (
      <div className="min-h-screen bg-[#FAF7F2] flex items-center justify-center p-4">
        <div className="bg-white rounded-2xl shadow-lg p-8 w-full max-w-sm space-y-6 border-[1.5px] border-[#E2D9C8] border-b-4">
          <div className="text-center">
            <h1 className="text-3xl font-bold text-amber-800">🏠 GameKos</h1>
            <p className="text-sm text-gray-500 mt-1">Simulasi Manajemen Kos Real-Time</p>
            <p className="text-xs text-gray-400 mt-1">{import.meta.env.VITE_APP_VERSION || 'v1.0.0'}</p>
          </div>

          <div className="space-y-3">
            <input
              type="email"
              placeholder="Email"
              value={email}
              onChange={e => setEmail(e.target.value)}
              className="w-full px-4 py-2.5 border border-gray-200 rounded-xl focus:ring-2 focus:ring-amber-400 focus:border-transparent outline-none transition"
            />
            <input
              type="password"
              placeholder="Password (min. 6 karakter)"
              value={password}
              onChange={e => setPassword(e.target.value)}
              className="w-full px-4 py-2.5 border border-gray-200 rounded-xl focus:ring-2 focus:ring-amber-400 focus:border-transparent outline-none transition"
              onKeyDown={e => e.key === 'Enter' && handleAuth()}
            />
          </div>

          {authError && (
            <p className="text-sm text-red-500 bg-red-50 px-3 py-2 rounded-lg">{authError}</p>
          )}

          <button
            type="button"
            onClick={handleAuth}
            className="w-full bg-amber-600 text-white py-2.5 rounded-xl font-semibold hover:bg-amber-700 transition flex items-center justify-center gap-2 cursor-pointer"
          >
            {isSignUp ? <UserPlus size={18} /> : <LogIn size={18} />}
            {isSignUp ? 'Daftar' : 'Masuk'}
          </button>

          <button
            type="button"
            onClick={() => setIsSignUp(!isSignUp)}
            className="w-full text-sm text-amber-700 hover:underline cursor-pointer"
          >
            {isSignUp ? 'Sudah punya akun? Masuk' : 'Belum punya akun? Daftar'}
          </button>

          <div className="relative">
            <div className="absolute inset-0 flex items-center"><div className="w-full border-t border-gray-200" /></div>
            <div className="relative flex justify-center text-xs"><span className="bg-white px-3 text-gray-400">atau</span></div>
          </div>

          <button
            type="button"
            onClick={() => setIsLocalMode(true)}
            className="w-full border-2 border-dashed border-gray-300 text-gray-600 py-2.5 rounded-xl font-medium hover:border-amber-400 hover:text-amber-700 transition flex items-center justify-center gap-2 cursor-pointer"
          >
            <CloudOff size={18} />
            Main Mode Lokal (Tanpa Akun)
          </button>
        </div>
      </div>
    );
  }

  // ═══════════════════════════════════════════════════════════════
  //  RENDER: MAIN GAME SCREEN
  // ═══════════════════════════════════════════════════════════════
  return (
    <main className="h-[100dvh] w-full overflow-hidden relative select-none bg-[#84A98C]">
      {/* ── Kanvas Bangunan (z-0) ───────────────────────────────── */}
      <div className="absolute inset-0 z-0">
        <PropertyCanvas
          selectedRoomId={selectedRoomId}
          onSelectRoom={handleSelectRoom}
          onSelectParcel={handleSelectParcel}
        />
      </div>

      {/* ── Top HUD (z-20) ──────────────────────────────────────── */}
      <div className="absolute top-0 inset-x-0 z-20 pointer-events-none">
        <TopHud
          isCloudSynced={Boolean(userId)}
          queueCount={tenantQueue.length}
          onOpenEventLog={() => setShowEventModal(true)}
          onOpenActiveEvent={() => setShowEventModal(true)}
        />
      </div>

      {/* ── Floating Quick-Action Pills (z-20) ─────────────────── */}
      <div className="absolute top-20 left-3 z-20 flex flex-col gap-2 pointer-events-auto">
        <button
          type="button"
          onClick={() => setShowEventModal(true)}
          className="w-11 h-11 bg-[#FAF7F2] border-2 border-[#E2D9C8] border-b-4 shadow-md rounded-2xl flex items-center justify-center text-amber-800 hover:bg-amber-50 active:translate-y-0.5 transition cursor-pointer"
          title="Event"
          aria-label="Event"
        >
          <Calendar className="w-5 h-5" />
        </button>
        <button
          type="button"
          onClick={() => {
            setSelectedRoomId(null);
            setShowDevDrawer(false);
            setBuildInitialTab('ornamen');
            setActiveDrawer('bangun');
          }}
          className="w-11 h-11 bg-[#FAF7F2] border-2 border-[#E2D9C8] border-b-4 shadow-md rounded-2xl flex items-center justify-center text-amber-800 hover:bg-amber-50 active:translate-y-0.5 transition cursor-pointer"
          title="Hias Kos"
          aria-label="Hias Kos"
        >
          <Palette className="w-5 h-5" />
        </button>
      </div>

      <div className="absolute top-20 right-3 z-20 flex flex-col gap-2 pointer-events-auto">
        <button
          type="button"
          onClick={() => handleSelectDrawer('keuangan')}
          className="w-11 h-11 bg-[#FAF7F2] border-2 border-[#E2D9C8] border-b-4 shadow-md rounded-2xl flex items-center justify-center text-amber-800 hover:bg-amber-50 active:translate-y-0.5 transition cursor-pointer"
          title="Pinjaman"
          aria-label="Pinjaman"
        >
          <CreditCard className="w-5 h-5" />
        </button>
        <button
          type="button"
          onClick={() => handleSelectDrawer('investasi')}
          className="w-11 h-11 bg-[#FAF7F2] border-2 border-[#E2D9C8] border-b-4 shadow-md rounded-2xl flex items-center justify-center text-amber-800 hover:bg-amber-50 active:translate-y-0.5 transition cursor-pointer"
          title="Investasi"
          aria-label="Investasi"
        >
          <TrendingUp className="w-5 h-5" />
        </button>
      </div>

      {/* ── Tombol Melayang DEV (hanya saat devModeEnabled) ─────── */}
      {settings.devModeEnabled && (
        <button
          type="button"
          onClick={() => {
            setSelectedRoomId(null);
            setActiveDrawer(null);
            setShowDevDrawer(prev => !prev);
          }}
          aria-label="Buka Dev Console"
          className="fixed left-3 bottom-24 z-20 px-2.5 py-1.5 rounded-xl bg-slate-900/90 border-[1.5px] border-[#F59E0B] border-b-[3px] text-[#F59E0B] text-[11px] font-extrabold inline-flex items-center gap-1 shadow-lg cursor-pointer active:translate-y-0.5"
        >
          <Wrench className="w-3.5 h-3.5" />
          DEV
        </button>
      )}

      {/* ── Bottom Dock (z-20) ──────────────────────────────────── */}
      <BottomDock
        activeDrawer={activeDrawer}
        onSelectDrawer={handleSelectDrawer}
      />

      {/* ── Room Bottom Sheet (z-30) ────────────────────────────── */}
      {selectedRoomId && (
        <RoomBottomSheet
          roomId={selectedRoomId}
          onSelectRoom={handleSelectRoom}
          onClose={() => setSelectedRoomId(null)}
        />
      )}

      {/* ── 5 Menu Drawers ──────────────────────────────────────── */}
      {activeDrawer === 'bangun' && (
        <BuildDrawer
          initialTab={buildInitialTab}
          onClose={() => setActiveDrawer(null)}
        />
      )}
      {activeDrawer === 'penghuni' && (
        <TenantsDrawer onClose={() => setActiveDrawer(null)} />
      )}
      {activeDrawer === 'keuangan' && (
        <FinanceDrawer onClose={() => setActiveDrawer(null)} />
      )}
      {activeDrawer === 'investasi' && (
        <InvestDrawer onClose={() => setActiveDrawer(null)} />
      )}
      {activeDrawer === 'pengaturan' && (
        <SettingsDrawer
          userEmail={user?.email ?? null}
          isCloudSynced={Boolean(userId)}
          lastSyncedAt={lastSyncedAt}
          onForceSync={forceSave}
          onSignOut={handleSignOut}
          onClose={() => setActiveDrawer(null)}
        />
      )}

      {/* ── Dev Admin Drawer ────────────────────────────────────── */}
      {showDevDrawer && settings.devModeEnabled && (
        <DevAdminDrawer onClose={() => setShowDevDrawer(false)} />
      )}

      {/* ── Modal Random Event & Riwayat ────────────────────────── */}
      <EventModal
        isOpen={showEventModal}
        onClose={() => setShowEventModal(false)}
      />
    </main>
  );
}

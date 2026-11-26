// ─── GameKos – App.tsx (Auth + Debug Panel) ────────────────────────
import { useState, useEffect, useCallback } from 'react';
import {
  LogIn, UserPlus, LogOut, Play, Pause, FastForward,
  Zap, Cloud, CloudOff,
  Home, TrendingUp, Calendar, Star, DollarSign,
} from 'lucide-react';
import { supabase, signIn, signUp, signOut } from './lib/supabase';
import { useGameStore } from './store/useGameStore';
import { useCloudSync } from './hooks/useCloudSync';
import { useGameTick } from './hooks/useGameTick';
import { calcActualRent, calcMaxMarketRent } from './lib/rent';
import { TIME_SPEED_MS } from './data/catalog';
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

  // ── Game State (selectors) ────────────────────────────────────
  const cash = useGameStore(s => s.cash);
  const reputation = useGameStore(s => s.reputation);
  const totalGameDays = useGameStore(s => s.totalGameDays);
  const currentDay = useGameStore(s => s.currentDay);
  const currentMonth = useGameStore(s => s.currentMonth);
  const timeSpeed = useGameStore(s => s.timeSpeed);
  const rooms = useGameStore(s => s.rooms);
  const facilities = useGameStore(s => s.facilities);
  const investments = useGameStore(s => s.investments);
  const ornaments = useGameStore(s => s.ornaments);
  const loans = useGameStore(s => s.loans);
  const activeEvent = useGameStore(s => s.activeEvent);
  const eventLog = useGameStore(s => s.eventLog);
  const lastMonthSummary = useGameStore(s => s.lastMonthSummary);
  const settings = useGameStore(s => s.settings);

  const setTimeSpeed = useGameStore(s => s.setTimeSpeed);
  const resolveEvent = useGameStore(s => s.resolveEvent);
  const resetGame = useGameStore(s => s.resetGame);
  const toggleDevMode = useGameStore(s => s.toggleDevMode);

  // ── Hooks ─────────────────────────────────────────────────────
  const userId = isLocalMode ? null : user?.id ?? null;
  const { forceSave } = useCloudSync(userId);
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
    resetGame();
  }, [resetGame]);

  // ── Computed values ───────────────────────────────────────────
  const hasLift = facilities.some(f => f.id === 'lift' && f.built);
  const occupiedRooms = rooms.filter(r => r.tenants.length > 0).length;
  const totalRentPerMonth = rooms.reduce((sum, r) => sum + calcActualRent(r, facilities, hasLift), 0);
  const facilityIncome = facilities.filter(f => f.built).reduce((s, f) => s + f.monthlyIncome, 0);
  const facilityUpkeep = facilities.filter(f => f.built).reduce((s, f) => s + f.monthlyUpkeep, 0);

  const totalPropertyAsset = rooms.reduce((s, r) => s + r.buildCost, 0)
    + facilities.filter(f => f.built).reduce((s, f) => s + f.buildCost, 0)
    + ornaments.filter(o => o.built).reduce((s, o) => s + o.assetValue, 0);
  const totalInvestmentValue = investments.reduce((s, i) => s + i.unitsOwned * i.currentPrice, 0);
  const netWorth = cash + totalPropertyAsset + totalInvestmentValue;

  const msPerDay = TIME_SPEED_MS[timeSpeed] ?? Infinity;
  const speedLabel = timeSpeed === 0 ? 'Paused' : `${timeSpeed}x (${(msPerDay / 1000).toFixed(1)}s/day)`;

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
        <div className="bg-white rounded-2xl shadow-lg p-8 w-full max-w-sm space-y-6">
          <div className="text-center">
            <h1 className="text-3xl font-bold text-amber-800">🏠 GameKos</h1>
            <p className="text-sm text-gray-500 mt-1">Simulasi Manajemen Kos Real-Time</p>
            <p className="text-xs text-gray-400 mt-1">{import.meta.env.VITE_APP_VERSION}</p>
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
            onClick={handleAuth}
            className="w-full bg-amber-600 text-white py-2.5 rounded-xl font-semibold hover:bg-amber-700 transition flex items-center justify-center gap-2"
          >
            {isSignUp ? <UserPlus size={18} /> : <LogIn size={18} />}
            {isSignUp ? 'Daftar' : 'Masuk'}
          </button>

          <button
            onClick={() => setIsSignUp(!isSignUp)}
            className="w-full text-sm text-amber-700 hover:underline"
          >
            {isSignUp ? 'Sudah punya akun? Masuk' : 'Belum punya akun? Daftar'}
          </button>

          <div className="relative">
            <div className="absolute inset-0 flex items-center"><div className="w-full border-t border-gray-200" /></div>
            <div className="relative flex justify-center text-xs"><span className="bg-white px-3 text-gray-400">atau</span></div>
          </div>

          <button
            onClick={() => setIsLocalMode(true)}
            className="w-full border-2 border-dashed border-gray-300 text-gray-600 py-2.5 rounded-xl font-medium hover:border-amber-400 hover:text-amber-700 transition flex items-center justify-center gap-2"
          >
            <CloudOff size={18} />
            Main Mode Lokal (Tanpa Akun)
          </button>
        </div>
      </div>
    );
  }

  // ═══════════════════════════════════════════════════════════════
  //  RENDER: GAME + DEBUG PANEL
  // ═══════════════════════════════════════════════════════════════
  return (
    <div className="min-h-screen bg-[#FAF7F2] text-gray-800">
      {/* ── Top Bar ─────────────────────────────────────────────── */}
      <header className="sticky top-0 z-50 bg-amber-700 text-white px-4 py-3 shadow-md">
        <div className="max-w-4xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Home size={22} />
            <div>
              <h1 className="font-bold text-lg leading-tight">GameKos</h1>
              <p className="text-xs opacity-80">
                Bulan {currentMonth}, Hari {currentDay} (Total: {totalGameDays}d)
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            {userId ? (
              <Cloud size={16} className="text-green-300" />
            ) : (
              <CloudOff size={16} className="text-yellow-300" />
            )}
            <button onClick={handleSignOut} className="p-1.5 rounded-lg hover:bg-amber-600 transition" title="Keluar">
              <LogOut size={16} />
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-4 py-4 space-y-4">
        {/* ── Event Banner ───────────────────────────────────────── */}
        {activeEvent && (
          <div className="bg-yellow-50 border-2 border-yellow-300 rounded-xl p-4 space-y-3 animate-pulse">
            <h3 className="font-bold text-lg">{activeEvent.event.title}</h3>
            <p className="text-sm text-gray-700">{activeEvent.event.description}</p>
            {activeEvent.event.options && (
              <div className="flex flex-col gap-2">
                {activeEvent.event.options.map((opt, i) => (
                  <button
                    key={i}
                    onClick={() => resolveEvent(i)}
                    className={`text-left px-4 py-2 rounded-lg text-sm font-medium transition ${
                      opt.isSafeDefault
                        ? 'bg-green-100 text-green-800 hover:bg-green-200 border border-green-300'
                        : 'bg-gray-100 text-gray-700 hover:bg-gray-200 border border-gray-300'
                    }`}
                  >
                    {opt.label}
                    {opt.isSafeDefault && <span className="ml-2 text-xs opacity-60">(aman)</span>}
                  </button>
                ))}
              </div>
            )}
          </div>
        )}

        {/* ── Dashboard Cards ────────────────────────────────────── */}
        <div className="grid grid-cols-2 gap-3">
          <StatCard icon={<DollarSign size={18} />} label="Kas" value={`Rp ${cash.toLocaleString('id-ID')}`} color="text-green-700" />
          <StatCard icon={<Star size={18} />} label="Reputasi" value={`${reputation}/100`} color="text-amber-700" />
          <StatCard icon={<TrendingUp size={18} />} label="Total Aset" value={`Rp ${netWorth.toLocaleString('id-ID')}`} color="text-blue-700" />
          <StatCard icon={<Calendar size={18} />} label="Waktu" value={speedLabel} color="text-purple-700" />
        </div>

        {/* ── Time Controls ──────────────────────────────────────── */}
        <div className="flex items-center gap-2 bg-white rounded-xl p-3 shadow-sm">
          <span className="text-sm font-medium mr-auto">Kecepatan:</span>
          <TimeBtn active={timeSpeed === 0} onClick={() => setTimeSpeed(0)} icon={<Pause size={14} />} label="⏸" />
          <TimeBtn active={timeSpeed === 1} onClick={() => setTimeSpeed(1)} icon={<Play size={14} />} label="1x" />
          <TimeBtn active={timeSpeed === 2} onClick={() => setTimeSpeed(2)} icon={<FastForward size={14} />} label="2x" />
          {settings.devModeEnabled && (
            <TimeBtn active={timeSpeed === 5} onClick={() => setTimeSpeed(5)} icon={<Zap size={14} />} label="5x" />
          )}
        </div>

        {/* ── Room Summary ───────────────────────────────────────── */}
        <Section title="🏠 Kamar" subtitle={`${occupiedRooms}/${rooms.length} terisi`}>
          <div className="space-y-2">
            {rooms.map(room => {
              const maxRent = calcMaxMarketRent(room, hasLift);
              const actual = calcActualRent(room, facilities, hasLift);
              return (
                <div key={room.id} className="bg-gray-50 rounded-lg p-3 text-sm">
                  <div className="flex justify-between items-center">
                    <span className="font-medium capitalize">{room.type} Lt.{room.floor}</span>
                    <span className={`text-xs px-2 py-0.5 rounded-full ${room.tenants.length > 0 ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>
                      {room.tenants.length > 0 ? `${room.tenants.length} orang` : 'Kosong'}
                    </span>
                  </div>
                  <div className="mt-1 text-xs text-gray-500 flex gap-3 flex-wrap">
                    <span>Kondisi: {room.condition}%</span>
                    <span>Multiplier: {room.customRentMultiplier}x</span>
                    <span>MaxRent: Rp {maxRent.toLocaleString('id-ID')}</span>
                    <span>Actual: Rp {actual.toLocaleString('id-ID')}</span>
                  </div>
                  <div className="mt-1 text-xs text-gray-400">
                    Furnitur: {room.furniture.map(f => `${f.slot} Lv${f.level}`).join(', ')}
                  </div>
                </div>
              );
            })}
          </div>
        </Section>

        {/* ── Investments ────────────────────────────────────────── */}
        <Section title="📈 Investasi" subtitle={`Nilai: Rp ${totalInvestmentValue.toLocaleString('id-ID')}`}>
          <div className="grid grid-cols-2 gap-2 text-xs">
            {investments.map(inv => {
              const pnl = inv.unitsOwned > 0 ? (inv.currentPrice - inv.day1ReferencePrice) * inv.unitsOwned : 0;
              return (
                <div key={inv.id} className="bg-gray-50 rounded-lg p-2">
                  <div className="font-medium capitalize">{inv.id}</div>
                  <div>Harga: Rp {inv.currentPrice.toLocaleString('id-ID')}</div>
                  <div>Unit: {inv.unitsOwned}</div>
                  {inv.unitsOwned > 0 && (
                    <div className={pnl >= 0 ? 'text-green-600' : 'text-red-600'}>
                      P&L: {pnl >= 0 ? '+' : ''}Rp {pnl.toLocaleString('id-ID')}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </Section>

        {/* ── Last Month Summary ─────────────────────────────────── */}
        {lastMonthSummary && (
          <Section title="📊 Laporan Bulan Lalu">
            <div className="text-sm space-y-1">
              <div>Pemasukan: Rp {lastMonthSummary.totalIncome.toLocaleString('id-ID')}</div>
              <div>Pengeluaran: Rp {lastMonthSummary.totalExpenses.toLocaleString('id-ID')}</div>
              <div className={lastMonthSummary.netProfit >= 0 ? 'text-green-700 font-bold' : 'text-red-700 font-bold'}>
                Laba Bersih: Rp {lastMonthSummary.netProfit.toLocaleString('id-ID')}
              </div>
              <div>Okupansi: {(lastMonthSummary.occupancyRate * 100).toFixed(0)}%</div>
            </div>
          </Section>
        )}

        {/* ── Debug Panel ────────────────────────────────────────── */}
        <Section title="🔧 Debug Panel">
          <div className="space-y-2 text-xs font-mono">
            <div className="flex gap-2 flex-wrap">
              <DebugBtn onClick={toggleDevMode} label={`Dev Mode: ${settings.devModeEnabled ? 'ON' : 'OFF'}`} />
              <DebugBtn onClick={resetGame} label="🔄 Reset Game" />
              {userId && <DebugBtn onClick={forceSave} label="☁️ Force Save" />}
            </div>
            <div className="bg-gray-50 rounded-lg p-3 space-y-1 max-h-48 overflow-y-auto">
              <div>schemaVersion: {useGameStore.getState().schemaVersion}</div>
              <div>totalGameDays: {totalGameDays}</div>
              <div>currentMonth: {currentMonth}, currentDay: {currentDay}</div>
              <div>cash: {cash.toLocaleString('id-ID')}</div>
              <div>reputation: {reputation}</div>
              <div>timeSpeed: {timeSpeed} ({msPerDay === Infinity ? '∞' : msPerDay}ms/day)</div>
              <div>rooms: {rooms.length} (occupied: {occupiedRooms})</div>
              <div>totalRentPerMonth: {totalRentPerMonth.toLocaleString('id-ID')}</div>
              <div>facilityIncome: {facilityIncome.toLocaleString('id-ID')}</div>
              <div>facilityUpkeep: {facilityUpkeep.toLocaleString('id-ID')}</div>
              <div>propertyAsset: {totalPropertyAsset.toLocaleString('id-ID')}</div>
              <div>investmentValue: {totalInvestmentValue.toLocaleString('id-ID')}</div>
              <div>netWorth: {netWorth.toLocaleString('id-ID')}</div>
              <div>loans: {loans.length}</div>
              <div>activeEvent: {activeEvent ? activeEvent.event.id : 'none'}</div>
              <div>userId: {userId ?? 'local'}</div>
              <div>syncMode: {userId ? 'cloud' : 'local'}</div>
            </div>
          </div>
        </Section>

        {/* ── Event Log ──────────────────────────────────────────── */}
        <Section title="📝 Event Log" subtitle={`${eventLog.length} entries`}>
          <div className="max-h-60 overflow-y-auto space-y-1 text-xs">
            {eventLog.length === 0 && <p className="text-gray-400 italic">Belum ada log...</p>}
            {eventLog.map((log, i) => (
              <div key={i} className={`px-2 py-1 rounded ${
                log.type === 'income' ? 'bg-green-50 text-green-800' :
                log.type === 'expense' ? 'bg-red-50 text-red-800' :
                log.type === 'warning' ? 'bg-yellow-50 text-yellow-800' :
                log.type === 'event' ? 'bg-blue-50 text-blue-800' :
                'bg-gray-50 text-gray-600'
              }`}>
                <span className="font-medium">[D{log.day}]</span> {log.message}
              </div>
            ))}
          </div>
        </Section>

        {/* ── Footer ─────────────────────────────────────────────── */}
        <footer className="text-center text-xs text-gray-400 py-6">
          GameKos {import.meta.env.VITE_APP_VERSION} · Terinspirasi Papi Kost Simulator
        </footer>
      </main>
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════════════
//  Sub-components
// ═══════════════════════════════════════════════════════════════════════
function StatCard({ icon, label, value, color }: { icon: React.ReactNode; label: string; value: string; color: string }) {
  return (
    <div className="bg-white rounded-xl p-3 shadow-sm">
      <div className={`flex items-center gap-2 text-xs ${color} font-medium mb-1`}>
        {icon} {label}
      </div>
      <div className="text-sm font-bold">{value}</div>
    </div>
  );
}

function TimeBtn({ active, onClick, icon, label }: { active: boolean; onClick: () => void; icon: React.ReactNode; label: string }) {
  return (
    <button
      onClick={onClick}
      className={`flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-medium transition ${
        active ? 'bg-amber-600 text-white' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
      }`}
    >
      {icon} {label}
    </button>
  );
}

function Section({ title, subtitle, children }: { title: string; subtitle?: string; children: React.ReactNode }) {
  return (
    <section className="bg-white rounded-xl p-4 shadow-sm">
      <div className="flex items-center justify-between mb-3">
        <h2 className="font-bold text-base">{title}</h2>
        {subtitle && <span className="text-xs text-gray-400">{subtitle}</span>}
      </div>
      {children}
    </section>
  );
}

function DebugBtn({ onClick, label }: { onClick: () => void; label: string }) {
  return (
    <button
      onClick={onClick}
      className="px-3 py-1.5 bg-gray-200 hover:bg-gray-300 rounded-lg text-xs font-medium transition"
    >
      {label}
    </button>
  );
}

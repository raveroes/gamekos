// ─── GameKos – Zustand Store (Game Engine) ─────────────────────────
import { create } from 'zustand';
import type {
  GameState, Room, Furniture, TimeSpeed,
  LogEntry, MonthlySummary, InvestmentHolding,
} from '../types/game';
import { CURRENT_SCHEMA_VERSION, migrateSaveState } from '../types/game';
import {
  ROOM_CATALOG, FACILITY_CATALOG, INVESTMENT_CATALOG,
  BASE_MONTHLY_OPEX, CONDITION_DECAY_PER_MONTH,
  MAX_OFFLINE_MS, OFFLINE_MS_PER_DAY, EVENT_CHANCE_PER_DAY,
  RANDOM_EVENTS, TIME_SPEED_MS,
} from '../data/catalog';
import { calcActualRent } from '../lib/rent';

// ══════════════════════════════════════════════════════════════════════
//  HELPERS
// ══════════════════════════════════════════════════════════════════════
function uid(): string {
  return Math.random().toString(36).slice(2, 10);
}

function makeDefaultFurniture(): Furniture[] {
  return [
    { slot: 'kasur', level: 0 },
    { slot: 'lemari', level: 0 },
    { slot: 'meja', level: 0 },
    { slot: 'ac', level: 0 },
  ];
}

function makeFurnishedFurniture(): Furniture[] {
  return [
    { slot: 'kasur', level: 1 },
    { slot: 'lemari', level: 1 },
    { slot: 'meja', level: 1 },
    { slot: 'ac', level: 1 },
  ];
}

function makeStarterRoom(index: number, furnished: boolean): Room {
  return {
    id: `room-start-${index}`,
    floor: 1,
    type: 'reguler',
    condition: 100,
    customRentMultiplier: 1.0,
    furniture: furnished ? makeFurnishedFurniture() : makeDefaultFurniture(),
    tenants: furnished
      ? [{ id: uid(), name: 'Budi', satisfaction: 70, isCouple: false }]
      : [],
    buildCost: ROOM_CATALOG.reguler.buildCost,
  };
}

function makeDefaultInvestments(): InvestmentHolding[] {
  return INVESTMENT_CATALOG.map(cat => ({
    id: cat.id,
    unitsOwned: 0,
    currentPrice: cat.initialPrice,
    day1ReferencePrice: cat.initialPrice,
    history: Array(30).fill(cat.initialPrice),
  }));
}

// ══════════════════════════════════════════════════════════════════════
//  INITIAL STATE FACTORY
// ══════════════════════════════════════════════════════════════════════
function createInitialState(): GameState {
  return {
    schemaVersion: CURRENT_SCHEMA_VERSION,
    cash: 15_000_000,
    reputation: 40,
    totalGameDays: 0,
    currentDay: 1,
    currentMonth: 1,
    timeSpeed: 0, // start paused
    lastTickTimestamp: Date.now(),

    landParcels: [
      { id: 'utama', owned: true, purchasePrice: 0 },
      { id: 'samping', owned: false, purchasePrice: 50_000_000 },
      { id: 'belakang', owned: false, purchasePrice: 75_000_000 },
    ],
    rooms: [
      makeStarterRoom(0, true),   // furnished + 1 tenant
      makeStarterRoom(1, false),  // empty
      makeStarterRoom(2, false),  // empty
    ],
    facilities: Object.entries(FACILITY_CATALOG).map(([id, cat]) => ({
      id: id as import('../types/game').FacilityId,
      built: false,
      level: 1,
      buildCost: cat.buildCost,
      monthlyUpkeep: cat.monthlyUpkeep,
      monthlyIncome: cat.monthlyIncome,
      facilityBonusRate: cat.facilityBonusRate,
      requiresLand: cat.requiresLand,
    })),
    ornaments: [
      { id: 'papanNeon' as const, built: false, buildCost: 3_000_000, reputationBonus: 3, assetValue: 3_000_000 },
      { id: 'tamanVertikal' as const, built: false, buildCost: 5_000_000, reputationBonus: 5, assetValue: 5_000_000 },
      { id: 'gazebo' as const, built: false, buildCost: 7_000_000, reputationBonus: 4, assetValue: 7_000_000 },
      { id: 'airMancur' as const, built: false, buildCost: 10_000_000, reputationBonus: 6, assetValue: 10_000_000 },
    ],
    investments: makeDefaultInvestments(),
    loans: [],
    activeEvent: null,
    eventLog: [],
    lastMonthSummary: null,
    settings: { devModeEnabled: false, soundEnabled: false },
  };
}

// ══════════════════════════════════════════════════════════════════════
//  STORE ACTIONS TYPE
// ══════════════════════════════════════════════════════════════════════
interface GameActions {
  // ── Time & Tick ────────────────────────────────────────────────
  setTimeSpeed: (speed: TimeSpeed) => void;
  tick: () => void;
  processOfflineCatchUp: (serverTimestamp: number) => void;

  // ── Month-end ─────────────────────────────────────────────────
  closeMonth: () => void;

  // ── Events ────────────────────────────────────────────────────
  triggerRandomEvent: () => void;
  resolveEvent: (optionIndex: number) => void;

  // ── Investment price update ───────────────────────────────────
  tickInvestmentPrices: () => void;

  // ── Save / Load ───────────────────────────────────────────────
  loadState: (raw: Record<string, unknown>) => void;
  getSerializableState: () => GameState;
  resetGame: () => void;

  // ── Settings ──────────────────────────────────────────────────
  toggleDevMode: () => void;
  toggleSound: () => void;

  // ── Helpers ───────────────────────────────────────────────────
  addLog: (message: string, type: LogEntry['type']) => void;
}

export type GameStore = GameState & GameActions;

// ══════════════════════════════════════════════════════════════════════
//  ZUSTAND STORE
// ══════════════════════════════════════════════════════════════════════
export const useGameStore = create<GameStore>((set, get) => ({
  ...createInitialState(),

  // ── Time Speed ────────────────────────────────────────────────
  setTimeSpeed: (speed) => {
    // 5x only allowed in dev mode
    if (speed === 5 && !get().settings.devModeEnabled) return;
    set({ timeSpeed: speed, lastTickTimestamp: Date.now() });
  },

  // ── Single Tick (advance 1 in-game day) ───────────────────────
  tick: () => {
    const state = get();
    if (state.timeSpeed === 0) return;

    const now = Date.now();
    const msPerDay = TIME_SPEED_MS[state.timeSpeed] ?? 20_000;
    const elapsed = now - state.lastTickTimestamp;
    if (elapsed < msPerDay) return;

    // How many full days have passed
    const daysToProcess = Math.floor(elapsed / msPerDay);
    if (daysToProcess <= 0) return;

    let current = { ...state };

    for (let _d = 0; _d < daysToProcess; _d++) {
      current.totalGameDays += 1;
      current.currentDay += 1;

      // ── Monthly close ──────────────────────────────────────
      if (current.totalGameDays > 0 && current.totalGameDays % 30 === 0) {
        // Inline closeMonth logic
        current = performMonthClose(current);
        current.currentMonth += 1;
        current.currentDay = 1;
      }

      // ── Random event (only if no active event) ─────────────
      if (!current.activeEvent && Math.random() < EVENT_CHANCE_PER_DAY) {
        const evt = RANDOM_EVENTS[Math.floor(Math.random() * RANDOM_EVENTS.length)];
        if (!evt.options || evt.options.length === 0) {
          // Informational event: auto-log
          current.eventLog = [
            { day: current.totalGameDays, message: `${evt.title}: ${evt.description}`, type: 'event' },
            ...current.eventLog.slice(0, 99),
          ];
        } else {
          current.activeEvent = { event: evt };
        }
      }

      // ── Investment price tick ──────────────────────────────
      current.investments = current.investments.map(inv => {
        const cat = INVESTMENT_CATALOG.find(c => c.id === inv.id);
        if (!cat) return inv;
        const change = cat.drift + cat.volatility * (Math.random() * 2 - 1);
        const newPrice = Math.max(1, Math.round(inv.currentPrice * (1 + change)));
        const history = [...inv.history.slice(1), newPrice];
        return { ...inv, currentPrice: newPrice, history };
      });
    }

    current.lastTickTimestamp = now - (elapsed % msPerDay); // preserve remainder

    set(current as Partial<GameStore>);
  },

  // ── Offline Catch-Up ──────────────────────────────────────────
  processOfflineCatchUp: (serverTimestamp: number) => {
    const state = get();
    const rawElapsed = serverTimestamp - state.lastTickTimestamp;
    if (rawElapsed <= 0) return;

    const cappedMs = Math.min(rawElapsed, MAX_OFFLINE_MS);
    const offlineDays = Math.floor(cappedMs / OFFLINE_MS_PER_DAY);
    if (offlineDays <= 0) {
      set({ lastTickTimestamp: Date.now() });
      return;
    }

    let current = { ...state };

    // Auto-resolve pending event before processing
    const pendingOpts = current.activeEvent?.event.options;
    if (current.activeEvent && pendingOpts) {
      const activeEvt = current.activeEvent;
      const safeIdx = pendingOpts.findIndex(o => o.isSafeDefault);
      if (safeIdx >= 0) {
        const option = pendingOpts[safeIdx];
        const effects = option.effect(current as GameState);
        current = { ...current, ...effects };
        current.eventLog = [
          {
            day: current.totalGameDays,
            message: `[Diamankan Otomatis saat Offline] ${activeEvt.event.title}: ${option.label}`,
            type: 'warning',
          },
          ...current.eventLog.slice(0, 99),
        ];
      }
      current.activeEvent = null;
    }

    // Process days WITHOUT triggering random events (frozen)
    for (let _d = 0; _d < offlineDays; _d++) {
      current.totalGameDays += 1;
      current.currentDay += 1;

      if (current.totalGameDays > 0 && current.totalGameDays % 30 === 0) {
        current = performMonthClose(current);
        current.currentMonth += 1;
        current.currentDay = 1;
      }

      // Investment tick during offline
      current.investments = current.investments.map(inv => {
        const cat = INVESTMENT_CATALOG.find(c => c.id === inv.id);
        if (!cat) return inv;
        const change = cat.drift + cat.volatility * (Math.random() * 2 - 1);
        const newPrice = Math.max(1, Math.round(inv.currentPrice * (1 + change)));
        const history = [...inv.history.slice(1), newPrice];
        return { ...inv, currentPrice: newPrice, history };
      });
    }

    current.lastTickTimestamp = Date.now();
    current.eventLog = [
      {
        day: current.totalGameDays,
        message: `⏩ Offline catch-up: ${offlineDays} hari in-game terproses.`,
        type: 'info',
      },
      ...current.eventLog.slice(0, 99),
    ];

    set(current as Partial<GameStore>);
  },

  // ── Month Close (called via tick) ─────────────────────────────
  closeMonth: () => {
    set(state => performMonthClose(state) as Partial<GameStore>);
  },

  // ── Random Events ─────────────────────────────────────────────
  triggerRandomEvent: () => {
    const state = get();
    if (state.activeEvent) return;
    const evt = RANDOM_EVENTS[Math.floor(Math.random() * RANDOM_EVENTS.length)];
    set({ activeEvent: { event: evt } });
  },

  resolveEvent: (optionIndex: number) => {
    const state = get();
    if (!state.activeEvent?.event.options) return;
    const option = state.activeEvent.event.options[optionIndex];
    if (!option) return;
    const effects = option.effect(state);
    set({
      ...effects,
      activeEvent: null,
      eventLog: [
        {
          day: state.totalGameDays,
          message: `${state.activeEvent.event.title}: ${option.label}`,
          type: 'event',
        },
        ...state.eventLog.slice(0, 99),
      ],
    } as Partial<GameStore>);
  },

  // ── Investment Prices ─────────────────────────────────────────
  tickInvestmentPrices: () => {
    set(state => ({
      investments: state.investments.map(inv => {
        const cat = INVESTMENT_CATALOG.find(c => c.id === inv.id);
        if (!cat) return inv;
        const change = cat.drift + cat.volatility * (Math.random() * 2 - 1);
        const newPrice = Math.max(1, Math.round(inv.currentPrice * (1 + change)));
        const history = [...inv.history.slice(1), newPrice];
        return { ...inv, currentPrice: newPrice, history };
      }),
    }));
  },

  // ── Save / Load ───────────────────────────────────────────────
  loadState: (raw) => {
    const migrated = migrateSaveState(raw);
    set({ ...migrated, lastTickTimestamp: Date.now() } as Partial<GameStore>);
  },

  getSerializableState: () => {
    const s = get();
    // Strip function keys — keep only GameState fields
    const {
      schemaVersion, cash, reputation, totalGameDays, currentDay, currentMonth,
      timeSpeed, lastTickTimestamp, landParcels, rooms, facilities, ornaments,
      investments, loans, activeEvent, eventLog, lastMonthSummary, settings,
    } = s;
    return {
      schemaVersion, cash, reputation, totalGameDays, currentDay, currentMonth,
      timeSpeed, lastTickTimestamp, landParcels, rooms, facilities, ornaments,
      investments, loans, activeEvent, eventLog, lastMonthSummary, settings,
    };
  },

  resetGame: () => set({ ...createInitialState(), lastTickTimestamp: Date.now() } as Partial<GameStore>),

  // ── Settings ──────────────────────────────────────────────────
  toggleDevMode: () => set(s => ({ settings: { ...s.settings, devModeEnabled: !s.settings.devModeEnabled } })),
  toggleSound: () => set(s => ({ settings: { ...s.settings, soundEnabled: !s.settings.soundEnabled } })),

  // ── Log ───────────────────────────────────────────────────────
  addLog: (message, type) => set(s => ({
    eventLog: [{ day: s.totalGameDays, message, type }, ...s.eventLog.slice(0, 99)],
  })),
}));

// ══════════════════════════════════════════════════════════════════════
//  MONTH-CLOSE PURE FUNCTION
// ══════════════════════════════════════════════════════════════════════
function performMonthClose<T extends GameState>(state: T): T {
  const hasLift = state.facilities.some(f => f.id === 'lift' && f.built);

  // ── Income ───────────────────────────────────────────────────
  let totalIncome = 0;
  for (const room of state.rooms) {
    totalIncome += calcActualRent(room, state.facilities, hasLift);
  }
  for (const fac of state.facilities) {
    if (fac.built) totalIncome += fac.monthlyIncome;
  }

  // ── Expenses ─────────────────────────────────────────────────
  let totalExpenses = BASE_MONTHLY_OPEX;
  for (const fac of state.facilities) {
    if (fac.built) totalExpenses += fac.monthlyUpkeep;
  }
  // Loan payments
  let updatedLoans = state.loans.map(loan => {
    totalExpenses += loan.monthlyPayment;
    return {
      ...loan,
      remainingBalance: loan.remainingBalance - loan.monthlyPayment,
      monthsRemaining: loan.monthsRemaining - 1,
    };
  }).filter(loan => loan.monthsRemaining > 0 && loan.remainingBalance > 0);

  // ── Room condition decay ─────────────────────────────────────
  const updatedRooms = state.rooms.map(room => ({
    ...room,
    condition: Math.max(0, room.condition - CONDITION_DECAY_PER_MONTH),
  }));

  // ── Investment day1 reference reset ──────────────────────────
  const updatedInvestments = state.investments.map(inv => ({
    ...inv,
    day1ReferencePrice: inv.currentPrice,
  }));

  const occupiedRooms = state.rooms.filter(r => r.tenants.length > 0).length;
  const occupancyRate = state.rooms.length > 0 ? occupiedRooms / state.rooms.length : 0;
  const netProfit = totalIncome - totalExpenses;

  const summary: MonthlySummary = {
    month: state.currentMonth,
    totalIncome,
    totalExpenses,
    netProfit,
    occupancyRate,
    reputation: state.reputation,
  };

  const logEntry: LogEntry = {
    day: state.totalGameDays,
    message: `📊 Tutup Buku Bulan ${state.currentMonth}: Pemasukan Rp ${totalIncome.toLocaleString('id-ID')}, Pengeluaran Rp ${totalExpenses.toLocaleString('id-ID')}, Laba Bersih Rp ${netProfit.toLocaleString('id-ID')}`,
    type: netProfit >= 0 ? 'income' : 'expense',
  };

  return {
    ...state,
    cash: state.cash + netProfit,
    rooms: updatedRooms,
    loans: updatedLoans,
    investments: updatedInvestments,
    lastMonthSummary: summary,
    eventLog: [logEntry, ...state.eventLog.slice(0, 99)],
  };
}

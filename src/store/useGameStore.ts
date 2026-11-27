// ─── GameKos – Zustand Store (Game Engine) ─────────────────────────
import { create } from 'zustand';
import type {
  GameState, Room, RoomType, BuildingId, Furniture, FurnitureSlot, TimeSpeed,
  LogEntry, MonthlySummary, InvestmentHolding, InvestmentId,
  LandParcelId, BusinessId, FacilityId, OrnamentId, SpecialBuildingId,
  AdChannelId, TenantApplicant,
} from '../types/game';
import { CURRENT_SCHEMA_VERSION, migrateSaveState } from '../types/game';
import {
  ROOM_CATALOG, FURNITURE_CATALOG, FACILITY_CATALOG, LAND_CATALOG,
  BUSINESS_CATALOG, SPECIAL_BUILDING_CATALOG, ORNAMENT_CATALOG,
  INVESTMENT_CATALOG, AD_CHANNELS,
  MAX_ROOMS_PER_FLOOR, MAX_FLOORS_BY_BUILDING, BLOK_B_REQUIRED_BLOK_A_FLOOR,
  getFloorUnlockSpec, GAZEBO_DAILY_TIP, OASIS_ESTETIK_BONUS_RATE,
  BASE_MONTHLY_OPEX, CONDITION_DECAY_PER_MONTH, ROOM_REPAIR_COST_PER_POINT,
  MAX_OFFLINE_MS, OFFLINE_MS_PER_DAY, EVENT_CHANCE_PER_DAY,
  RANDOM_EVENTS, TIME_SPEED_MS,
} from '../data/catalog';
import { calcActualRent, hasOasisEstetikSet } from '../lib/rent';
import { playBuildSound, playCoinSound } from '../lib/sound';

export function computeOwnerLevel(
  roomCount: number,
  builtFacilityCount: number,
  reputation: number,
): number {
  const score = roomCount * 2 + builtFacilityCount * 3 + Math.floor(reputation / 20);
  return Math.max(1, Math.floor(score / 4));
}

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
    buildingId: 'blok_a',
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

const APPLICANT_NAMES = [
  'Andi', 'Siti', 'Rizky', 'Putri', 'Dimas', 'Nadia', 'Fajar', 'Laras', 'Bagas', 'Tari',
];

function makeApplicant(reputation: number): TenantApplicant {
  const name = APPLICANT_NAMES[Math.floor(Math.random() * APPLICANT_NAMES.length)];
  const isCouple = Math.random() < 0.25;
  const roll = Math.random() + reputation / 250;
  const preferredType: RoomType =
    roll > 1.05 ? 'apartemen' : roll > 0.85 ? 'premium' : roll > 0.6 ? 'vip' : 'reguler';
  const baseBudget = ROOM_CATALOG[preferredType].baseRent;
  const budget = Math.round(baseBudget * (1 + Math.random() * 0.25) * (isCouple ? 1.3 : 1));
  return {
    id: `app-${uid()}`,
    name: isCouple ? `${name} & Pasangan` : name,
    isCouple,
    budget,
    preferredType,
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

    unlockedFloors: { blok_a: 1, blok_b: 0 },
    landParcels: (Object.entries(LAND_CATALOG) as [LandParcelId, { purchasePrice: number }][]).map(
      ([id, cat]) => ({
        id,
        owned: false,
        purchasePrice: cat.purchasePrice,
        builtBusiness: null,
      }),
    ),
    rooms: [
      makeStarterRoom(0, true),   // furnished + 1 tenant
      makeStarterRoom(1, false),  // empty
      makeStarterRoom(2, false),  // empty
    ],
    facilities: Object.entries(FACILITY_CATALOG).map(([id, cat]) => ({
      id: id as FacilityId,
      built: false,
      level: 1,
      buildCost: cat.buildCost,
      monthlyUpkeep: cat.monthlyUpkeep,
      monthlyIncome: cat.monthlyIncome,
      facilityBonusRate: cat.facilityBonusRate,
      requiresLand: cat.requiresLand,
    })),
    specialBuildings: (
      Object.entries(SPECIAL_BUILDING_CATALOG) as [
        SpecialBuildingId,
        (typeof SPECIAL_BUILDING_CATALOG)[SpecialBuildingId],
      ][]
    ).map(([id, cat]) => ({
      id,
      built: false,
      buildCost: cat.buildCost,
      monthlyIncome: cat.monthlyIncome,
      reputationBonus: cat.reputationBonus,
    })),
    ornaments: [
      { id: 'papanNeon' as const, built: false, buildCost: 3_000_000, reputationBonus: 5, assetValue: 3_000_000 },
      { id: 'tamanVertikal' as const, built: false, buildCost: 5_000_000, reputationBonus: 6, assetValue: 5_000_000 },
      { id: 'gazebo' as const, built: false, buildCost: 7_000_000, reputationBonus: 8, assetValue: 7_000_000 },
      { id: 'airMancur' as const, built: false, buildCost: 10_000_000, reputationBonus: 10, assetValue: 10_000_000 },
    ],
    investments: makeDefaultInvestments(),
    loans: [],
    activeEvent: null,
    eventLog: [],
    lastMonthSummary: null,
    activeAds: [],
    tenantQueue: [
      { id: 'app-start-1', name: 'Rina', isCouple: false, budget: 950_000, preferredType: 'reguler' },
      { id: 'app-start-2', name: 'Doni & Sari', isCouple: true, budget: 1_800_000, preferredType: 'vip' },
    ],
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

  // ── Room & Tenant Management ──────────────────────────────────
  upgradeFurniture: (roomId: string, slot: FurnitureSlot) => boolean;
  setRoomRentMultiplier: (roomId: string, multiplier: number) => void;
  repairRoom: (roomId: string) => boolean;
  chatTenant: (roomId: string) => void;
  warnTenant: (roomId: string) => void;
  evictTenant: (roomId: string) => void;
  moveTenant: (fromRoomId: string, toRoomId?: string) => boolean;

  // ── Build, Marketing & Finance ────────────────────────────────
  buyLandParcel: (parcelId: LandParcelId) => boolean;
  buildBusinessOnParcel: (parcelId: LandParcelId, businessId: BusinessId) => boolean;
  unlockFloor: (buildingId: BuildingId) => boolean;
  buildRoom: (buildingId: BuildingId, floor: number, type: RoomType) => boolean;
  buildFacility: (facilityId: FacilityId) => boolean;
  buildSpecialBuilding: (id: SpecialBuildingId) => boolean;
  buildOrnament: (ornamentId: OrnamentId) => boolean;
  activateAd: (adId: AdChannelId) => boolean;
  assignApplicantToRoom: (applicantId: string, roomId: string) => boolean;
  takeLoan: (principal: number, months: number) => boolean;
  repayLoan: (loanId: string) => boolean;

  // ── Investments ───────────────────────────────────────────────
  buyInvestment: (id: InvestmentId, units: number) => boolean;
  sellInvestment: (id: InvestmentId, units: number) => boolean;

  // ── Dev / Admin ───────────────────────────────────────────────
  devInjectCash: (amount: number) => void;
  devSkipDays: (days: number) => void;
  devJumpToMonthEnd: () => void;
  devMaxAllRoomsAndFacilities: () => void;
  devTriggerViral: () => void;
  devShiftMarketPrices: (pctDelta: number) => void;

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

      // ── Gazebo daily tip & Oasis Estetik set bonus ─────────
      const hasGazebo = current.ornaments.some(o => o.id === 'gazebo' && o.built);
      if (hasGazebo) {
        const occupied = current.rooms.filter(r => r.tenants.length > 0).length;
        if (occupied > 0) {
          const ratio = Math.max(0.5, occupied / Math.max(1, current.rooms.length));
          const oasisMult = hasOasisEstetikSet(current.ornaments) ? 1 + OASIS_ESTETIK_BONUS_RATE : 1;
          current.cash += Math.round(GAZEBO_DAILY_TIP * ratio * oasisMult);
        }
      }

      // ── Marketing ads & applicant arrivals ─────────────────
      const ads = current.activeAds ?? [];
      const hasNeon = current.ornaments.some(o => o.id === 'papanNeon' && o.built);
      if (ads.length > 0) {
        const totalChance = Math.min(
          0.95,
          ads.reduce((sum, ad) => sum + (AD_CHANNELS[ad.id]?.arrivalChancePerDay ?? 0), 0) +
            (hasNeon ? 0.2 : 0),
        );
        if ((current.tenantQueue?.length ?? 0) < 6 && Math.random() < totalChance) {
          current.tenantQueue = [...(current.tenantQueue ?? []), makeApplicant(current.reputation)];
        }
        current.activeAds = ads
          .map(ad => ({ ...ad, daysRemaining: ad.daysRemaining - 1 }))
          .filter(ad => ad.daysRemaining > 0);
      } else {
        const naturalChance = 0.08 + current.reputation / 1000 + (hasNeon ? 0.2 : 0);
        if ((current.tenantQueue?.length ?? 0) < 3 && Math.random() < naturalChance) {
          current.tenantQueue = [...(current.tenantQueue ?? []), makeApplicant(current.reputation)];
        }
      }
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
      timeSpeed, lastTickTimestamp, unlockedFloors, landParcels, rooms,
      facilities, specialBuildings, ornaments,
      investments, loans, activeEvent, eventLog, lastMonthSummary,
      activeAds, tenantQueue, settings,
    } = s;
    return {
      schemaVersion, cash, reputation, totalGameDays, currentDay, currentMonth,
      timeSpeed, lastTickTimestamp, unlockedFloors, landParcels, rooms,
      facilities, specialBuildings, ornaments,
      investments, loans, activeEvent, eventLog, lastMonthSummary,
      activeAds, tenantQueue, settings,
    };
  },

  resetGame: () => set({ ...createInitialState(), lastTickTimestamp: Date.now() } as Partial<GameStore>),

  // ── Settings ──────────────────────────────────────────────────
  toggleDevMode: () => set(s => ({ settings: { ...s.settings, devModeEnabled: !s.settings.devModeEnabled } })),
  toggleSound: () => set(s => ({ settings: { ...s.settings, soundEnabled: !s.settings.soundEnabled } })),

  // ── Room & Tenant Management ──────────────────────────────────
  upgradeFurniture: (roomId, slot) => {
    const state = get();
    const room = state.rooms.find(r => r.id === roomId);
    if (!room) return false;
    const furn = room.furniture.find(f => f.slot === slot);
    if (!furn || furn.level >= 7) return false;

    const cost = FURNITURE_CATALOG[slot].upgradeCosts[furn.level];
    if (typeof cost !== 'number' || state.cash < cost) return false;

    const nextLevel = furn.level + 1;
    set(s => ({
      cash: s.cash - cost,
      rooms: s.rooms.map(r =>
        r.id === roomId
          ? {
              ...r,
              furniture: r.furniture.map(f =>
                f.slot === slot ? { ...f, level: nextLevel } : f,
              ),
            }
          : r,
      ),
      eventLog: [
        {
          day: s.totalGameDays,
          message: `🛋️ ${FURNITURE_CATALOG[slot].label} di kamar Lt.${room.floor} naik ke Lv.${nextLevel} (-Rp ${cost.toLocaleString('id-ID')})`,
          type: 'expense',
        },
        ...s.eventLog.slice(0, 99),
      ],
    }));
    playBuildSound();
    return true;
  },

  setRoomRentMultiplier: (roomId, multiplier) => {
    const clamped = Math.round(Math.max(0.8, Math.min(1.0, multiplier)) * 100) / 100;
    set(s => ({
      rooms: s.rooms.map(r =>
        r.id === roomId ? { ...r, customRentMultiplier: clamped } : r,
      ),
    }));
  },

  repairRoom: (roomId) => {
    const state = get();
    const room = state.rooms.find(r => r.id === roomId);
    if (!room) return false;
    const missing = Math.max(0, 100 - room.condition);
    if (missing <= 0) return false;

    const cost = missing * ROOM_REPAIR_COST_PER_POINT;
    if (state.cash < cost) return false;

    set(s => ({
      cash: s.cash - cost,
      rooms: s.rooms.map(r =>
        r.id === roomId ? { ...r, condition: 100 } : r,
      ),
      eventLog: [
        {
          day: s.totalGameDays,
          message: `🛠️ Perawatan kamar Lt.${room.floor} selesai (Kondisi 100%, -Rp ${cost.toLocaleString('id-ID')})`,
          type: 'expense',
        },
        ...s.eventLog.slice(0, 99),
      ],
    }));
    playBuildSound();
    return true;
  },

  chatTenant: (roomId) => {
    const state = get();
    const room = state.rooms.find(r => r.id === roomId);
    if (!room || room.tenants.length === 0) return;

    set(s => ({
      rooms: s.rooms.map(r =>
        r.id === roomId
          ? {
              ...r,
              tenants: r.tenants.map(t => ({
                ...t,
                satisfaction: Math.min(100, t.satisfaction + 5),
              })),
            }
          : r,
      ),
      eventLog: [
        {
          day: s.totalGameDays,
          message: `💬 Mengobrol ramah dengan penghuni kamar Lt.${room.floor} (Kepuasan +5).`,
          type: 'info',
        },
        ...s.eventLog.slice(0, 99),
      ],
    }));
  },

  warnTenant: (roomId) => {
    const state = get();
    const room = state.rooms.find(r => r.id === roomId);
    if (!room || room.tenants.length === 0) return;

    set(s => ({
      rooms: s.rooms.map(r =>
        r.id === roomId
          ? {
              ...r,
              tenants: r.tenants.map(t => ({
                ...t,
                satisfaction: Math.max(0, t.satisfaction - 5),
              })),
            }
          : r,
      ),
      eventLog: [
        {
          day: s.totalGameDays,
          message: `⚠️ Memberi teguran ke penghuni kamar Lt.${room.floor}.`,
          type: 'warning',
        },
        ...s.eventLog.slice(0, 99),
      ],
    }));
  },

  evictTenant: (roomId) => {
    const state = get();
    const room = state.rooms.find(r => r.id === roomId);
    if (!room || room.tenants.length === 0) return;

    const names = room.tenants.map(t => t.name).join(' & ');
    set(s => ({
      reputation: Math.max(0, s.reputation - 2),
      rooms: s.rooms.map(r =>
        r.id === roomId ? { ...r, tenants: [] } : r,
      ),
      eventLog: [
        {
          day: s.totalGameDays,
          message: `🚪 Penghuni (${names}) keluar dari kamar Lt.${room.floor} (Reputasi -2).`,
          type: 'warning',
        },
        ...s.eventLog.slice(0, 99),
      ],
    }));
  },

  moveTenant: (fromRoomId, toRoomId) => {
    const state = get();
    const source = state.rooms.find(r => r.id === fromRoomId);
    if (!source || source.tenants.length === 0) return false;

    const target = toRoomId
      ? state.rooms.find(r => r.id === toRoomId && r.tenants.length === 0)
      : state.rooms.find(r => r.id !== fromRoomId && r.tenants.length === 0);

    if (!target) return false;

    const movingTenants = source.tenants;
    set(s => ({
      rooms: s.rooms.map(r => {
        if (r.id === fromRoomId) return { ...r, tenants: [] };
        if (r.id === target.id) return { ...r, tenants: movingTenants };
        return r;
      }),
      eventLog: [
        {
          day: s.totalGameDays,
          message: `📦 Penghuni dipindahkan dari Lt.${source.floor} ke kamar kosong Lt.${target.floor}.`,
          type: 'info',
        },
        ...s.eventLog.slice(0, 99),
      ],
    }));
    playBuildSound();
    return true;
  },

  // ── Build, Marketing & Finance ────────────────────────────────
  buyLandParcel: (parcelId) => {
    const state = get();
    const parcel = state.landParcels.find(p => p.id === parcelId);
    if (!parcel || parcel.owned || state.cash < parcel.purchasePrice) return false;

    set(s => ({
      cash: s.cash - parcel.purchasePrice,
      landParcels: s.landParcels.map(p =>
        p.id === parcelId ? { ...p, owned: true } : p,
      ),
      eventLog: [
        {
          day: s.totalGameDays,
          message: `🗺️ Membeli ${LAND_CATALOG[parcelId].label} (-Rp ${parcel.purchasePrice.toLocaleString('id-ID')})`,
          type: 'expense',
        },
        ...s.eventLog.slice(0, 99),
      ],
    }));
    playBuildSound();
    return true;
  },

  buildBusinessOnParcel: (parcelId, businessId) => {
    const state = get();
    const parcel = state.landParcels.find(p => p.id === parcelId);
    const biz = BUSINESS_CATALOG[businessId];
    if (!parcel || !parcel.owned || parcel.builtBusiness !== null || !biz) return false;
    if (state.cash < biz.buildCost) return false;

    set(s => ({
      cash: s.cash - biz.buildCost,
      landParcels: s.landParcels.map(p =>
        p.id === parcelId ? { ...p, builtBusiness: businessId } : p,
      ),
      eventLog: [
        {
          day: s.totalGameDays,
          message: `🏪 Membuka ${biz.label} di ${LAND_CATALOG[parcelId].label} (-Rp ${biz.buildCost.toLocaleString('id-ID')})`,
          type: 'expense',
        },
        ...s.eventLog.slice(0, 99),
      ],
    }));
    playBuildSound();
    return true;
  },

  unlockFloor: (buildingId) => {
    const state = get();
    const currentUnlocked = state.unlockedFloors[buildingId] ?? 0;
    const maxFloors = MAX_FLOORS_BY_BUILDING[buildingId];
    if (currentUnlocked >= maxFloors) return false;

    if (
      buildingId === 'blok_b' &&
      currentUnlocked === 0 &&
      (state.unlockedFloors.blok_a ?? 1) < BLOK_B_REQUIRED_BLOK_A_FLOOR
    ) {
      return false;
    }

    const nextFloor = currentUnlocked + 1;
    const spec = getFloorUnlockSpec(buildingId, nextFloor);
    const ownerLevel = computeOwnerLevel(
      state.rooms.length,
      state.facilities.filter(f => f.built).length,
      state.reputation,
    );
    if (ownerLevel < spec.requiredLevel || state.cash < spec.cost) return false;

    const bLabel = buildingId === 'blok_a' ? 'Blok A' : 'Blok B';
    set(s => ({
      cash: s.cash - spec.cost,
      unlockedFloors: { ...s.unlockedFloors, [buildingId]: nextFloor },
      eventLog: [
        {
          day: s.totalGameDays,
          message: `🏢 Membuka Lantai ${nextFloor} di ${bLabel} (-Rp ${spec.cost.toLocaleString('id-ID')})`,
          type: 'expense',
        },
        ...s.eventLog.slice(0, 99),
      ],
    }));
    playBuildSound();
    return true;
  },

  buildRoom: (buildingId, floor, type) => {
    const state = get();
    const unlocked = state.unlockedFloors[buildingId] ?? 0;
    if (floor < 1 || floor > unlocked) return false;

    const roomsInFloor = state.rooms.filter(
      r => r.buildingId === buildingId && r.floor === floor,
    );
    if (roomsInFloor.length >= MAX_ROOMS_PER_FLOOR) return false;

    const cost = ROOM_CATALOG[type].buildCost;
    if (state.cash < cost) return false;

    const newRoom: Room = {
      id: `room-${uid()}`,
      buildingId,
      floor,
      type,
      condition: 100,
      customRentMultiplier: 1.0,
      furniture: makeDefaultFurniture(),
      tenants: [],
      buildCost: cost,
    };

    const bLabel = buildingId === 'blok_a' ? 'Blok A' : 'Blok B';
    set(s => ({
      cash: s.cash - cost,
      rooms: [...s.rooms, newRoom],
      eventLog: [
        {
          day: s.totalGameDays,
          message: `🏗️ Membangun kamar ${ROOM_CATALOG[type].label} di ${bLabel} Lt.${floor} (-Rp ${cost.toLocaleString('id-ID')})`,
          type: 'expense',
        },
        ...s.eventLog.slice(0, 99),
      ],
    }));
    playBuildSound();
    return true;
  },

  buildSpecialBuilding: (id) => {
    const state = get();
    const sb = state.specialBuildings.find(b => b.id === id);
    const cat = SPECIAL_BUILDING_CATALOG[id];
    if (!sb || sb.built || !cat || state.cash < sb.buildCost) return false;

    const ownerLevel = computeOwnerLevel(
      state.rooms.length,
      state.facilities.filter(f => f.built).length,
      state.reputation,
    );
    if (ownerLevel < cat.requiredLevel) return false;
    if (cat.requiredBlokAFloor && (state.unlockedFloors.blok_a ?? 1) < cat.requiredBlokAFloor) {
      return false;
    }

    set(s => ({
      cash: s.cash - sb.buildCost,
      reputation: Math.min(100, s.reputation + sb.reputationBonus),
      specialBuildings: s.specialBuildings.map(b =>
        b.id === id ? { ...b, built: true } : b,
      ),
      eventLog: [
        {
          day: s.totalGameDays,
          message: `🏛️ Membangun ${cat.label} (+Reputasi ${sb.reputationBonus}, -Rp ${sb.buildCost.toLocaleString('id-ID')})`,
          type: 'expense',
        },
        ...s.eventLog.slice(0, 99),
      ],
    }));
    playBuildSound();
    return true;
  },

  buildFacility: (facilityId) => {
    const state = get();
    const fac = state.facilities.find(f => f.id === facilityId);
    if (!fac || fac.built || state.cash < fac.buildCost) return false;
    if (fac.requiresLand) {
      const hasLand = state.landParcels.some(p => p.id === fac.requiresLand && p.owned);
      if (!hasLand) return false;
    }

    set(s => ({
      cash: s.cash - fac.buildCost,
      facilities: s.facilities.map(f =>
        f.id === facilityId ? { ...f, built: true } : f,
      ),
      eventLog: [
        {
          day: s.totalGameDays,
          message: `🏢 Membangun ${FACILITY_CATALOG[facilityId].label} (-Rp ${fac.buildCost.toLocaleString('id-ID')})`,
          type: 'expense',
        },
        ...s.eventLog.slice(0, 99),
      ],
    }));
    playBuildSound();
    return true;
  },

  buildOrnament: (ornamentId) => {
    const state = get();
    const orn = state.ornaments.find(o => o.id === ornamentId);
    if (!orn || orn.built || state.cash < orn.buildCost) return false;

    set(s => ({
      cash: s.cash - orn.buildCost,
      reputation: Math.min(100, s.reputation + orn.reputationBonus),
      ornaments: s.ornaments.map(o =>
        o.id === ornamentId ? { ...o, built: true } : o,
      ),
      eventLog: [
        {
          day: s.totalGameDays,
          message: `✨ Memasang ${ORNAMENT_CATALOG[ornamentId].label} (Reputasi +${orn.reputationBonus}, -Rp ${orn.buildCost.toLocaleString('id-ID')})`,
          type: 'expense',
        },
        ...s.eventLog.slice(0, 99),
      ],
    }));
    playBuildSound();
    return true;
  },

  activateAd: (adId) => {
    const state = get();
    const adInfo = AD_CHANNELS[adId];
    if (!adInfo || state.cash < adInfo.cost) return false;

    const existing = state.activeAds.find(a => a.id === adId);
    const updatedAds = existing
      ? state.activeAds.map(a =>
          a.id === adId ? { ...a, daysRemaining: a.daysRemaining + adInfo.durationDays } : a,
        )
      : [...state.activeAds, { id: adId, daysRemaining: adInfo.durationDays }];

    const extraApplicants =
      state.tenantQueue.length < 6 ? [makeApplicant(state.reputation)] : [];

    set(s => ({
      cash: s.cash - adInfo.cost,
      activeAds: updatedAds,
      tenantQueue: [...s.tenantQueue, ...extraApplicants],
      eventLog: [
        {
          day: s.totalGameDays,
          message: `📣 Mengaktifkan iklan ${adInfo.label} (${adInfo.durationDays} hari, -Rp ${adInfo.cost.toLocaleString('id-ID')})`,
          type: 'expense',
        },
        ...s.eventLog.slice(0, 99),
      ],
    }));
    playBuildSound();
    return true;
  },

  assignApplicantToRoom: (applicantId, roomId) => {
    const state = get();
    const applicant = state.tenantQueue.find(a => a.id === applicantId);
    const room = state.rooms.find(r => r.id === roomId);
    if (!applicant || !room || room.tenants.length > 0) return false;

    set(s => ({
      tenantQueue: s.tenantQueue.filter(a => a.id !== applicantId),
      rooms: s.rooms.map(r =>
        r.id === roomId
          ? {
              ...r,
              tenants: [
                {
                  id: `ten-${uid()}`,
                  name: applicant.name,
                  satisfaction: 75,
                  isCouple: applicant.isCouple,
                },
              ],
            }
          : r,
      ),
      eventLog: [
        {
          day: s.totalGameDays,
          message: `🔑 ${applicant.name} resmi masuk ke kamar ${ROOM_CATALOG[room.type].label} Lt.${room.floor}.`,
          type: 'income',
        },
        ...s.eventLog.slice(0, 99),
      ],
    }));
    playBuildSound();
    return true;
  },

  takeLoan: (principal, months) => {
    if (principal <= 0 || months <= 0) return false;
    const totalPayable = Math.round(principal * (1 + 0.01 * months));
    const monthlyPayment = Math.round(totalPayable / months);

    set(s => ({
      cash: s.cash + principal,
      loans: [
        ...s.loans,
        {
          id: `loan-${uid()}`,
          principal,
          remainingBalance: totalPayable,
          monthlyPayment,
          monthsRemaining: months,
        },
      ],
      eventLog: [
        {
          day: s.totalGameDays,
          message: `🏦 Pinjaman cair +Rp ${principal.toLocaleString('id-ID')} (${months}x cicilan Rp ${monthlyPayment.toLocaleString('id-ID')}/bln)`,
          type: 'income',
        },
        ...s.eventLog.slice(0, 99),
      ],
    }));
    playBuildSound();
    return true;
  },

  repayLoan: (loanId) => {
    const state = get();
    const loan = state.loans.find(l => l.id === loanId);
    if (!loan || state.cash < loan.remainingBalance) return false;

    set(s => ({
      cash: s.cash - loan.remainingBalance,
      loans: s.loans.filter(l => l.id !== loanId),
      eventLog: [
        {
          day: s.totalGameDays,
          message: `✅ Pinjaman dilunasi (-Rp ${loan.remainingBalance.toLocaleString('id-ID')})`,
          type: 'expense',
        },
        ...s.eventLog.slice(0, 99),
      ],
    }));
    playBuildSound();
    return true;
  },

  // ── Investments ───────────────────────────────────────────────
  buyInvestment: (id, units) => {
    if (units <= 0) return false;
    const state = get();
    const inv = state.investments.find(i => i.id === id);
    const cat = INVESTMENT_CATALOG.find(c => c.id === id);
    if (!inv || !cat) return false;

    const subtotal = units * inv.currentPrice;
    const fee = Math.round(subtotal * cat.buyFeeRate);
    const totalCost = subtotal + fee;
    if (state.cash < totalCost) return false;

    set(s => ({
      cash: s.cash - totalCost,
      investments: s.investments.map(i =>
        i.id === id ? { ...i, unitsOwned: i.unitsOwned + units } : i,
      ),
      eventLog: [
        {
          day: s.totalGameDays,
          message: `📈 Beli ${units.toLocaleString('id-ID')} unit ${cat.label} (-Rp ${totalCost.toLocaleString('id-ID')})`,
          type: 'expense',
        },
        ...s.eventLog.slice(0, 99),
      ],
    }));
    playBuildSound();
    return true;
  },

  sellInvestment: (id, units) => {
    if (units <= 0) return false;
    const state = get();
    const inv = state.investments.find(i => i.id === id);
    const cat = INVESTMENT_CATALOG.find(c => c.id === id);
    if (!inv || !cat || inv.unitsOwned < units) return false;

    const proceeds = Math.round(units * inv.currentPrice);
    set(s => ({
      cash: s.cash + proceeds,
      investments: s.investments.map(i =>
        i.id === id ? { ...i, unitsOwned: i.unitsOwned - units } : i,
      ),
      eventLog: [
        {
          day: s.totalGameDays,
          message: `💰 Jual ${units.toLocaleString('id-ID')} unit ${cat.label} (+Rp ${proceeds.toLocaleString('id-ID')})`,
          type: 'income',
        },
        ...s.eventLog.slice(0, 99),
      ],
    }));
    playBuildSound();
    return true;
  },

  // ── Dev / Admin ───────────────────────────────────────────────
  devInjectCash: (amount) => {
    if (!Number.isFinite(amount) || amount === 0) return;
    set(s => ({
      cash: s.cash + amount,
      eventLog: [
        {
          day: s.totalGameDays,
          message: `🛠️ [DEV] Suntik kas ${amount >= 0 ? '+' : ''}Rp ${amount.toLocaleString('id-ID')}`,
          type: 'info',
        },
        ...s.eventLog.slice(0, 99),
      ],
    }));
  },

  devSkipDays: (days) => {
    if (days <= 0) return;
    let current = { ...get() } as GameState;
    for (let i = 0; i < days; i++) {
      current.totalGameDays += 1;
      current.currentDay += 1;
      if (current.totalGameDays > 0 && current.totalGameDays % 30 === 0) {
        current = performMonthClose(current);
        current.currentMonth += 1;
        current.currentDay = 1;
      }
      current.investments = current.investments.map(inv => {
        const cat = INVESTMENT_CATALOG.find(c => c.id === inv.id);
        if (!cat) return inv;
        const change = cat.drift + cat.volatility * (Math.random() * 2 - 1);
        const newPrice = Math.max(1, Math.round(inv.currentPrice * (1 + change)));
        return { ...inv, currentPrice: newPrice, history: [...inv.history.slice(1), newPrice] };
      });
    }
    set({ ...current, lastTickTimestamp: Date.now() } as Partial<GameStore>);
  },

  devJumpToMonthEnd: () => {
    const state = get();
    const daysLeft = 30 - (state.totalGameDays % 30);
    get().devSkipDays(daysLeft);
  },

  devMaxAllRoomsAndFacilities: () => {
    set(s => ({
      rooms: s.rooms.map(r => ({
        ...r,
        condition: 100,
        furniture: r.furniture.map(f => ({ ...f, level: 7 })),
      })),
      landParcels: s.landParcels.map(p => ({ ...p, owned: true })),
      facilities: s.facilities.map(f => ({ ...f, built: true })),
      eventLog: [
        {
          day: s.totalGameDays,
          message: '🛠️ [DEV] Semua furnitur kamar Lv.7 & seluruh fasilitas selesai dibangun.',
          type: 'info',
        },
        ...s.eventLog.slice(0, 99),
      ],
    }));
  },

  devTriggerViral: () => {
    set(s => ({
      reputation: Math.min(100, s.reputation + 15),
      eventLog: [
        {
          day: s.totalGameDays,
          message: '🔥 [DEV] Status Kos Viral aktif! Reputasi +15.',
          type: 'event',
        },
        ...s.eventLog.slice(0, 99),
      ],
    }));
  },

  devShiftMarketPrices: (pctDelta) => {
    set(s => ({
      investments: s.investments.map(inv => {
        const newPrice = Math.max(1, Math.round(inv.currentPrice * (1 + pctDelta)));
        return {
          ...inv,
          currentPrice: newPrice,
          history: [...inv.history.slice(1), newPrice],
        };
      }),
      eventLog: [
        {
          day: s.totalGameDays,
          message: `📊 [DEV] Harga pasar investasi digeser ${pctDelta >= 0 ? '+' : ''}${Math.round(pctDelta * 100)}%.`,
          type: 'info',
        },
        ...s.eventLog.slice(0, 99),
      ],
    }));
  },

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
    totalIncome += calcActualRent(
      room,
      state.facilities,
      hasLift,
      state.ornaments,
      state.landParcels,
    );
  }
  for (const fac of state.facilities) {
    if (fac.built) totalIncome += fac.monthlyIncome;
  }
  for (const parcel of state.landParcels) {
    if (parcel.owned && parcel.builtBusiness) {
      totalIncome += BUSINESS_CATALOG[parcel.builtBusiness].monthlyIncome;
    }
  }
  for (const sb of state.specialBuildings ?? []) {
    if (sb.built) totalIncome += sb.monthlyIncome;
  }

  // ── Expenses ─────────────────────────────────────────────────
  let totalExpenses = BASE_MONTHLY_OPEX;
  for (const fac of state.facilities) {
    if (fac.built) totalExpenses += fac.monthlyUpkeep;
  }
  for (const parcel of state.landParcels) {
    if (parcel.owned && parcel.builtBusiness) {
      totalExpenses += BUSINESS_CATALOG[parcel.builtBusiness].monthlyUpkeep;
    }
  }
  // Loan payments
  const updatedLoans = state.loans.map(loan => {
    totalExpenses += loan.monthlyPayment;
    return {
      ...loan,
      remainingBalance: loan.remainingBalance - loan.monthlyPayment,
      monthsRemaining: loan.monthsRemaining - 1,
    };
  }).filter(loan => loan.monthsRemaining > 0 && loan.remainingBalance > 0);

  // ── Room condition decay (-25% with Taman Vertikal) ──────────
  const hasTamanVertikal = state.ornaments.some(o => o.id === 'tamanVertikal' && o.built);
  const decayAmount = hasTamanVertikal
    ? Math.max(1, Math.round(CONDITION_DECAY_PER_MONTH * 0.75))
    : CONDITION_DECAY_PER_MONTH;
  const updatedRooms = state.rooms.map(room => ({
    ...room,
    condition: Math.max(0, room.condition - decayAmount),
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

  if (netProfit > 0) {
    playCoinSound();
  }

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

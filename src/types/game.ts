// ─── GameKos – Master Type Definitions ─────────────────────────────
// schemaVersion tracks save-file format; migrateSaveState() upgrades old saves.

export const CURRENT_SCHEMA_VERSION = 1;

// ── Enums & Literals ────────────────────────────────────────────────
export type RoomType = 'reguler' | 'vip' | 'premium' | 'apartemen';
export type FurnitureSlot = 'kasur' | 'lemari' | 'meja' | 'ac';
export type FacilityId = 'warung' | 'laundry' | 'parkiran' | 'lift' | 'padel';
export type OrnamentId = 'papanNeon' | 'tamanVertikal' | 'gazebo' | 'airMancur';
export type LandParcelId = 'utama' | 'samping' | 'belakang';
export type InvestmentId = 'deposito' | 'reksadana' | 'emas' | 'kavling' | 'saham' | 'kripto';
export type TimeSpeed = 0 | 1 | 2 | 5;
export type AdChannelId = 'brosur' | 'spanduk' | 'aplikasi' | 'sosmed';

export interface ActiveAd {
  id: AdChannelId;
  daysRemaining: number;
}

export interface TenantApplicant {
  id: string;
  name: string;
  isCouple: boolean;
  budget: number;
  preferredType: RoomType;
}

// ── Land ────────────────────────────────────────────────────────────
export interface LandParcel {
  id: LandParcelId;
  owned: boolean;
  purchasePrice: number;
}

// ── Furniture ───────────────────────────────────────────────────────
export interface Furniture {
  slot: FurnitureSlot;
  level: number; // 0 = not purchased, 1–7
}

// ── Tenant ──────────────────────────────────────────────────────────
export interface Tenant {
  id: string;
  name: string;
  satisfaction: number; // 0–100
  isCouple: boolean;    // true = occupies one "couple slot"
}

// ── Room ────────────────────────────────────────────────────────────
export interface Room {
  id: string;
  floor: number;        // 1–5
  type: RoomType;
  condition: number;    // 0–100
  customRentMultiplier: number; // 0.8–1.0
  furniture: Furniture[];       // exactly 4 slots
  tenants: Tenant[];            // 0, 1, or 2
  buildCost: number;
}

// ── Facility ────────────────────────────────────────────────────────
export interface Facility {
  id: FacilityId;
  built: boolean;
  level: number;
  buildCost: number;
  monthlyUpkeep: number;
  monthlyIncome: number;
  facilityBonusRate: number; // lift adds global bonus
  requiresLand?: LandParcelId;
}

// ── Ornament ────────────────────────────────────────────────────────
export interface Ornament {
  id: OrnamentId;
  built: boolean;
  buildCost: number;
  reputationBonus: number;
  assetValue: number; // counts toward net worth, no monthly upkeep
}

// ── Investment ──────────────────────────────────────────────────────
export interface InvestmentHolding {
  id: InvestmentId;
  unitsOwned: number;
  currentPrice: number;
  day1ReferencePrice: number;
  history: number[]; // last 30 price points
}

// ── Investment Catalog Entry ────────────────────────────────────────
export interface InvestmentCatalogEntry {
  id: InvestmentId;
  label: string;
  initialPrice: number;
  volatility: number;  // σ per day
  drift: number;       // μ per day
  buyFeeRate: number;  // e.g. 0.01 = 1 %
}

// ── Loan ────────────────────────────────────────────────────────────
export interface Loan {
  id: string;
  principal: number;
  remainingBalance: number;
  monthlyPayment: number;
  monthsRemaining: number;
}

// ── Random Event ────────────────────────────────────────────────────
export interface EventOption {
  label: string;
  effect: (state: GameState) => Partial<GameState>;
  isSafeDefault?: boolean;
}

export interface RandomEvent {
  id: string;
  title: string;
  description: string;
  options?: EventOption[]; // undefined = auto-resolved informational event
}

export interface ActiveEvent {
  event: RandomEvent;
  resolvedOptionIndex?: number;
  autoResolved?: boolean;
  autoResolvedLabel?: string;
}

// ── Monthly Summary ─────────────────────────────────────────────────
export interface MonthlySummary {
  month: number;
  totalIncome: number;
  totalExpenses: number;
  netProfit: number;
  occupancyRate: number;
  reputation: number;
}

// ── Settings ────────────────────────────────────────────────────────
export interface GameSettings {
  devModeEnabled: boolean;
  soundEnabled: boolean;
}

// ── Log Entry ───────────────────────────────────────────────────────
export interface LogEntry {
  day: number;
  message: string;
  type: 'info' | 'income' | 'expense' | 'event' | 'warning';
}

// ══════════════════════════════════════════════════════════════════════
//  MASTER GAME STATE
// ══════════════════════════════════════════════════════════════════════
export interface GameState {
  schemaVersion: number;

  // ── Core Economy ────────────────────────────────────────────────
  cash: number;
  reputation: number;         // 0–100
  totalGameDays: number;      // monotonic day counter (Month = floor(d/30)+1)
  currentDay: number;         // 1-based day within current month (1–30)
  currentMonth: number;       // 1-based month counter

  // ── Time ────────────────────────────────────────────────────────
  timeSpeed: TimeSpeed;
  lastTickTimestamp: number;   // Date.now() at last processed tick

  // ── Property Layers ────────────────────────────────────────────
  landParcels: LandParcel[];
  rooms: Room[];
  facilities: Facility[];
  ornaments: Ornament[];

  // ── Investments ────────────────────────────────────────────────
  investments: InvestmentHolding[];

  // ── Loans ──────────────────────────────────────────────────────
  loans: Loan[];

  // ── Events ─────────────────────────────────────────────────────
  activeEvent: ActiveEvent | null;
  eventLog: LogEntry[];

  // ── Monthly Report ─────────────────────────────────────────────
  lastMonthSummary: MonthlySummary | null;

  // ── Marketing & Tenant Queue ──────────────────────────────────
  activeAds: ActiveAd[];
  tenantQueue: TenantApplicant[];

  // ── Settings ───────────────────────────────────────────────────
  settings: GameSettings;
}

// ══════════════════════════════════════════════════════════════════════
//  SAVE MIGRATION
// ══════════════════════════════════════════════════════════════════════
export function migrateSaveState(raw: Record<string, unknown>): GameState {
  let data = { ...raw } as Record<string, unknown>;
  const version = (data.schemaVersion as number) ?? 0;

  // ── v0 → v1 ─────────────────────────────────────────────────────
  if (version < 1) {
    // Future migrations go here. For now simply stamp version 1.
    data.schemaVersion = 1;
    // Ensure new fields exist with safe defaults
    if (!data.settings) {
      data.settings = { devModeEnabled: false, soundEnabled: false };
    }
    if (!data.investments) data.investments = [];
    if (!data.loans) data.loans = [];
    if (!data.eventLog) data.eventLog = [];
    if (!data.lastMonthSummary) data.lastMonthSummary = null;
    if (!data.landParcels) data.landParcels = [];
    if (!data.ornaments) data.ornaments = [];
  }

  if (!data.activeAds) data.activeAds = [];
  if (!data.tenantQueue) data.tenantQueue = [];

  // Add future `if (version < 2) { … }` blocks here.

  return data as unknown as GameState;
}

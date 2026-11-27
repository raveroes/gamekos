// ─── GameKos – Master Type Definitions (v1.1.0) ────────────────────
// schemaVersion tracks save-file format; migrateSaveState() upgrades old saves.

export const CURRENT_SCHEMA_VERSION = 2;

// ── Enums & Literals ────────────────────────────────────────────────
export type BuildingId = 'blok_a' | 'blok_b';
export type RoomType = 'reguler' | 'vip' | 'premium' | 'apartemen';
export type FurnitureSlot = 'kasur' | 'lemari' | 'meja' | 'ac';
export type FacilityId = 'warung' | 'laundry' | 'parkiran' | 'lift' | 'padel';
export type OrnamentId = 'papanNeon' | 'tamanVertikal' | 'gazebo' | 'airMancur';
export type LandParcelId =
  | 'tanah_ujung_kiri'
  | 'tanah_parkiran'
  | 'tanah_perempatan'
  | 'tanah_tepi_danau'
  | 'tanah_blok_timur'
  | 'tanah_sudut_kota';
export type BusinessId =
  | 'warmindo'
  | 'laundry_kiloan'
  | 'padel'
  | 'mahjong'
  | 'kolam_renang'
  | 'parkir_pos'
  | 'minimarket'
  | 'rumah_makan';
export type SpecialBuildingId =
  | 'spbu'
  | 'sky_pool_bar'
  | 'bioskop_foodcourt'
  | 'cottage_1'
  | 'cottage_2'
  | 'cottage_3'
  | 'cottage_4';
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

// ── Land & Commercial Business ──────────────────────────────────────
export interface LandParcel {
  id: LandParcelId;
  owned: boolean;
  purchasePrice: number;
  builtBusiness: BusinessId | null;
}

// ── Special Buildings ───────────────────────────────────────────────
export interface SpecialBuilding {
  id: SpecialBuildingId;
  built: boolean;
  buildCost: number;
  monthlyIncome: number;
  reputationBonus: number;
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
  buildingId: BuildingId;
  floor: number;        // 1–8 (blok_a), 1–6 (blok_b)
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
  unlockedFloors: Record<BuildingId, number>;
  landParcels: LandParcel[];
  rooms: Room[];
  facilities: Facility[];
  specialBuildings: SpecialBuilding[];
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
const DEFAULT_PARCELS_V2: LandParcel[] = [
  { id: 'tanah_ujung_kiri', owned: false, purchasePrice: 35_000_000, builtBusiness: null },
  { id: 'tanah_parkiran', owned: false, purchasePrice: 45_000_000, builtBusiness: null },
  { id: 'tanah_perempatan', owned: false, purchasePrice: 60_000_000, builtBusiness: null },
  { id: 'tanah_tepi_danau', owned: false, purchasePrice: 80_000_000, builtBusiness: null },
  { id: 'tanah_blok_timur', owned: false, purchasePrice: 95_000_000, builtBusiness: null },
  { id: 'tanah_sudut_kota', owned: false, purchasePrice: 120_000_000, builtBusiness: null },
];

const DEFAULT_SPECIAL_BUILDINGS_V2: SpecialBuilding[] = [
  { id: 'spbu', built: false, buildCost: 900_000_000, monthlyIncome: 55_000_000, reputationBonus: 8 },
  { id: 'sky_pool_bar', built: false, buildCost: 700_000_000, monthlyIncome: 42_000_000, reputationBonus: 10 },
  { id: 'bioskop_foodcourt', built: false, buildCost: 1_200_000_000, monthlyIncome: 75_000_000, reputationBonus: 12 },
  { id: 'cottage_1', built: false, buildCost: 350_000_000, monthlyIncome: 22_000_000, reputationBonus: 4 },
  { id: 'cottage_2', built: false, buildCost: 350_000_000, monthlyIncome: 22_000_000, reputationBonus: 4 },
  { id: 'cottage_3', built: false, buildCost: 350_000_000, monthlyIncome: 22_000_000, reputationBonus: 4 },
  { id: 'cottage_4', built: false, buildCost: 350_000_000, monthlyIncome: 22_000_000, reputationBonus: 4 },
];

export function migrateSaveState(raw: Record<string, unknown>): GameState {
  const data = { ...raw } as Record<string, unknown>;
  const version = (data.schemaVersion as number) ?? 0;

  // ── v0 → v1 ─────────────────────────────────────────────────────
  if (version < 1) {
    data.schemaVersion = 1;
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

  // ── v1 → v2 (v1.1.0 Multi-Building, 4 Rooms/Floor, 6 Parcels, Special Buildings) ─
  if (version < 2) {
    data.schemaVersion = 2;

    // Normalize rooms: assign buildingId and enforce max 4 rooms per floor
    const rawRooms = Array.isArray(data.rooms) ? (data.rooms as Room[]) : [];
    const normalizedRooms: Room[] = [];
    const counts = new Map<string, number>();

    for (const r of rawRooms) {
      let bId: BuildingId = r.buildingId ?? 'blok_a';
      let fl = Math.max(1, r.floor || 1);

      while ((counts.get(`${bId}:${fl}`) ?? 0) >= 4) {
        if (bId === 'blok_a' && fl < 8) {
          fl += 1;
        } else if (bId === 'blok_a') {
          bId = 'blok_b';
          fl = 1;
        } else if (fl < 6) {
          fl += 1;
        } else {
          break;
        }
      }

      const key = `${bId}:${fl}`;
      counts.set(key, (counts.get(key) ?? 0) + 1);
      normalizedRooms.push({ ...r, buildingId: bId, floor: fl });
    }
    data.rooms = normalizedRooms;

    const maxA = Math.max(1, ...normalizedRooms.filter(r => r.buildingId === 'blok_a').map(r => r.floor));
    const maxB = Math.max(0, ...normalizedRooms.filter(r => r.buildingId === 'blok_b').map(r => r.floor));
    data.unlockedFloors = (data.unlockedFloors as Record<BuildingId, number>) ?? {
      blok_a: maxA,
      blok_b: maxB,
    };

    // Migrate old landParcels to 6 v1.1.0 parcels
    const oldParcels = Array.isArray(data.landParcels)
      ? (data.landParcels as Array<{ id: string; owned?: boolean; builtBusiness?: BusinessId | null }>)
      : [];
    const hasNewIds = oldParcels.some(p => p.id === 'tanah_ujung_kiri');
    if (!hasNewIds) {
      const ownedSamping = oldParcels.some(p => p.id === 'samping' && p.owned);
      const ownedBelakang = oldParcels.some(p => p.id === 'belakang' && p.owned);
      data.landParcels = DEFAULT_PARCELS_V2.map(p => ({
        ...p,
        owned:
          (p.id === 'tanah_parkiran' && ownedSamping) ||
          (p.id === 'tanah_blok_timur' && ownedBelakang),
      }));
    }

    if (!Array.isArray(data.specialBuildings)) {
      data.specialBuildings = DEFAULT_SPECIAL_BUILDINGS_V2.map(sb => ({ ...sb }));
    }

    // Update ornament reputation bonuses to v1.1.0 values
    if (Array.isArray(data.ornaments)) {
      const repMap: Record<OrnamentId, number> = {
        papanNeon: 5,
        tamanVertikal: 6,
        gazebo: 8,
        airMancur: 10,
      };
      data.ornaments = (data.ornaments as Ornament[]).map(o => ({
        ...o,
        reputationBonus: repMap[o.id] ?? o.reputationBonus,
      }));
    }
  }

  if (!data.activeAds) data.activeAds = [];
  if (!data.tenantQueue) data.tenantQueue = [];

  return data as unknown as GameState;
}

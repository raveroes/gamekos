// ─── GameKos – Master Catalog & Configuration ─────────────────────
import type {
  RoomType, FurnitureSlot, FacilityId, OrnamentId,
  LandParcelId, InvestmentCatalogEntry, RandomEvent, GameState,
} from '../types/game';

// ══════════════════════════════════════════════════════════════════════
//  ROOM BASE RENT & BUILD COST
// ══════════════════════════════════════════════════════════════════════
export const ROOM_CATALOG: Record<RoomType, {
  label: string;
  baseRent: number;
  buildCost: number;
  highFloorPenaltyPerFloor: number; // applied if no lift
}> = {
  reguler:   { label: 'Reguler',   baseRent: 800_000,   buildCost: 5_000_000,   highFloorPenaltyPerFloor: 50_000 },
  vip:       { label: 'VIP',       baseRent: 1_500_000, buildCost: 12_000_000,  highFloorPenaltyPerFloor: 75_000 },
  premium:   { label: 'Premium',   baseRent: 2_500_000, buildCost: 22_000_000,  highFloorPenaltyPerFloor: 100_000 },
  apartemen: { label: 'Apartemen', baseRent: 4_000_000, buildCost: 40_000_000,  highFloorPenaltyPerFloor: 150_000 },
};

// ══════════════════════════════════════════════════════════════════════
//  FURNITURE UPGRADE COSTS & RENT BONUS PER LEVEL
// ══════════════════════════════════════════════════════════════════════
export const FURNITURE_CATALOG: Record<FurnitureSlot, {
  label: string;
  /** Cost to purchase / upgrade to each level (index 0 = buy Lv1, index 6 = upgrade to Lv7) */
  upgradeCosts: number[];
  /** Additional rent per level (cumulative: Lv3 = bonus[0]+bonus[1]+bonus[2]) */
  rentBonusPerLevel: number[];
}> = {
  kasur: {
    label: 'Kasur',
    upgradeCosts:     [200_000, 350_000, 500_000, 750_000, 1_000_000, 1_500_000, 2_000_000],
    rentBonusPerLevel: [50_000,  60_000,  70_000,  80_000,   100_000,   120_000,   150_000],
  },
  lemari: {
    label: 'Lemari',
    upgradeCosts:     [150_000, 250_000, 400_000, 600_000, 850_000, 1_200_000, 1_600_000],
    rentBonusPerLevel: [30_000,  40_000,  50_000,  60_000,   75_000,    90_000,   110_000],
  },
  meja: {
    label: 'Meja',
    upgradeCosts:     [100_000, 200_000, 300_000, 450_000, 650_000, 900_000, 1_200_000],
    rentBonusPerLevel: [20_000,  30_000,  40_000,  50_000,   60_000,   75_000,    90_000],
  },
  ac: {
    label: 'AC',
    upgradeCosts:     [1_000_000, 1_500_000, 2_000_000, 2_800_000, 3_500_000, 4_500_000, 6_000_000],
    rentBonusPerLevel: [100_000,   120_000,   150_000,   180_000,   220_000,   280_000,   350_000],
  },
};

// ══════════════════════════════════════════════════════════════════════
//  FACILITY CATALOG
// ══════════════════════════════════════════════════════════════════════
export const FACILITY_CATALOG: Record<FacilityId, {
  label: string;
  buildCost: number;
  monthlyUpkeep: number;
  monthlyIncome: number;
  facilityBonusRate: number;
  requiresLand?: LandParcelId;
}> = {
  warung:   { label: 'Warung Kos',       buildCost: 8_000_000,  monthlyUpkeep: 500_000,   monthlyIncome: 1_200_000, facilityBonusRate: 0.02 },
  laundry:  { label: 'Laundry Koin',     buildCost: 12_000_000, monthlyUpkeep: 800_000,   monthlyIncome: 1_800_000, facilityBonusRate: 0.03 },
  parkiran: { label: 'Parkiran Motor',    buildCost: 6_000_000,  monthlyUpkeep: 300_000,   monthlyIncome: 900_000,   facilityBonusRate: 0.01 },
  lift:     { label: 'Lift Penumpang',    buildCost: 25_000_000, monthlyUpkeep: 1_500_000, monthlyIncome: 0,         facilityBonusRate: 0.05 },
  padel:    { label: 'Lapangan Padel',    buildCost: 35_000_000, monthlyUpkeep: 2_000_000, monthlyIncome: 3_000_000, facilityBonusRate: 0.04, requiresLand: 'samping' },
};

// ══════════════════════════════════════════════════════════════════════
//  LAND PARCELS
// ══════════════════════════════════════════════════════════════════════
export const LAND_CATALOG: Record<LandParcelId, {
  label: string;
  purchasePrice: number;
}> = {
  utama:    { label: 'Lahan Utama (Awal)', purchasePrice: 0 },        // already owned
  samping:  { label: 'Lahan Samping',       purchasePrice: 50_000_000 },
  belakang: { label: 'Lahan Belakang',      purchasePrice: 75_000_000 },
};

// ══════════════════════════════════════════════════════════════════════
//  ORNAMENT CATALOG
// ══════════════════════════════════════════════════════════════════════
export const ORNAMENT_CATALOG: Record<OrnamentId, {
  label: string;
  buildCost: number;
  reputationBonus: number;
  assetValue: number;
}> = {
  papanNeon:     { label: 'Papan Nama Neon',  buildCost: 3_000_000,  reputationBonus: 3,  assetValue: 3_000_000 },
  tamanVertikal: { label: 'Taman Vertikal',   buildCost: 5_000_000,  reputationBonus: 5,  assetValue: 5_000_000 },
  gazebo:        { label: 'Gazebo',           buildCost: 7_000_000,  reputationBonus: 4,  assetValue: 7_000_000 },
  airMancur:     { label: 'Air Mancur',       buildCost: 10_000_000, reputationBonus: 6,  assetValue: 10_000_000 },
};

// ══════════════════════════════════════════════════════════════════════
//  INVESTMENT CATALOG
// ══════════════════════════════════════════════════════════════════════
export const INVESTMENT_CATALOG: InvestmentCatalogEntry[] = [
  { id: 'deposito',   label: 'Deposito Bank',  initialPrice: 1_000_000, volatility: 0.001,  drift: 0.0002,  buyFeeRate: 0.00 },
  { id: 'reksadana',  label: 'Reksa Dana',     initialPrice: 5_000,     volatility: 0.008,  drift: 0.0004,  buyFeeRate: 0.01 },
  { id: 'emas',       label: 'Emas Batangan',  initialPrice: 1_200_000, volatility: 0.012,  drift: 0.0003,  buyFeeRate: 0.02 },
  { id: 'kavling',    label: 'Tanah Kavling',  initialPrice: 50_000_000,volatility: 0.005,  drift: 0.0005,  buyFeeRate: 0.03 },
  { id: 'saham',      label: 'Saham',          initialPrice: 2_500,     volatility: 0.025,  drift: 0.0005,  buyFeeRate: 0.0015 },
  { id: 'kripto',     label: 'Kripto',         initialPrice: 500_000,   volatility: 0.06,   drift: 0.001,   buyFeeRate: 0.005 },
];

// ══════════════════════════════════════════════════════════════════════
//  RANDOM EVENTS
// ══════════════════════════════════════════════════════════════════════
export const RANDOM_EVENTS: RandomEvent[] = [
  {
    id: 'pipa_bocor',
    title: '💧 Pipa Bocor!',
    description: 'Pipa air di lantai 1 bocor parah. Perbaiki sekarang atau tunggu besok?',
    options: [
      {
        label: 'Panggil tukang sekarang (-Rp 500.000)',
        isSafeDefault: true,
        effect: (s: GameState) => ({ cash: s.cash - 500_000 }),
      },
      {
        label: 'Tunggu besok (-Rp 200.000, Reputasi -5)',
        effect: (s: GameState) => ({ cash: s.cash - 200_000, reputation: Math.max(0, s.reputation - 5) }),
      },
    ],
  },
  {
    id: 'wifi_down',
    title: '📡 WiFi Mati Total',
    description: 'Provider internet gangguan. Upgrade paket atau tunggu pulih?',
    options: [
      {
        label: 'Upgrade paket (-Rp 300.000)',
        isSafeDefault: true,
        effect: (s: GameState) => ({ cash: s.cash - 300_000 }),
      },
      {
        label: 'Tunggu pulih sendiri (Reputasi -3)',
        effect: (s: GameState) => ({ reputation: Math.max(0, s.reputation - 3) }),
      },
    ],
  },
  {
    id: 'penghuni_pesta',
    title: '🎉 Pesta Penghuni',
    description: 'Penghuni lantai 2 mengadakan pesta bising hingga larut malam.',
    options: [
      {
        label: 'Tegur & denda Rp 100.000 (+Rp 100.000)',
        isSafeDefault: true,
        effect: (s: GameState) => ({ cash: s.cash + 100_000 }),
      },
      {
        label: 'Biarkan saja (Reputasi -2)',
        effect: (s: GameState) => ({ reputation: Math.max(0, s.reputation - 2) }),
      },
    ],
  },
  {
    id: 'donasi_rt',
    title: '🏘️ Iuran RT',
    description: 'Ketua RT meminta sumbangan untuk acara 17 Agustus.',
    options: [
      {
        label: 'Sumbang Rp 1.000.000 (Reputasi +5)',
        effect: (s: GameState) => ({ cash: s.cash - 1_000_000, reputation: Math.min(100, s.reputation + 5) }),
      },
      {
        label: 'Sumbang Rp 200.000 (Reputasi +1)',
        isSafeDefault: true,
        effect: (s: GameState) => ({ cash: s.cash - 200_000, reputation: Math.min(100, s.reputation + 1) }),
      },
    ],
  },
  {
    id: 'hujan_deras',
    title: '🌧️ Banjir Kecil',
    description: 'Hujan deras semalaman, halaman terendam. Pompa air atau tunggu surut?',
    options: [
      {
        label: 'Sewa pompa air (-Rp 400.000)',
        isSafeDefault: true,
        effect: (s: GameState) => ({ cash: s.cash - 400_000 }),
      },
      {
        label: 'Tunggu surut (kondisi kamar Lt.1 -10)',
        effect: (s: GameState) => {
          const rooms = s.rooms.map(r =>
            r.floor === 1 ? { ...r, condition: Math.max(0, r.condition - 10) } : r
          );
          return { rooms };
        },
      },
    ],
  },
  {
    id: 'promo_mahasiswa',
    title: '🎓 Musim Mahasiswa Baru',
    description: 'Gelombang mahasiswa baru sedang mencari kos! Reputasi naik sementara.',
    // Informational – no decision needed
  },
  {
    id: 'listrik_naik',
    title: '⚡ Tarif Listrik Naik',
    description: 'PLN menaikkan tarif listrik bulan ini. Biaya operasional +Rp 300.000.',
    options: [
      {
        label: 'Bayar saja (-Rp 300.000)',
        isSafeDefault: true,
        effect: (s: GameState) => ({ cash: s.cash - 300_000 }),
      },
    ],
  },
  {
    id: 'ulasan_viral',
    title: '⭐ Review Viral',
    description: 'Seorang penghuni memposting review positif kos Anda di media sosial!',
    options: [
      {
        label: 'Senang! (Reputasi +8)',
        isSafeDefault: true,
        effect: (s: GameState) => ({ reputation: Math.min(100, s.reputation + 8) }),
      },
    ],
  },
];

// ══════════════════════════════════════════════════════════════════════
//  GAME CONSTANTS
// ══════════════════════════════════════════════════════════════════════
export const BASE_MONTHLY_OPEX = 2_000_000;           // fixed operational cost
export const CONDITION_DECAY_PER_MONTH = 3;            // room condition drops
export const ROOM_REPAIR_COST_PER_POINT = 15_000;      // cost to restore 1 condition point
export const MAX_OFFLINE_MS = 43_200_000;               // 12 hours
export const OFFLINE_MS_PER_DAY = MAX_OFFLINE_MS / 29;  // 12h offline ≈ 29 in-game days
export const EVENT_CHANCE_PER_DAY = 0.08;               // 8 % per day
export const TENANT_COUNT_MULTIPLIER_COUPLE = 1.4;      // couple pays 40 % more

// ── Time speed table (ms per in-game day) ───────────────────────────
export const TIME_SPEED_MS: Record<number, number> = {
  0: Infinity,  // paused
  1: 20_000,
  2: 10_000,
  5: 4_000,
};

// ══════════════════════════════════════════════════════════════════════
//  AD CHANNELS (MARKETING)
// ══════════════════════════════════════════════════════════════════════
export const AD_CHANNELS: Record<import('../types/game').AdChannelId, {
  label: string;
  cost: number;
  durationDays: number;
  arrivalChancePerDay: number;
  description: string;
}> = {
  brosur:   { label: 'Brosur',       cost: 250_000,   durationDays: 10, arrivalChancePerDay: 0.20, description: 'Sebar brosur di sekitar kampus & perkantoran.' },
  spanduk:  { label: 'Spanduk',      cost: 600_000,   durationDays: 15, arrivalChancePerDay: 0.35, description: 'Pasang spanduk strategis di jalan utama.' },
  aplikasi: { label: 'Aplikasi Kos', cost: 1_200_000, durationDays: 20, arrivalChancePerDay: 0.55, description: 'Promosi unggulan di aplikasi pencari kos.' },
  sosmed:   { label: 'Sosmed',       cost: 2_000_000, durationDays: 30, arrivalChancePerDay: 0.80, description: 'Iklan video viral di media sosial.' },
};

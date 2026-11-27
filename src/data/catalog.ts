// ─── GameKos – Master Catalog & Configuration (v1.1.0) ────────────
import type {
  AdChannelId,
  BuildingId,
  BusinessId,
  FacilityId,
  FurnitureSlot,
  GameState,
  InvestmentCatalogEntry,
  LandParcelId,
  OrnamentId,
  RandomEvent,
  RoomType,
  SpecialBuildingId,
} from '../types/game';

export const MAX_ROOMS_PER_FLOOR = 4;
export const MAX_FLOORS_BY_BUILDING: Record<BuildingId, number> = {
  blok_a: 8,
  blok_b: 6,
};
export const BLOK_B_REQUIRED_BLOK_A_FLOOR = 3;

// ══════════════════════════════════════════════════════════════════════
//  FLOOR UNLOCK COSTS & LEVEL REQUIREMENTS
// ══════════════════════════════════════════════════════════════════════
export function getFloorUnlockSpec(
  buildingId: BuildingId,
  targetFloor: number,
): { cost: number; requiredLevel: number } {
  if (buildingId === 'blok_a') {
    if (targetFloor <= 1) return { cost: 0, requiredLevel: 1 };
    const cost = 15_000_000 * (targetFloor - 1);
    const requiredLevel = Math.max(1, targetFloor - 1);
    return { cost, requiredLevel };
  }
  // Blok B (Gedung Kedua)
  const cost = 45_000_000 + (targetFloor - 1) * 25_000_000;
  const requiredLevel = 2 + targetFloor;
  return { cost, requiredLevel };
}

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
  upgradeCosts: number[];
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
//  FACILITY CATALOG (INTERNAL BUILDING FACILITIES)
// ══════════════════════════════════════════════════════════════════════
export const FACILITY_CATALOG: Record<FacilityId, {
  label: string;
  buildCost: number;
  monthlyUpkeep: number;
  monthlyIncome: number;
  facilityBonusRate: number;
  requiresLand?: LandParcelId;
}> = {
  warung:   { label: 'Warung Kos',     buildCost: 8_000_000,  monthlyUpkeep: 500_000,   monthlyIncome: 1_200_000, facilityBonusRate: 0.02 },
  laundry:  { label: 'Laundry Koin',   buildCost: 12_000_000, monthlyUpkeep: 800_000,   monthlyIncome: 1_800_000, facilityBonusRate: 0.03 },
  parkiran: { label: 'Parkiran Motor', buildCost: 6_000_000,  monthlyUpkeep: 300_000,   monthlyIncome: 900_000,   facilityBonusRate: 0.01 },
  lift:     { label: 'Lift Penumpang', buildCost: 25_000_000, monthlyUpkeep: 1_500_000, monthlyIncome: 0,         facilityBonusRate: 0.05 },
  padel:    { label: 'Lapangan Padel', buildCost: 35_000_000, monthlyUpkeep: 2_000_000, monthlyIncome: 3_000_000, facilityBonusRate: 0.04, requiresLand: 'tanah_parkiran' },
};

// ══════════════════════════════════════════════════════════════════════
//  6 KAVLING TANAH "DIJUAL"
// ══════════════════════════════════════════════════════════════════════
export const LAND_CATALOG: Record<LandParcelId, {
  label: string;
  purchasePrice: number;
  description: string;
}> = {
  tanah_ujung_kiri: { label: 'Kavling Ujung Kiri',  purchasePrice: 35_000_000,  description: 'Sudut tenang cocok untuk kuliner atau laundry.' },
  tanah_parkiran:   { label: 'Kavling Parkiran',    purchasePrice: 45_000_000,  description: 'Akses langsung gerbang depan kos.' },
  tanah_perempatan: { label: 'Kavling Perempatan',  purchasePrice: 60_000_000,  description: 'Lokasi ramai lalu lintas harian.' },
  tanah_tepi_danau: { label: 'Kavling Tepi Danau',  purchasePrice: 80_000_000,  description: 'Pemandangan danau asri untuk rekreasi.' },
  tanah_blok_timur: { label: 'Kavling Blok Timur',  purchasePrice: 95_000_000,  description: 'Area luas di samping gedung utama.' },
  tanah_sudut_kota: { label: 'Kavling Sudut Kota',  purchasePrice: 120_000_000, description: 'Lahan komersial premium bernilai tinggi.' },
};

// ══════════════════════════════════════════════════════════════════════
//  8 PILIHAN USAHA KOMERSIAL DI ATAS KAVLING
// ══════════════════════════════════════════════════════════════════════
export const BUSINESS_CATALOG: Record<BusinessId, {
  label: string;
  buildCost: number;
  monthlyIncome: number;
  monthlyUpkeep: number;
  facilityBonusRate: number;
  description: string;
}> = {
  warmindo:       { label: 'Warmindo & Kopi',           buildCost: 12_000_000, monthlyIncome: 4_200_000,  monthlyUpkeep: 900_000,   facilityBonusRate: 0.03, description: 'Favorit mahasiswa 24 jam, tarik trafik tinggi.' },
  laundry_kiloan: { label: 'Laundry Kiloan',            buildCost: 16_000_000, monthlyIncome: 5_500_000,  monthlyUpkeep: 1_200_000, facilityBonusRate: 0.04, description: 'Layanan cuci kilat untuk seluruh penghuni.' },
  padel:          { label: 'Lapangan Padel',            buildCost: 40_000_000, monthlyIncome: 11_500_000, monthlyUpkeep: 2_500_000, facilityBonusRate: 0.06, description: 'Olahraga tren dengan tarif sewa per jam tinggi.' },
  mahjong:        { label: 'Tempat Mahjong',            buildCost: 22_000_000, monthlyIncome: 7_200_000,  monthlyUpkeep: 1_500_000, facilityBonusRate: 0.04, description: 'Lounge komunitas santai dengan pemasukan stabil.' },
  kolam_renang:   { label: 'Kolam Renang',              buildCost: 55_000_000, monthlyIncome: 14_000_000, monthlyUpkeep: 3_800_000, facilityBonusRate: 0.08, description: 'Fasilitas mewah yang menaikkan nilai sewa kos.' },
  parkir_pos:     { label: 'Parkir Berbayar + Pos Jaga',buildCost: 18_000_000, monthlyIncome: 6_000_000,  monthlyUpkeep: 1_000_000, facilityBonusRate: 0.05, description: 'Keamanan ekstra 24 jam & pendapatan parkir.' },
  minimarket:     { label: 'Minimarket',                buildCost: 35_000_000, monthlyIncome: 10_500_000, monthlyUpkeep: 2_200_000, facilityBonusRate: 0.06, description: 'Kebutuhan harian lengkap di sebelah kos.' },
  rumah_makan:    { label: 'Rumah Makan',               buildCost: 28_000_000, monthlyIncome: 8_800_000,  monthlyUpkeep: 2_000_000, facilityBonusRate: 0.05, description: 'Prasmanan rumahan laris setiap jam makan.' },
};

// ══════════════════════════════════════════════════════════════════════
//  GEDUNG ISTIMEWA & TEPI DANAU
// ══════════════════════════════════════════════════════════════════════
export const SPECIAL_BUILDING_CATALOG: Record<SpecialBuildingId, {
  label: string;
  buildCost: number;
  monthlyIncome: number;
  reputationBonus: number;
  requiredLevel: number;
  requiredBlokAFloor?: number;
  category: 'istimewa' | 'danau';
  description: string;
}> = {
  spbu:              { label: 'SPBU',                buildCost: 900_000_000,   monthlyIncome: 55_000_000, reputationBonus: 8,  requiredLevel: 5, category: 'istimewa', description: 'Stasiun pengisian BBM beromzet raksasa.' },
  sky_pool_bar:      { label: 'Sky Pool & Bar',      buildCost: 700_000_000,   monthlyIncome: 42_000_000, reputationBonus: 10, requiredLevel: 4, requiredBlokAFloor: 4, category: 'istimewa', description: 'Rooftop pool eksklusif (butuh Blok A Lt.4).' },
  bioskop_foodcourt: { label: 'Bioskop & Foodcourt', buildCost: 1_200_000_000, monthlyIncome: 75_000_000, reputationBonus: 12, requiredLevel: 6, category: 'istimewa', description: 'Pusat hiburan & kuliner skala kota.' },
  cottage_1:         { label: 'Cottage Terapung 1',  buildCost: 350_000_000,   monthlyIncome: 22_000_000, reputationBonus: 4,  requiredLevel: 3, category: 'danau',    description: 'Vila tepi danau eksklusif unit #1.' },
  cottage_2:         { label: 'Cottage Terapung 2',  buildCost: 350_000_000,   monthlyIncome: 22_000_000, reputationBonus: 4,  requiredLevel: 3, category: 'danau',    description: 'Vila tepi danau eksklusif unit #2.' },
  cottage_3:         { label: 'Cottage Terapung 3',  buildCost: 350_000_000,   monthlyIncome: 22_000_000, reputationBonus: 4,  requiredLevel: 4, category: 'danau',    description: 'Vila tepi danau eksklusif unit #3.' },
  cottage_4:         { label: 'Cottage Terapung 4',  buildCost: 350_000_000,   monthlyIncome: 22_000_000, reputationBonus: 4,  requiredLevel: 4, category: 'danau',    description: 'Vila tepi danau eksklusif unit #4.' },
};

// ══════════════════════════════════════════════════════════════════════
//  ORNAMENT CATALOG (MEANINGFUL GAMEPLAY EFFECTS + OASIS ESTETIK SET)
// ══════════════════════════════════════════════════════════════════════
export const ORNAMENT_CATALOG: Record<OrnamentId, {
  label: string;
  buildCost: number;
  reputationBonus: number;
  assetValue: number;
  effectDescription: string;
}> = {
  papanNeon:     { label: 'Papan Nama Neon', buildCost: 3_000_000,  reputationBonus: 5,  assetValue: 3_000_000,  effectDescription: '+20% peluang kedatangan penghuni alami tanpa iklan & +5 Reputasi.' },
  tamanVertikal: { label: 'Taman Vertikal',  buildCost: 5_000_000,  reputationBonus: 6,  assetValue: 5_000_000,  effectDescription: '-25% penurunan kondisi fisik kamar per bulan & +6 Reputasi.' },
  gazebo:        { label: 'Gazebo',          buildCost: 7_000_000,  reputationBonus: 8,  assetValue: 7_000_000,  effectDescription: 'Menghasilkan Uang Tip Harian (+Rp 250.000/hari) & +8 Reputasi.' },
  airMancur:     { label: 'Air Mancur',      buildCost: 10_000_000, reputationBonus: 10, assetValue: 10_000_000, effectDescription: '+10% bonus tarif sewa seluruh kamar & +10 Reputasi.' },
};

export const OASIS_ESTETIK_BONUS_RATE = 0.15;
export const GAZEBO_DAILY_TIP = 250_000;

// ══════════════════════════════════════════════════════════════════════
//  INVESTMENT CATALOG
// ══════════════════════════════════════════════════════════════════════
export const INVESTMENT_CATALOG: InvestmentCatalogEntry[] = [
  { id: 'deposito',   label: 'Deposito Bank',  initialPrice: 1_000_000,  volatility: 0.001, drift: 0.0002, buyFeeRate: 0.00 },
  { id: 'reksadana',  label: 'Reksa Dana',     initialPrice: 5_000,      volatility: 0.008, drift: 0.0004, buyFeeRate: 0.01 },
  { id: 'emas',       label: 'Emas Batangan',  initialPrice: 1_200_000,  volatility: 0.012, drift: 0.0003, buyFeeRate: 0.02 },
  { id: 'kavling',    label: 'Tanah Kavling',  initialPrice: 50_000_000, volatility: 0.005, drift: 0.0005, buyFeeRate: 0.03 },
  { id: 'saham',      label: 'Saham',          initialPrice: 2_500,      volatility: 0.025, drift: 0.0005, buyFeeRate: 0.0015 },
  { id: 'kripto',     label: 'Kripto',         initialPrice: 500_000,    volatility: 0.06,  drift: 0.001,  buyFeeRate: 0.005 },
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
            r.floor === 1 ? { ...r, condition: Math.max(0, r.condition - 10) } : r,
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
export const BASE_MONTHLY_OPEX = 2_000_000;
export const CONDITION_DECAY_PER_MONTH = 3;
export const ROOM_REPAIR_COST_PER_POINT = 15_000;
export const MAX_OFFLINE_MS = 43_200_000;
export const OFFLINE_MS_PER_DAY = MAX_OFFLINE_MS / 29;
export const EVENT_CHANCE_PER_DAY = 0.08;
export const TENANT_COUNT_MULTIPLIER_COUPLE = 1.4;

export const TIME_SPEED_MS: Record<number, number> = {
  0: Infinity,
  1: 20_000,
  2: 10_000,
  5: 4_000,
};

export const AD_CHANNELS: Record<AdChannelId, {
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

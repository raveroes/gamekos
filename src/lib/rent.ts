// ─── GameKos – Rent Calculation Engine (v1.1.0) ────────────────────
import type { Room, Facility, Ornament, LandParcel } from '../types/game';
import {
  ROOM_CATALOG,
  FURNITURE_CATALOG,
  BUSINESS_CATALOG,
  OASIS_ESTETIK_BONUS_RATE,
  TENANT_COUNT_MULTIPLIER_COUPLE,
} from '../data/catalog';

export function hasOasisEstetikSet(ornaments?: Ornament[]): boolean {
  if (!ornaments || ornaments.length < 4) return false;
  return (
    ornaments.some(o => o.id === 'papanNeon' && o.built) &&
    ornaments.some(o => o.id === 'tamanVertikal' && o.built) &&
    ornaments.some(o => o.id === 'gazebo' && o.built) &&
    ornaments.some(o => o.id === 'airMancur' && o.built)
  );
}

/**
 * Compute the maximum market rent for a room based on its type + furniture levels.
 */
export function calcMaxMarketRent(room: Room, hasLift: boolean): number {
  const catalog = ROOM_CATALOG[room.type];
  let rent = catalog.baseRent;

  for (const furn of room.furniture) {
    if (furn.level <= 0) continue;
    const fc = FURNITURE_CATALOG[furn.slot];
    for (let lv = 0; lv < furn.level; lv++) {
      rent += fc.rentBonusPerLevel[lv] ?? 0;
    }
  }

  if (!hasLift && room.floor > 1) {
    rent -= catalog.highFloorPenaltyPerFloor * (room.floor - 1);
  }

  return Math.max(0, rent);
}

/**
 * Calculate actual rent collected from a room, including facility, commercial business,
 * Air Mancur (+10%), and Oasis Estetik set (+15%) bonuses.
 */
export function calcActualRent(
  room: Room,
  facilities: Facility[],
  hasLift: boolean,
  ornaments?: Ornament[],
  landParcels?: LandParcel[],
): number {
  if (room.tenants.length === 0) return 0;

  const maxRent = calcMaxMarketRent(room, hasLift);

  const facilityBonus = facilities
    .filter(f => f.built)
    .reduce((sum, f) => sum + f.facilityBonusRate, 0);

  const businessBonus = (landParcels ?? [])
    .filter(p => p.owned && p.builtBusiness !== null)
    .reduce(
      (sum, p) => sum + (p.builtBusiness ? BUSINESS_CATALOG[p.builtBusiness].facilityBonusRate : 0),
      0,
    );

  const airMancurBonus = ornaments?.some(o => o.id === 'airMancur' && o.built) ? 0.1 : 0;
  const oasisBonus = hasOasisEstetikSet(ornaments) ? OASIS_ESTETIK_BONUS_RATE : 0;

  const globalBonus = facilityBonus + businessBonus + airMancurBonus + oasisBonus;

  const tenantMultiplier = room.tenants.some(t => t.isCouple)
    ? TENANT_COUNT_MULTIPLIER_COUPLE
    : 1;

  return Math.round(maxRent * room.customRentMultiplier * (1 + globalBonus) * tenantMultiplier);
}

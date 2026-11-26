// ─── GameKos – Rent Calculation Engine ─────────────────────────────
import type { Room, Facility } from '../types/game';
import { ROOM_CATALOG, FURNITURE_CATALOG, TENANT_COUNT_MULTIPLIER_COUPLE } from '../data/catalog';

/**
 * Compute the maximum market rent for a room based on its type + furniture levels.
 * If a furniture slot is level 0 (not purchased), it contributes 0.
 */
export function calcMaxMarketRent(room: Room, hasLift: boolean): number {
  const catalog = ROOM_CATALOG[room.type];
  let rent = catalog.baseRent;

  // Furniture bonuses
  for (const furn of room.furniture) {
    if (furn.level <= 0) continue;
    const fc = FURNITURE_CATALOG[furn.slot];
    for (let lv = 0; lv < furn.level; lv++) {
      rent += fc.rentBonusPerLevel[lv] ?? 0;
    }
  }

  // High-floor penalty (removed if lift exists)
  if (!hasLift && room.floor > 1) {
    rent -= catalog.highFloorPenaltyPerFloor * (room.floor - 1);
  }

  return Math.max(0, rent);
}

/**
 * Calculate actual rent collected from a room.
 * actualRent = maxMarketRent * customRentMultiplier * (1 + globalFacilityBonusRate) * tenantCountMultiplier
 */
export function calcActualRent(room: Room, facilities: Facility[], hasLift: boolean): number {
  if (room.tenants.length === 0) return 0;

  const maxRent = calcMaxMarketRent(room, hasLift);

  const globalBonus = facilities
    .filter(f => f.built)
    .reduce((sum, f) => sum + f.facilityBonusRate, 0);

  const tenantMultiplier = room.tenants.some(t => t.isCouple)
    ? TENANT_COUNT_MULTIPLIER_COUPLE
    : 1;

  return Math.round(maxRent * room.customRentMultiplier * (1 + globalBonus) * tenantMultiplier);
}

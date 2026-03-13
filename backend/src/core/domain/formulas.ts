/**
 * FuelEU Maritime Domain Constants & Formula Engine
 * Based on EU Regulation 2023/1805, Annex IV and Articles 20-21
 */

/** Target GHG intensity: 2% below 91.16 gCO₂e/MJ */
export const TARGET_GHG_INTENSITY = 89.3368; // gCO₂e/MJ

/** Energy conversion factor: MJ per tonne of fuel */
export const ENERGY_PER_TONNE_MJ = 41_000;

/**
 * Compute energy in scope (MJ)
 * energy = fuelConsumption (tonnes) × 41,000 MJ/t
 */
export function computeEnergyInScope(fuelConsumptionTonnes: number): number {
  return fuelConsumptionTonnes * ENERGY_PER_TONNE_MJ;
}

/**
 * Compute Compliance Balance (CB) in gCO₂eq
 * CB = (Target − Actual GHG Intensity) × Energy in scope
 * Positive = Surplus, Negative = Deficit
 */
export function computeComplianceBalance(
  ghgIntensity: number,
  fuelConsumptionTonnes: number
): number {
  const energyInScope = computeEnergyInScope(fuelConsumptionTonnes);
  return (TARGET_GHG_INTENSITY - ghgIntensity) * energyInScope;
}

/**
 * Compute percent difference between comparison and baseline
 * percentDiff = ((comparison / baseline) − 1) × 100
 */
export function computePercentDiff(
  baselineGhgIntensity: number,
  comparisonGhgIntensity: number
): number {
  if (baselineGhgIntensity === 0) return 0;
  return ((comparisonGhgIntensity / baselineGhgIntensity) - 1) * 100;
}

/**
 * A route is compliant if its GHG intensity ≤ Target
 */
export function isCompliant(ghgIntensity: number): boolean {
  return ghgIntensity <= TARGET_GHG_INTENSITY;
}

/**
 * Greedy pooling allocation:
 * Sort desc by CB → transfer surplus to deficits until balanced or exhausted
 * Returns array of { shipId, cbBefore, cbAfter }
 */
export function allocatePool(
  members: Array<{ shipId: string; cb: number }>
): Array<{ shipId: string; cbBefore: number; cbAfter: number }> {
  const sorted = [...members].sort((a, b) => b.cb - a.cb);
  const cbAfter = sorted.map(m => ({ shipId: m.shipId, cbBefore: m.cb, cbAfter: m.cb }));

  let surplusIdx = 0;
  let deficitIdx = cbAfter.length - 1;

  while (surplusIdx < deficitIdx) {
    const surplus = cbAfter[surplusIdx];
    const deficit = cbAfter[deficitIdx];

    if (deficit.cbAfter >= 0) { deficitIdx--; continue; }
    if (surplus.cbAfter <= 0) { surplusIdx++; continue; }

    const transfer = Math.min(surplus.cbAfter, -deficit.cbAfter);
    surplus.cbAfter -= transfer;
    deficit.cbAfter += transfer;

    if (deficit.cbAfter >= 0) deficitIdx--;
    if (surplus.cbAfter <= 0) surplusIdx++;
  }

  return cbAfter;
}

/**
 * Validate pooling rules (Article 21):
 * 1. Sum(adjustedCB) ≥ 0
 * 2. Deficit ship cannot exit worse (cbAfter >= cbBefore for deficit ships... 
 *    actually: deficit cannot get worse → cbAfter >= cbBefore)
 * 3. Surplus ship cannot exit negative
 */
export function validatePool(
  allocations: Array<{ shipId: string; cbBefore: number; cbAfter: number }>
): { valid: boolean; reason?: string } {
  const poolSum = allocations.reduce((sum, m) => sum + m.cbAfter, 0);

  if (poolSum < 0) {
    return { valid: false, reason: `Pool sum is negative (${poolSum.toFixed(2)}). Cannot create non-compliant pool.` };
  }

  for (const m of allocations) {
    if (m.cbBefore < 0 && m.cbAfter < m.cbBefore) {
      return { valid: false, reason: `Deficit ship ${m.shipId} would exit worse (${m.cbBefore.toFixed(2)} → ${m.cbAfter.toFixed(2)})` };
    }
    if (m.cbBefore > 0 && m.cbAfter < 0) {
      return { valid: false, reason: `Surplus ship ${m.shipId} would exit negative (${m.cbAfter.toFixed(2)})` };
    }
  }

  return { valid: true };
}

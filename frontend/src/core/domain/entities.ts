/**
 * Core Domain — FuelEU Maritime Frontend
 * Pure TypeScript, zero React/UI dependencies.
 */

export interface Route {
  id: string;
  routeId: string;
  vesselType: string;
  fuelType: string;
  year: number;
  ghgIntensity: number;
  fuelConsumption: number;
  distance: number;
  totalEmissions: number;
  isBaseline: boolean;
}

export interface ComparisonResult {
  routeId: string;
  baselineGhgIntensity: number;
  comparisonGhgIntensity: number;
  percentDiff: number;
  compliant: boolean;
}

export interface ComplianceBalance {
  shipId: string;
  year: number;
  cbValue: number;
  isCompliant: boolean;
}

export interface BankEntry {
  id: string;
  shipId: string;
  year: number;
  amountGco2eq: number;
}

export interface PoolMemberAllocation {
  shipId: string;
  cbBefore: number;
  cbAfter: number;
}

export interface PoolResult {
  valid: boolean;
  reason?: string;
  members: PoolMemberAllocation[];
  poolSum: number;
}

export const TARGET_GHG_INTENSITY = 89.3368;

export function computeComplianceBalance(ghgIntensity: number, fuelConsumption: number): number {
  return (TARGET_GHG_INTENSITY - ghgIntensity) * fuelConsumption * 41_000;
}

export function isCompliant(ghgIntensity: number): boolean {
  return ghgIntensity <= TARGET_GHG_INTENSITY;
}

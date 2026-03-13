/**
 * Core Domain Entities — FuelEU Maritime
 * No framework dependencies. Pure TypeScript.
 */

export interface Route {
  id: string;
  routeId: string;
  vesselType: string;
  fuelType: string;
  year: number;
  ghgIntensity: number;     // gCO₂e/MJ
  fuelConsumption: number;  // tonnes
  distance: number;         // km
  totalEmissions: number;   // tonnes
  isBaseline: boolean;
}

export interface ShipCompliance {
  id: string;
  shipId: string;
  year: number;
  cbGco2eq: number;         // Compliance Balance in gCO₂eq
}

export interface BankEntry {
  id: string;
  shipId: string;
  year: number;
  amountGco2eq: number;
}

export interface Pool {
  id: string;
  year: number;
  createdAt: Date;
}

export interface PoolMember {
  poolId: string;
  shipId: string;
  cbBefore: number;
  cbAfter: number;
}

export interface ComplianceBalance {
  shipId: string;
  year: number;
  cbValue: number;
  isCompliant: boolean;
}

export interface ComparisonResult {
  routeId: string;
  baselineGhgIntensity: number;
  comparisonGhgIntensity: number;
  percentDiff: number;
  compliant: boolean;
}

export interface PoolValidationResult {
  valid: boolean;
  reason?: string;
  members: PoolMemberAllocation[];
  poolSum: number;
}

export interface PoolMemberAllocation {
  shipId: string;
  cbBefore: number;
  cbAfter: number;
}

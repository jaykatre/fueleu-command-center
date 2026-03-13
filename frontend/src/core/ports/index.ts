import type {
  Route,
  ComparisonResult,
  ComplianceBalance,
  BankEntry,
  PoolResult,
} from '../domain/entities';

export interface IRoutePort {
  getRoutes(): Promise<Route[]>;
  setBaseline(id: string): Promise<void>;
  getComparison(): Promise<ComparisonResult[]>;
}

export interface ICompliancePort {
  getCB(shipId: string, year: number): Promise<ComplianceBalance>;
  getAdjustedCB(
    shipId: string,
    year: number
  ): Promise<{ shipId: string; year: number; adjustedCB: number }>;
}

export interface IBankingPort {
  getRecords(shipId: string, year: number): Promise<BankEntry[]>;
  bankSurplus(shipId: string, year: number): Promise<{ banked: number; cbAfter: number }>;
  applyBanked(
    shipId: string,
    year: number,
    amount: number
  ): Promise<{ applied: number; cbAfter: number }>;
}

export interface IPoolingPort {
  createPool(year: number, memberShipIds: string[]): Promise<PoolResult>;
}

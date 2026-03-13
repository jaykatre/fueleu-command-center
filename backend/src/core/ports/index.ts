/**
 * Ports — Hexagonal Architecture
 * These interfaces define the boundary between core and adapters.
 * Core only depends on these abstractions, never on concrete implementations.
 */

import type {
  Route,
  ShipCompliance,
  BankEntry,
  Pool,
  PoolMember,
} from '../domain/entities';

// ─── Outbound Ports (driven) ───────────────────────────────────────────────

export interface IRouteRepository {
  findAll(): Promise<Route[]>;
  findById(id: string): Promise<Route | null>;
  findByRouteId(routeId: string): Promise<Route | null>;
  findBaseline(): Promise<Route | null>;
  setBaseline(id: string): Promise<void>;
}

export interface IShipComplianceRepository {
  findByShipAndYear(shipId: string, year: number): Promise<ShipCompliance | null>;
  upsert(record: Omit<ShipCompliance, 'id'>): Promise<ShipCompliance>;
}

export interface IBankRepository {
  findByShipAndYear(shipId: string, year: number): Promise<BankEntry[]>;
  getTotalBanked(shipId: string, year: number): Promise<number>;
  createEntry(entry: Omit<BankEntry, 'id'>): Promise<BankEntry>;
  reduceBalance(shipId: string, year: number, amount: number): Promise<void>;
}

export interface IPoolRepository {
  createPool(year: number, members: Array<{ shipId: string; cbBefore: number; cbAfter: number }>): Promise<Pool & { members: PoolMember[] }>;
  findAll(): Promise<Array<Pool & { members: PoolMember[] }>>;
}

// ─── Inbound Ports (driving) ────────────────────────────────────────────────

export interface IRouteService {
  getAllRoutes(): Promise<Route[]>;
  setBaseline(id: string): Promise<void>;
  getComparison(): Promise<import('../domain/entities').ComparisonResult[]>;
}

export interface IComplianceService {
  computeAndStoreCB(shipId: string, year: number): Promise<import('../domain/entities').ComplianceBalance>;
  getAdjustedCB(shipId: string, year: number): Promise<number>;
}

export interface IBankingService {
  getRecords(shipId: string, year: number): Promise<BankEntry[]>;
  bankSurplus(shipId: string, year: number): Promise<{ banked: number; cbAfter: number }>;
  applyBanked(shipId: string, year: number, amount: number): Promise<{ applied: number; cbAfter: number }>;
}

export interface IPoolingService {
  createPool(year: number, memberShipIds: string[]): Promise<import('../domain/entities').PoolValidationResult>;
}

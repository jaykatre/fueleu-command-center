/**
 * Infrastructure Adapter — HTTP API client
 * Implements all outbound ports for the backend.
 */

import type { IRoutePort, ICompliancePort, IBankingPort, IPoolingPort } from '../../core/ports';
import type {
  Route,
  ComparisonResult,
  ComplianceBalance,
  BankEntry,
  PoolResult,
} from '../../core/domain/entities';

const BASE_URL = import.meta.env.VITE_API_URL ?? '/api';

async function apiFetch<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${BASE_URL}${path}`, {
    headers: { 'Content-Type': 'application/json' },
    ...init,
  });
  const json = await res.json();
  if (!res.ok) {
    throw new Error(json.error ?? `HTTP ${res.status}`);
  }
  return json.data as T;
}

export class HttpRouteAdapter implements IRoutePort {
  async getRoutes(): Promise<Route[]> {
    return apiFetch<Route[]>('/routes');
  }

  async setBaseline(id: string): Promise<void> {
    await apiFetch<unknown>(`/routes/${id}/baseline`, { method: 'POST' });
  }

  async getComparison(): Promise<ComparisonResult[]> {
    return apiFetch<ComparisonResult[]>('/routes/comparison');
  }
}

export class HttpComplianceAdapter implements ICompliancePort {
  async getCB(shipId: string, year: number): Promise<ComplianceBalance> {
    return apiFetch<ComplianceBalance>(`/compliance/cb?shipId=${shipId}&year=${year}`);
  }

  async getAdjustedCB(shipId: string, year: number) {
    return apiFetch<{ shipId: string; year: number; adjustedCB: number }>(
      `/compliance/adjusted-cb?shipId=${shipId}&year=${year}`,
    );
  }
}

export class HttpBankingAdapter implements IBankingPort {
  async getRecords(shipId: string, year: number): Promise<BankEntry[]> {
    return apiFetch<BankEntry[]>(`/banking/records?shipId=${shipId}&year=${year}`);
  }

  async bankSurplus(shipId: string, year: number) {
    return apiFetch<{ banked: number; cbAfter: number }>('/banking/bank', {
      method: 'POST',
      body: JSON.stringify({ shipId, year }),
    });
  }

  async applyBanked(shipId: string, year: number, amount: number) {
    return apiFetch<{ applied: number; cbAfter: number }>('/banking/apply', {
      method: 'POST',
      body: JSON.stringify({ shipId, year, amount }),
    });
  }
}

export class HttpPoolingAdapter implements IPoolingPort {
  async createPool(year: number, memberShipIds: string[]): Promise<PoolResult> {
    const res = await fetch(`${BASE_URL}/pools`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ year, memberShipIds }),
    });
    const json = await res.json();

    if (res.status === 422 && json.data) {
      return json.data as PoolResult;
    }
    if (!res.ok) {
      throw new Error(json.error ?? `HTTP ${res.status}`);
    }
    return json.data as PoolResult;
  }
}

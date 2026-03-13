import type { IRouteRepository } from '../../../core/ports';
import type { Route } from '../../../core/domain/entities';
import { SEED_ROUTES } from '../../../infrastructure/db/seed-data';

/**
 * In-memory adapter for testing & local dev without a DB.
 * Implements the IRouteRepository outbound port.
 */
export class InMemoryRouteRepository implements IRouteRepository {
  private routes: Route[];

  constructor(initial?: Route[]) {
    this.routes = initial ? [...initial] : [...SEED_ROUTES];
  }

  async findAll(): Promise<Route[]> {
    return [...this.routes];
  }

  async findById(id: string): Promise<Route | null> {
    return this.routes.find(r => r.id === id) ?? null;
  }

  async findByRouteId(routeId: string): Promise<Route | null> {
    return this.routes.find(r => r.routeId === routeId) ?? null;
  }

  async findBaseline(): Promise<Route | null> {
    return this.routes.find(r => r.isBaseline) ?? null;
  }

  async setBaseline(id: string): Promise<void> {
    this.routes = this.routes.map(r => ({ ...r, isBaseline: r.id === id }));
  }
}

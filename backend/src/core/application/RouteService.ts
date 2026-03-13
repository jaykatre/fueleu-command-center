import type { IRouteRepository, IRouteService } from '../ports';
import type { Route, ComparisonResult } from '../domain/entities';
import { computePercentDiff, isCompliant } from '../domain/formulas';

export class RouteService implements IRouteService {
  constructor(private readonly routeRepo: IRouteRepository) {}

  async getAllRoutes(): Promise<Route[]> {
    return this.routeRepo.findAll();
  }

  async setBaseline(id: string): Promise<void> {
    const route = await this.routeRepo.findById(id);
    if (!route) {
      throw new Error(`Route with id "${id}" not found`);
    }
    await this.routeRepo.setBaseline(id);
  }

  async getComparison(): Promise<ComparisonResult[]> {
    const baseline = await this.routeRepo.findBaseline();
    if (!baseline) {
      throw new Error('No baseline route set. Please set a baseline first.');
    }

    const allRoutes = await this.routeRepo.findAll();
    const others = allRoutes.filter(r => r.id !== baseline.id);

    return others.map(route => ({
      routeId: route.routeId,
      baselineGhgIntensity: baseline.ghgIntensity,
      comparisonGhgIntensity: route.ghgIntensity,
      percentDiff: computePercentDiff(baseline.ghgIntensity, route.ghgIntensity),
      compliant: isCompliant(route.ghgIntensity),
    }));
  }
}

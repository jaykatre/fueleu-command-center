import type { IComplianceService, IRouteRepository, IShipComplianceRepository, IBankRepository } from '../ports';
import type { ComplianceBalance } from '../domain/entities';
import { computeComplianceBalance, TARGET_GHG_INTENSITY } from '../domain/formulas';

export class ComplianceService implements IComplianceService {
  constructor(
    private readonly routeRepo: IRouteRepository,
    private readonly complianceRepo: IShipComplianceRepository,
    private readonly bankRepo: IBankRepository,
  ) {}

  async computeAndStoreCB(shipId: string, year: number): Promise<ComplianceBalance> {
    const route = await this.routeRepo.findByRouteId(shipId);
    if (!route) {
      throw new Error(`Route "${shipId}" not found`);
    }

    const cbValue = computeComplianceBalance(route.ghgIntensity, route.fuelConsumption);

    await this.complianceRepo.upsert({ shipId, year, cbGco2eq: cbValue });

    return {
      shipId,
      year,
      cbValue,
      isCompliant: route.ghgIntensity <= TARGET_GHG_INTENSITY,
    };
  }

  async getAdjustedCB(shipId: string, year: number): Promise<number> {
    const compliance = await this.complianceRepo.findByShipAndYear(shipId, year);
    const rawCB = compliance?.cbGco2eq ?? 0;

    const totalBanked = await this.bankRepo.getTotalBanked(shipId, year);

    // Adjusted CB = raw CB + any banked surplus already applied (not currently banked)
    return rawCB + totalBanked;
  }
}

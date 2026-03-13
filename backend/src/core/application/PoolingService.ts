import type { IPoolingService, IShipComplianceRepository, IPoolRepository, IBankRepository } from '../ports';
import type { PoolValidationResult } from '../domain/entities';
import { allocatePool, validatePool } from '../domain/formulas';

export class PoolingService implements IPoolingService {
  constructor(
    private readonly complianceRepo: IShipComplianceRepository,
    private readonly bankRepo: IBankRepository,
    private readonly poolRepo: IPoolRepository,
  ) {}

  async createPool(year: number, memberShipIds: string[]): Promise<PoolValidationResult> {
    if (memberShipIds.length < 2) {
      return {
        valid: false,
        reason: 'A pool requires at least 2 members',
        members: [],
        poolSum: 0,
      };
    }

    // Gather adjusted CB for each member
    const memberData: Array<{ shipId: string; cb: number }> = [];

    for (const shipId of memberShipIds) {
      const compliance = await this.complianceRepo.findByShipAndYear(shipId, year);
      const rawCB = compliance?.cbGco2eq ?? 0;
      const totalBanked = await this.bankRepo.getTotalBanked(shipId, year);
      memberData.push({ shipId, cb: rawCB + totalBanked });
    }

    // Run greedy allocation
    const allocations = allocatePool(memberData);

    // Validate Article 21 rules
    const validation = validatePool(allocations);

    const poolSum = allocations.reduce((sum, m) => sum + m.cbAfter, 0);

    if (!validation.valid) {
      return {
        valid: false,
        reason: validation.reason,
        members: allocations,
        poolSum,
      };
    }

    // Persist
    await this.poolRepo.createPool(year, allocations);

    return {
      valid: true,
      members: allocations,
      poolSum,
    };
  }
}

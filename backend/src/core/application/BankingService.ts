import type { IBankingService, IBankRepository, IShipComplianceRepository } from '../ports';
import type { BankEntry } from '../domain/entities';

export class BankingService implements IBankingService {
  constructor(
    private readonly bankRepo: IBankRepository,
    private readonly complianceRepo: IShipComplianceRepository,
  ) {}

  async getRecords(shipId: string, year: number): Promise<BankEntry[]> {
    return this.bankRepo.findByShipAndYear(shipId, year);
  }

  async bankSurplus(shipId: string, year: number): Promise<{ banked: number; cbAfter: number }> {
    const compliance = await this.complianceRepo.findByShipAndYear(shipId, year);
    const cb = compliance?.cbGco2eq ?? 0;

    if (cb <= 0) {
      throw new Error(`Cannot bank: CB for ship "${shipId}" in ${year} is ${cb.toFixed(2)} (not positive)`);
    }

    await this.bankRepo.createEntry({ shipId, year, amountGco2eq: cb });
    await this.complianceRepo.upsert({ shipId, year, cbGco2eq: 0 });

    return { banked: cb, cbAfter: 0 };
  }

  async applyBanked(shipId: string, year: number, amount: number): Promise<{ applied: number; cbAfter: number }> {
    if (amount <= 0) {
      throw new Error('Amount to apply must be positive');
    }

    const totalBanked = await this.bankRepo.getTotalBanked(shipId, year);

    if (amount > totalBanked) {
      throw new Error(
        `Cannot apply ${amount.toFixed(2)}: only ${totalBanked.toFixed(2)} banked for ship "${shipId}" in ${year}`
      );
    }

    const compliance = await this.complianceRepo.findByShipAndYear(shipId, year);
    const currentCB = compliance?.cbGco2eq ?? 0;

    await this.bankRepo.reduceBalance(shipId, year, amount);
    const cbAfter = currentCB + amount;
    await this.complianceRepo.upsert({ shipId, year, cbGco2eq: cbAfter });

    return { applied: amount, cbAfter };
  }
}

import type {
  IShipComplianceRepository,
  IBankRepository,
  IPoolRepository,
} from '../../../core/ports';
import type { ShipCompliance, BankEntry, Pool, PoolMember } from '../../../core/domain/entities';

let _id = 1;
const nextId = () => String(_id++);

// ─── ShipCompliance ──────────────────────────────────────────────────────────

export class InMemoryShipComplianceRepository implements IShipComplianceRepository {
  private records: ShipCompliance[] = [];

  async findByShipAndYear(shipId: string, year: number): Promise<ShipCompliance | null> {
    return this.records.find(r => r.shipId === shipId && r.year === year) ?? null;
  }

  async upsert(record: Omit<ShipCompliance, 'id'>): Promise<ShipCompliance> {
    const idx = this.records.findIndex(r => r.shipId === record.shipId && r.year === record.year);
    if (idx >= 0) {
      this.records[idx] = { ...this.records[idx], ...record };
      return this.records[idx];
    }
    const newRecord: ShipCompliance = { id: nextId(), ...record };
    this.records.push(newRecord);
    return newRecord;
  }

  // For test inspection
  _all(): ShipCompliance[] { return [...this.records]; }
}

// ─── BankEntries ─────────────────────────────────────────────────────────────

export class InMemoryBankRepository implements IBankRepository {
  private entries: BankEntry[] = [];

  async findByShipAndYear(shipId: string, year: number): Promise<BankEntry[]> {
    return this.entries.filter(e => e.shipId === shipId && e.year === year);
  }

  async getTotalBanked(shipId: string, year: number): Promise<number> {
    const entries = await this.findByShipAndYear(shipId, year);
    return entries.reduce((sum, e) => sum + e.amountGco2eq, 0);
  }

  async createEntry(entry: Omit<BankEntry, 'id'>): Promise<BankEntry> {
    const newEntry: BankEntry = { id: nextId(), ...entry };
    this.entries.push(newEntry);
    return newEntry;
  }

  async reduceBalance(shipId: string, year: number, amount: number): Promise<void> {
    let remaining = amount;
    // FIFO: drain oldest entries first
    for (const entry of this.entries.filter(e => e.shipId === shipId && e.year === year)) {
      if (remaining <= 0) break;
      const drain = Math.min(entry.amountGco2eq, remaining);
      entry.amountGco2eq -= drain;
      remaining -= drain;
    }
    this.entries = this.entries.filter(e => e.amountGco2eq > 0);
  }
}

// ─── Pools ───────────────────────────────────────────────────────────────────

export class InMemoryPoolRepository implements IPoolRepository {
  private pools: Array<Pool & { members: PoolMember[] }> = [];

  async createPool(
    year: number,
    members: Array<{ shipId: string; cbBefore: number; cbAfter: number }>
  ): Promise<Pool & { members: PoolMember[] }> {
    const poolId = nextId();
    const pool: Pool & { members: PoolMember[] } = {
      id: poolId,
      year,
      createdAt: new Date(),
      members: members.map(m => ({ poolId, ...m })),
    };
    this.pools.push(pool);
    return pool;
  }

  async findAll(): Promise<Array<Pool & { members: PoolMember[] }>> {
    return [...this.pools];
  }
}

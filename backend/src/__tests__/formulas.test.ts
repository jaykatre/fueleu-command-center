import {
  computeComplianceBalance,
  computeEnergyInScope,
  computePercentDiff,
  isCompliant,
  allocatePool,
  validatePool,
  TARGET_GHG_INTENSITY,
  ENERGY_PER_TONNE_MJ,
} from '../../src/core/domain/formulas';

describe('FuelEU Domain Formulas', () => {
  describe('computeEnergyInScope', () => {
    it('should multiply fuel consumption by 41,000 MJ/t', () => {
      expect(computeEnergyInScope(1)).toBe(41_000);
      expect(computeEnergyInScope(5000)).toBe(205_000_000);
    });
  });

  describe('computeComplianceBalance', () => {
    it('should return positive CB for compliant route (below target)', () => {
      // R002: ghgIntensity=88.0, fuelConsumption=4800
      const cb = computeComplianceBalance(88.0, 4800);
      const energy = 4800 * ENERGY_PER_TONNE_MJ;
      const expected = (TARGET_GHG_INTENSITY - 88.0) * energy;
      expect(cb).toBeCloseTo(expected, 2);
      expect(cb).toBeGreaterThan(0);
    });

    it('should return negative CB for non-compliant route (above target)', () => {
      // R001: ghgIntensity=91.0, fuelConsumption=5000
      const cb = computeComplianceBalance(91.0, 5000);
      expect(cb).toBeLessThan(0);
    });

    it('should return zero CB when ghgIntensity equals target', () => {
      const cb = computeComplianceBalance(TARGET_GHG_INTENSITY, 5000);
      expect(cb).toBeCloseTo(0, 5);
    });
  });

  describe('computePercentDiff', () => {
    it('should return 0 for identical values', () => {
      expect(computePercentDiff(91.0, 91.0)).toBe(0);
    });

    it('should return negative % for lower comparison', () => {
      const diff = computePercentDiff(91.0, 88.0);
      // ((88/91) - 1) * 100 ≈ -3.297%
      expect(diff).toBeCloseTo(-3.2967, 2);
    });

    it('should return positive % for higher comparison', () => {
      const diff = computePercentDiff(91.0, 93.5);
      expect(diff).toBeGreaterThan(0);
    });

    it('should return 0 when baseline is 0', () => {
      expect(computePercentDiff(0, 91.0)).toBe(0);
    });
  });

  describe('isCompliant', () => {
    it('should return true when ghgIntensity is below target', () => {
      expect(isCompliant(88.0)).toBe(true);
      expect(isCompliant(89.3368)).toBe(true);
    });

    it('should return false when ghgIntensity exceeds target', () => {
      expect(isCompliant(91.0)).toBe(false);
      expect(isCompliant(93.5)).toBe(false);
    });
  });

  describe('allocatePool (greedy)', () => {
    it('should transfer surplus from high-CB to negative-CB members', () => {
      const members = [
        { shipId: 'A', cb: 1_000_000 },
        { shipId: 'B', cb: -500_000 },
      ];
      const result = allocatePool(members);
      const a = result.find(m => m.shipId === 'A')!;
      const b = result.find(m => m.shipId === 'B')!;
      expect(b.cbAfter).toBeGreaterThanOrEqual(0);
      expect(a.cbAfter + b.cbAfter).toBeCloseTo(a.cbBefore + b.cbBefore, 5);
    });

    it('should preserve conservation: sum cbAfter === sum cbBefore', () => {
      const members = [
        { shipId: 'X', cb: 200 },
        { shipId: 'Y', cb: -100 },
        { shipId: 'Z', cb: 50 },
      ];
      const result = allocatePool(members);
      const sumBefore = members.reduce((s, m) => s + m.cb, 0);
      const sumAfter = result.reduce((s, m) => s + m.cbAfter, 0);
      expect(sumAfter).toBeCloseTo(sumBefore, 5);
    });
  });

  describe('validatePool', () => {
    it('should be valid when pool sum ≥ 0 and rules respected', () => {
      const allocations = [
        { shipId: 'A', cbBefore: 100, cbAfter: 50 },
        { shipId: 'B', cbBefore: -80, cbAfter: 0 },
        { shipId: 'C', cbBefore: 30, cbAfter: 80 },
      ];
      const result = validatePool(allocations);
      expect(result.valid).toBe(true);
    });

    it('should be invalid when pool sum < 0', () => {
      const allocations = [
        { shipId: 'A', cbBefore: -200, cbAfter: -200 },
        { shipId: 'B', cbBefore: 50, cbAfter: 50 },
      ];
      const result = validatePool(allocations);
      expect(result.valid).toBe(false);
      expect(result.reason).toMatch(/negative/i);
    });

    it('should be invalid when surplus ship exits negative', () => {
      const allocations = [
        { shipId: 'A', cbBefore: 100, cbAfter: -10 },
        { shipId: 'B', cbBefore: -50, cbAfter: 60 },
      ];
      const result = validatePool(allocations);
      expect(result.valid).toBe(false);
    });
  });
});

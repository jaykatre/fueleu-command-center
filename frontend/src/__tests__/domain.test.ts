import { describe, it, expect } from 'vitest';
import {
  computeComplianceBalance,
  isCompliant,
  TARGET_GHG_INTENSITY,
} from '../core/domain/entities';

describe('Frontend Domain — entities', () => {
  describe('computeComplianceBalance', () => {
    it('returns positive CB for compliant vessel (ghg < target)', () => {
      const cb = computeComplianceBalance(88.0, 4800);
      expect(cb).toBeGreaterThan(0);
    });

    it('returns negative CB for non-compliant vessel (ghg > target)', () => {
      const cb = computeComplianceBalance(91.0, 5000);
      expect(cb).toBeLessThan(0);
    });

    it('returns zero when ghg equals target', () => {
      const cb = computeComplianceBalance(TARGET_GHG_INTENSITY, 5000);
      expect(cb).toBeCloseTo(0, 4);
    });

    it('scales linearly with fuel consumption', () => {
      const cb1 = computeComplianceBalance(88.0, 4800);
      const cb2 = computeComplianceBalance(88.0, 9600);
      expect(cb2).toBeCloseTo(cb1 * 2, 2);
    });
  });

  describe('isCompliant', () => {
    it('returns true for ghgIntensity at exactly target', () => {
      expect(isCompliant(TARGET_GHG_INTENSITY)).toBe(true);
    });

    it('returns true for R002 (88.0 < 89.3368)', () => {
      expect(isCompliant(88.0)).toBe(true);
    });

    it('returns false for R001 (91.0 > 89.3368)', () => {
      expect(isCompliant(91.0)).toBe(false);
    });

    it('returns false for R003 (93.5 > 89.3368)', () => {
      expect(isCompliant(93.5)).toBe(false);
    });

    it('returns true for R004 (89.2 < 89.3368)', () => {
      expect(isCompliant(89.2)).toBe(true);
    });

    it('returns false for R005 (90.5 > 89.3368)', () => {
      expect(isCompliant(90.5)).toBe(false);
    });
  });
});

describe('Seed Data Compliance Checks', () => {
  const routes = [
    { id: 'R001', ghgIntensity: 91.0, fuelConsumption: 5000 },
    { id: 'R002', ghgIntensity: 88.0, fuelConsumption: 4800 },
    { id: 'R003', ghgIntensity: 93.5, fuelConsumption: 5100 },
    { id: 'R004', ghgIntensity: 89.2, fuelConsumption: 4900 },
    { id: 'R005', ghgIntensity: 90.5, fuelConsumption: 4950 },
  ];

  it('exactly 2 out of 5 routes are compliant (R002, R004)', () => {
    const compliant = routes.filter(r => isCompliant(r.ghgIntensity));
    expect(compliant.map(r => r.id)).toEqual(['R002', 'R004']);
  });

  it('R002 CB is higher than R004 CB (more surplus)', () => {
    const cb002 = computeComplianceBalance(88.0, 4800);
    const cb004 = computeComplianceBalance(89.2, 4900);
    expect(cb002).toBeGreaterThan(cb004);
  });

  it('non-compliant routes produce negative CB', () => {
    const nonCompliant = routes.filter(r => !isCompliant(r.ghgIntensity));
    nonCompliant.forEach(r => {
      expect(computeComplianceBalance(r.ghgIntensity, r.fuelConsumption)).toBeLessThan(0);
    });
  });
});

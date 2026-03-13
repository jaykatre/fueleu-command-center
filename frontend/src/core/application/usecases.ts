/**
 * Application Use-Cases — pure functions, no React.
 * These orchestrate domain logic and call ports.
 */

import type { IRoutePort, ICompliancePort, IBankingPort, IPoolingPort } from '../ports';

export function createRouteUseCases(port: IRoutePort) {
  return {
    listRoutes: () => port.getRoutes(),
    setBaseline: (id: string) => port.setBaseline(id),
    compareRoutes: () => port.getComparison(),
  };
}

export function createComplianceUseCases(port: ICompliancePort) {
  return {
    fetchCB: (shipId: string, year: number) => port.getCB(shipId, year),
    fetchAdjustedCB: (shipId: string, year: number) => port.getAdjustedCB(shipId, year),
  };
}

export function createBankingUseCases(port: IBankingPort) {
  return {
    getRecords: (shipId: string, year: number) => port.getRecords(shipId, year),
    bankSurplus: (shipId: string, year: number) => port.bankSurplus(shipId, year),
    applyBanked: (shipId: string, year: number, amount: number) =>
      port.applyBanked(shipId, year, amount),
  };
}

export function createPoolingUseCases(port: IPoolingPort) {
  return {
    createPool: (year: number, memberShipIds: string[]) =>
      port.createPool(year, memberShipIds),
  };
}

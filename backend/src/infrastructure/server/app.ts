import express from 'express';
import cors from 'cors';
import { createRouteRouter } from '../../adapters/inbound/http/routeRouter';
import { createComplianceRouter } from '../../adapters/inbound/http/complianceRouter';
import { createBankingRouter } from '../../adapters/inbound/http/bankingRouter';
import { createPoolingRouter } from '../../adapters/inbound/http/poolingRouter';
import { RouteService } from '../../core/application/RouteService';
import { ComplianceService } from '../../core/application/ComplianceService';
import { BankingService } from '../../core/application/BankingService';
import { PoolingService } from '../../core/application/PoolingService';
import { InMemoryRouteRepository } from '../../adapters/outbound/postgres/InMemoryRouteRepository';
import {
  InMemoryShipComplianceRepository,
  InMemoryBankRepository,
  InMemoryPoolRepository,
} from '../../adapters/outbound/postgres/InMemoryRepositories';

export function createApp() {
  // ─── Compose dependencies (Hexagonal wiring) ────────────────────────────────
  const routeRepo = new InMemoryRouteRepository();
  const complianceRepo = new InMemoryShipComplianceRepository();
  const bankRepo = new InMemoryBankRepository();
  const poolRepo = new InMemoryPoolRepository();

  const routeService = new RouteService(routeRepo);
  const complianceService = new ComplianceService(routeRepo, complianceRepo, bankRepo);
  const bankingService = new BankingService(bankRepo, complianceRepo);
  const poolingService = new PoolingService(complianceRepo, bankRepo, poolRepo);

  // ─── Express app ─────────────────────────────────────────────────────────────
  const app = express();
  app.use(cors());
  app.use(express.json());

  app.get('/health', (_req, res) => res.json({ status: 'ok', timestamp: new Date().toISOString() }));

  app.use('/routes', createRouteRouter(routeService));
  app.use('/compliance', createComplianceRouter(complianceService));
  app.use('/banking', createBankingRouter(bankingService));
  app.use('/pools', createPoolingRouter(poolingService));

  return app;
}

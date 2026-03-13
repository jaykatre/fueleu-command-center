import { Router, Request, Response } from 'express';
import type { IComplianceService } from '../../../core/ports';

export function createComplianceRouter(complianceService: IComplianceService): Router {
  const router = Router();

  // GET /compliance/cb?shipId=&year=
  router.get('/cb', async (req: Request, res: Response) => {
    try {
      const { shipId, year } = req.query;
      if (!shipId || !year) {
        return res.status(400).json({ error: 'shipId and year are required' });
      }
      const result = await complianceService.computeAndStoreCB(
        String(shipId),
        Number(year)
      );
      return res.json({ data: result });
    } catch (err) {
      return res.status(400).json({ error: String(err) });
    }
  });

  // GET /compliance/adjusted-cb?shipId=&year=
  router.get('/adjusted-cb', async (req: Request, res: Response) => {
    try {
      const { shipId, year } = req.query;
      if (!shipId || !year) {
        return res.status(400).json({ error: 'shipId and year are required' });
      }
      const adjustedCB = await complianceService.getAdjustedCB(
        String(shipId),
        Number(year)
      );
      return res.json({ data: { shipId, year: Number(year), adjustedCB } });
    } catch (err) {
      return res.status(400).json({ error: String(err) });
    }
  });

  return router;
}

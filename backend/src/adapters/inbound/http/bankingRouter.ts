import { Router, Request, Response } from 'express';
import type { IBankingService } from '../../../core/ports';

export function createBankingRouter(bankingService: IBankingService): Router {
  const router = Router();

  // GET /banking/records?shipId=&year=
  router.get('/records', async (req: Request, res: Response) => {
    try {
      const { shipId, year } = req.query;
      if (!shipId || !year) {
        return res.status(400).json({ error: 'shipId and year are required' });
      }
      const records = await bankingService.getRecords(String(shipId), Number(year));
      return res.json({ data: records });
    } catch (err) {
      return res.status(400).json({ error: String(err) });
    }
  });

  // POST /banking/bank  { shipId, year }
  router.post('/bank', async (req: Request, res: Response) => {
    try {
      const { shipId, year } = req.body as { shipId: string; year: number };
      if (!shipId || !year) {
        return res.status(400).json({ error: 'shipId and year are required' });
      }
      const result = await bankingService.bankSurplus(shipId, Number(year));
      return res.json({ data: result });
    } catch (err) {
      return res.status(400).json({ error: String(err) });
    }
  });

  // POST /banking/apply  { shipId, year, amount }
  router.post('/apply', async (req: Request, res: Response) => {
    try {
      const { shipId, year, amount } = req.body as { shipId: string; year: number; amount: number };
      if (!shipId || !year || amount === undefined) {
        return res.status(400).json({ error: 'shipId, year, and amount are required' });
      }
      const result = await bankingService.applyBanked(shipId, Number(year), Number(amount));
      return res.json({ data: result });
    } catch (err) {
      return res.status(400).json({ error: String(err) });
    }
  });

  return router;
}

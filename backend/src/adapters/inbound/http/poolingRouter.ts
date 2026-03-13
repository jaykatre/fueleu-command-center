import { Router, Request, Response } from 'express';
import type { IPoolingService } from '../../../core/ports';

export function createPoolingRouter(poolingService: IPoolingService): Router {
  const router = Router();

  // POST /pools  { year, memberShipIds: string[] }
  router.post('/', async (req: Request, res: Response) => {
    try {
      const { year, memberShipIds } = req.body as { year: number; memberShipIds: string[] };

      if (!year || !Array.isArray(memberShipIds) || memberShipIds.length === 0) {
        return res.status(400).json({ error: 'year and memberShipIds[] are required' });
      }

      const result = await poolingService.createPool(Number(year), memberShipIds);

      if (!result.valid) {
        return res.status(422).json({ error: result.reason, data: result });
      }

      return res.status(201).json({ data: result });
    } catch (err) {
      return res.status(500).json({ error: String(err) });
    }
  });

  return router;
}

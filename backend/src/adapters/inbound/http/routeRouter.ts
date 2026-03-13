import { Router, Request, Response } from 'express';
import type { IRouteService } from '../../../core/ports';

export function createRouteRouter(routeService: IRouteService): Router {
  const router = Router();

  // GET /routes
  router.get('/', async (_req: Request, res: Response) => {
    try {
      const routes = await routeService.getAllRoutes();
      res.json({ data: routes });
    } catch (err) {
      res.status(500).json({ error: String(err) });
    }
  });

  // GET /routes/comparison — must come before /:id
  router.get('/comparison', async (_req: Request, res: Response) => {
    try {
      const comparison = await routeService.getComparison();
      res.json({ data: comparison });
    } catch (err) {
      res.status(400).json({ error: String(err) });
    }
  });

  // POST /routes/:id/baseline
  router.post('/:id/baseline', async (req: Request, res: Response) => {
    try {
      const { id } = req.params;
      await routeService.setBaseline(id);
      res.json({ message: `Route ${id} set as baseline` });
    } catch (err) {
      res.status(400).json({ error: String(err) });
    }
  });

  return router;
}

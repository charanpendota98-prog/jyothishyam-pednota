import { Router } from 'express';
import { AgentValidationError } from '../agents/validation.ts';
import { buildPremiumConsultation } from './consultationEngine.ts';

export function createPremiumRouter(build = buildPremiumConsultation, now: () => number = Date.now) {
  const premiumRouter = Router();
  premiumRouter.use((_req, res, next) => { res.setHeader('Cache-Control', 'no-store'); next(); });
  let start = now();
  let attempts = 0;
  let active = 0;
  premiumRouter.post('/report', async (req, res) => {
    if (now() - start >= 60_000) { start = now(); attempts = 0; }
    if (attempts >= 20 || active >= 2) {
      res.setHeader('Retry-After', active >= 2 ? '2' : String(Math.max(1, Math.ceil((start + 60_000 - now()) / 1000))));
      return res.status(429).json({ error: 'Consultation capacity reached. Please retry shortly.' });
    }
    attempts++; active++;
    const controller = new AbortController();
    const onClose = () => { if (!res.writableEnded) controller.abort(); };
    res.on('close', onClose);
    try {
      const report = await build(req.body, controller.signal);
      if (!res.destroyed) res.json(report);
    } catch (error) {
      if (controller.signal.aborted || res.destroyed) return;
      if (error instanceof AgentValidationError) return res.status(400).json({ error: error.message });
      res.status(500).json({ error: 'Consultation could not be completed. Verify the birth details or retry.' });
    } finally { active--; res.off('close', onClose); }
  });

  return premiumRouter;
}
export const premiumRouter = createPremiumRouter();

import { Router } from 'express';
import { AGENT_CATALOG } from './catalog.ts';
import { runAgentWorkflow } from './orchestrator.ts';
import { AgentValidationError } from './validation.ts';

export function createAgentRouter(run = runAgentWorkflow, now: () => number = Date.now) {
  const agentRouter = Router();
  agentRouter.use((_req, res, next) => {
    // Results contain birth details. Never allow shared caches to retain them.
    res.setHeader('Cache-Control', 'no-store');
    next();
  });
  agentRouter.get('/catalog', (_req, res) => res.json(AGENT_CATALOG));

  // A bounded, per-process admission budget for this CPU-based endpoint. It is
  // intentionally not a distributed rate limiter or an authentication boundary.
  let windowStart = now();
  let requests = 0;
  let active = 0;
  agentRouter.post('/run', async (req, res) => {
    if (now() - windowStart >= 60_000) { windowStart = now(); requests = 0; }
    if (requests >= 60 || active >= 2) {
      res.setHeader('Retry-After', active >= 2 ? '2' : String(Math.max(1, Math.ceil((windowStart + 60_000 - now()) / 1000))));
      return res.status(429).json({ error: 'Agent run capacity or budget reached. Please retry shortly.' });
    }
    requests++; active++;
    const controller = new AbortController();
    const onClose = () => { if (!res.writableEnded) controller.abort(); };
    res.on('close', onClose);
    try {
      const result = await run(req.body, controller.signal);
      if (!res.destroyed) res.json(result);
    } catch (error) {
      if (controller.signal.aborted || res.destroyed) return;
      if (error instanceof AgentValidationError) return res.status(400).json({ error: error.message });
      console.error('[agents] Workflow could not complete.');
      res.status(500).json({ error: 'The agent workflow could not complete. Please retry.' });
    } finally {
      active--; res.off('close', onClose);
    }
  });

  return agentRouter;
}
export const agentRouter = createAgentRouter();

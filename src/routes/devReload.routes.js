import { Router } from 'express';

// Development only. Each server start has a new id; the browser reloads when it changes.
export function devReloadRoutes() {
  const router = Router();
  const startId = Date.now();
  router.get('/reload', (req, res) => {
    res.writeHead(200, { 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-store' });
    res.write(`retry: 500\ndata: ${startId}\n\n`);
  });
  return router;
}

import { Router } from 'express';
import { jsonBody } from '../middleware/jsonBody.js';

// Mounted at /api/public. Open to every origin, without cookies.
export function publicRoutes(controller) {
  const router = Router();
  router.use((req, res, next) => {
    res.set('Access-Control-Allow-Origin', '*');
    next();
  });
  router.get('/main-site', controller.mainSite);
  router.get('/ads', controller.ads);
  // sdk.js sends text/plain so that browsers skip the CORS preflight.
  router.post('/view', jsonBody({ limit: '4kb', type: '*/*' }), controller.view);
  return router;
}

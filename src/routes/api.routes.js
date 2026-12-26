import { Router } from 'express';
import { jsonBody } from '../middleware/jsonBody.js';
import { requireAuth } from '../middleware/requireAuth.js';
import { requireJson } from '../middleware/requireJson.js';
import { authRoutes } from './auth.routes.js';
import { crudRoutes } from './crud.routes.js';
import { domainRoutes } from './domain.routes.js';
import { urlRoutes } from './url.routes.js';

// Admin API, mounted at /api/v1.
export function apiRoutes({ services, controllers }) {
  const router = Router();
  router.use(requireJson, jsonBody({ limit: '32kb' }));
  router.use('/auth', authRoutes({ controller: controllers.auth, auth: services.auth }));

  router.use(requireAuth(services.auth)); // everything below needs a login
  router.get('/dashboard/stats', controllers.stats.summary);
  router.get('/analytics/:shortCode', controllers.analytics.forLink);
  router.use('/urls', urlRoutes(controllers.urls));
  router.use('/domains', domainRoutes(controllers.domains));
  router.use('/sites', crudRoutes(controllers.sites));
  router.use('/ads', crudRoutes(controllers.ads));
  return router;
}

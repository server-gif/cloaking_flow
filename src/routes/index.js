import express, { Router } from 'express';
import { fileURLToPath } from 'node:url';
import { APP_NAME } from '../utils/probeDomain.js';
import { devReloadRoutes } from './devReload.routes.js';
import { apiRoutes } from './api.routes.js';
import { publicRoutes } from './public.routes.js';
import { redirectRoutes } from './redirect.routes.js';

const publicDir = fileURLToPath(new URL('../../public', import.meta.url));

export function routes({ services, controllers }) {
  const router = Router();

  // "/" is the public home page (public/index.html); the dashboard lives here.
  router.get(['/login', '/admin'], (req, res) => {
    res.set({ 'Cache-Control': 'no-cache', 'X-Content-Type-Options': 'nosniff', 'X-Frame-Options': 'DENY' });
    res.sendFile('dashboard.html', { root: publicDir, cacheControl: false });
  });
  router.use(express.static(publicDir, {
    cacheControl: false,
    setHeaders(res, path) {
      res.set({ 'Cache-Control': 'no-cache', 'X-Content-Type-Options': 'nosniff' });
      if (path.endsWith('.html')) res.set('X-Frame-Options', 'DENY');
    },
  }));
  router.get('/health', (req, res) => res.json({
    app: APP_NAME,
    status: 'healthy',
    timestamp: Math.floor(Date.now() / 1000),
    version: '1.0.0',
  }));

  if (process.env.NODE_ENV === 'development') router.use('/__dev', devReloadRoutes());

  router.use('/api', (req, res, next) => {
    res.set('Cache-Control', 'no-store');
    next();
  });
  router.use('/api/public', publicRoutes(controllers.public));
  router.use('/api/v1', apiRoutes({ services, controllers }));
  router.use(redirectRoutes(controllers.redirect)); // last: /{short_code} matches any single word
  return router;
}

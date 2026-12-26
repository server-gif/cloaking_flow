import { Router } from 'express';
import { createLoginLimiter } from '../middleware/loginLimiter.js';
import { requireAuth } from '../middleware/requireAuth.js';

export function authRoutes({ controller, auth }) {
  const router = Router();
  const limiter = createLoginLimiter();
  router.post('/register', limiter, controller.register);
  router.post('/login', limiter, controller.login);
  router.post('/logout', controller.logout);
  router.post('/change-password', requireAuth(auth), limiter, controller.changePassword);
  router.get('/me', requireAuth(auth), controller.me);
  return router;
}

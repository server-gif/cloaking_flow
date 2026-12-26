import { Router } from 'express';
import { numericId } from '../middleware/numericId.js';

export function domainRoutes(controller) {
  const router = Router();
  router.param('id', numericId);
  router.route('/').get(controller.list).post(controller.create);
  router.get('/activity', controller.activity);
  router.post('/:id/verify', controller.verify);
  router.delete('/:id', controller.remove);
  return router;
}

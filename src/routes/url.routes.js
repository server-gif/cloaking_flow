import { Router } from 'express';
import { numericId } from '../middleware/numericId.js';

export function urlRoutes(controller) {
  const router = Router();
  router.param('id', numericId);
  router.route('/').get(controller.list).post(controller.create);
  router.route('/:id').get(controller.get).put(controller.update).delete(controller.remove);
  router.put('/:id/toggle', controller.toggle);
  return router;
}

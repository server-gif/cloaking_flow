import { Router } from 'express';
import { numericId } from '../middleware/numericId.js';

export function crudRoutes(controller) {
  const router = Router();
  router.param('id', numericId);
  router.route('/').get(controller.list).post(controller.create);
  router.route('/:id').put(controller.update).delete(controller.remove);
  return router;
}

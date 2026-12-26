import { notFound } from '../utils/HttpError.js';

// Used with router.param: turns /:id into the number req.id.
export function numericId(req, res, next, value) {
  if (!/^\d{1,15}$/.test(value)) throw notFound();
  req.id = Number(value);
  next();
}

import { HttpError } from '../utils/HttpError.js';

// Forms on other sites cannot send this content type, which blocks CSRF.
export function requireJson(req, res, next) {
  if (['POST', 'PUT'].includes(req.method) && req.path !== '/auth/logout'
    && !req.get('content-type')?.startsWith('application/json')) {
    throw new HttpError(415, 'Send application/json');
  }
  next();
}

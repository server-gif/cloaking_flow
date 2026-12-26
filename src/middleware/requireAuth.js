import { HttpError } from '../utils/HttpError.js';

export const requireAuth = (auth) => (req, res, next) => {
  req.sessionToken = req.get('authorization')?.match(/^Bearer (.+)$/)?.[1] ?? req.cookies.session;
  req.admin = auth.findBySession(req.sessionToken);
  if (!req.admin) throw new HttpError(401, 'missing authorization header or cookie');
  next();
};

import { rateLimit } from 'express-rate-limit';
import { HttpError } from '../utils/HttpError.js';

export const createLoginLimiter = () => rateLimit({
  windowMs: 15 * 60_000,
  limit: 10,
  skipSuccessfulRequests: true, // only failed attempts count
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  handler: (req, res, next) => next(new HttpError(429, 'Too many attempts, try again in 15 minutes')),
});

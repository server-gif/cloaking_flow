import cookieParser from 'cookie-parser';
import express from 'express';
import { createContainer } from './container.js';
import { errorHandler } from './middleware/errorHandler.js';
import { routes } from './routes/index.js';
import { notFound } from './utils/HttpError.js';
import { probeDomain } from './utils/probeDomain.js';

export function createApp({ db, inviteCode, secureCookie = false, probe = probeDomain }) {
  if (!inviteCode || inviteCode.length < 8) throw new Error('ADMIN_INVITE_CODE must be at least 8 characters');

  const app = express();
  app.disable('x-powered-by');
  app.use(cookieParser());
  app.use(routes(createContainer({ db, inviteCode, secureCookie, probe })));
  app.use(() => { throw notFound(); });
  app.use(errorHandler);
  return app;
}

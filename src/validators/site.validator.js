import { flag, httpUrl, text } from './common.js';

export const parseSite = (body, current) => ({
  name: text(body, 'name'),
  niche: text(body, 'niche', 50),
  url: httpUrl(body, 'url'),
  is_main: flag(body.is_main, current.is_main),
  is_active: flag(body.is_active, current.is_active),
});

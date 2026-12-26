import { randomUUID } from 'node:crypto';

const YEAR_MS = 365 * 86_400_000;
const MONTH_MS = 30 * 86_400_000;

export function createRedirectController({ links, events }) {
  return {
    // Every visitor follows the same rule: each visit moves to the next website in the list.
    open(req, res) {
      const found = links.findTargets(req.params.code, req.userDataset);
      if (!found) return res.status(400).json({ error: 'Invalid short code', status: 'Bad Request' });
      const { link, targets } = found;

      const visitorId = /^[\w-]{36}$/.test(req.cookies.vid ?? '') ? req.cookies.vid : randomUUID();
      const turnCookie = `turn_${link.id}`;
      const turn = Math.max(Number.parseInt(req.cookies[turnCookie], 10) || 0, 0);
      const target = targets[turn % targets.length];

      const params = new URL(req.originalUrl, 'http://localhost').searchParams;
      const location = new URL(target.url);
      for (const [key, value] of params) location.searchParams.append(key, value);

      events.record({
        kind: 'click',
        siteId: target.id,
        linkId: link.id,
        visitorId,
        params,
        referrer: req.get('referer'),
        userAgent: req.get('user-agent'),
        host: req.hostname,
        country: req.get('cf-ipcountry'), // set when the server is behind Cloudflare
      });

      const cookie = { httpOnly: true, sameSite: 'lax', path: '/' };
      res.cookie('vid', visitorId, { ...cookie, maxAge: YEAR_MS });
      res.cookie(turnCookie, String((turn + 1) % targets.length), { ...cookie, maxAge: MONTH_MS });
      return res.set('Cache-Control', 'no-store').location(location.href).status(302).end();
    },
  };
}

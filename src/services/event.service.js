import { detectSource, isBot } from '../utils/trafficSource.js';
import { parseUserAgent } from '../utils/userAgent.js';

export function createEventService(db) {
  return {
    // Bots are not counted.
    record({ kind, siteId = null, linkId = null, visitorId, params, referrer = '', userAgent, host = '', country = '' }) {
      if (isBot(userAgent)) return;
      const { deviceType, os, browser } = parseUserAgent(userAgent);
      db.prepare(
        `INSERT INTO events (kind, site_id, link_id, visitor_id, source, device_type, os, browser, referer, country, host, campaign)
         VALUES (?,?,?,?,?,?,?,?,?,?,?,?)`,
      ).run(
        kind, siteId, linkId, visitorId, detectSource(params, referrer), deviceType, os, browser,
        referrer.slice(0, 300) || null,
        /^[A-Za-z]{2}$/.test(country) ? country.toUpperCase() : null,
        host.toLowerCase() || null,
        params.get('utm_campaign')?.slice(0, 100) ?? null,
      );
    },
  };
}

import { notFound } from '../utils/HttpError.js';

// Endpoints called by sdk.js from your websites.
export function createPublicController({ sites, ads, events }) {
  const siteByKey = (key) => {
    const site = sites.findActiveByKey(String(key ?? ''));
    if (!site) throw notFound('Unknown site');
    return site;
  };

  return {
    // Lets the home page use sdk.js without a hard-coded site key.
    mainSite(req, res) {
      res.json({ data: sites.findMain() ?? null });
    },
    ads(req, res) {
      res.json({ data: ads.forSite(siteByKey(req.query.site).id) });
    },
    view(req, res) {
      const { site, visitor_id: visitorId, page_url: pageUrl, referrer } = req.body;
      let params = new URLSearchParams();
      try { params = new URL(String(pageUrl)).searchParams; } catch { /* keep empty */ }
      events.record({
        kind: 'view',
        siteId: siteByKey(site).id,
        visitorId: String(visitorId ?? '').slice(0, 64) || 'unknown',
        params,
        referrer: String(referrer ?? ''),
        userAgent: req.get('user-agent'),
        host: req.hostname,
        country: req.get('cf-ipcountry'),
      });
      res.status(204).end();
    },
  };
}

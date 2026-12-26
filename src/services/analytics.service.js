import { invalid, notFound } from '../utils/HttpError.js';

export function createAnalyticsService(db, { links }) {
  return {
    forLink(shortCode, days) {
      if (![7, 30, 90].includes(days)) throw invalid('days', '7, 30 or 90');
      const link = links.findByCode(shortCode);
      if (!link) throw notFound('Link not found');
      const where = `link_id = ? AND kind = 'click' AND created_at >= datetime('now','-${days} days')`;
      const all = (sql) => db.prepare(sql).all(link.id);
      const grouped = (column, alias) => all(
        `SELECT ${column} AS ${alias}, COUNT(*) AS clicks FROM events
         WHERE ${where} AND ${column} IS NOT NULL GROUP BY ${column} ORDER BY clicks DESC LIMIT 10`,
      );
      return {
        link: { short_code: link.short_code, name: link.name },
        stats: db.prepare(
          `SELECT COUNT(*) AS total_clicks, COUNT(DISTINCT visitor_id) AS unique_visitors,
                  IFNULL(SUM(device_type='mobile'),0) AS mobile_clicks,
                  IFNULL(SUM(device_type='desktop'),0) AS desktop_clicks,
                  IFNULL(SUM(device_type='tablet'),0) AS tablet_clicks
           FROM events WHERE ${where}`,
        ).get(link.id),
        top_countries: grouped('country', 'country'),
        domains: grouped('host', 'host'),
        campaigns: grouped('campaign', 'campaign_id'),
        sources: grouped('source', 'source'),
        recent_clicks: all(
          `SELECT id, created_at AS clicked_at, country, device_type, os, browser, referer
           FROM events WHERE ${where} ORDER BY id DESC LIMIT 50`,
        ).map((row) => ({ ...row, clicked_at: `${row.clicked_at.replace(' ', 'T')}Z` })),
      };
    },
  };
}

import { invalid } from '../utils/HttpError.js';

// [from, to) in UTC, written as SQLite expressions.
const RANGES = {
  today: ["datetime('now','start of day')", "datetime('now','+1 day')"],
  yesterday: ["datetime('now','start of day','-1 day')", "datetime('now','start of day')"],
  '7d': ["datetime('now','-7 days')", "datetime('now','+1 day')"],
  '30d': ["datetime('now','-30 days')", "datetime('now','+1 day')"],
};

export function createStatsService(db) {
  function clicksPerDay() {
    const rows = db.prepare(
      `SELECT date(created_at) AS date, COUNT(*) AS clicks FROM events
       WHERE kind = 'click' AND created_at >= date('now','-6 days') GROUP BY date(created_at)`,
    ).all();
    const found = new Map(rows.map((row) => [row.date, row.clicks]));
    return Array.from({ length: 7 }, (_, i) => {
      const date = new Date(Date.now() - (6 - i) * 86_400_000).toISOString().slice(0, 10);
      return { date, clicks: found.get(date) ?? 0 };
    });
  }

  return {
    summary(range) {
      if (!Object.hasOwn(RANGES, range)) throw invalid('range', 'today, yesterday, 7d or 30d');
      const [from, to] = RANGES[range];
      const within = (column) => `${column} >= ${from} AND ${column} < ${to}`;
      const where = within('created_at');
      const devices = db.prepare(
        `SELECT device_type, COUNT(*) AS total FROM events WHERE ${where} AND device_type IS NOT NULL GROUP BY device_type`,
      ).all();
      return {
        ...db.prepare('SELECT COUNT(*) AS total_links, IFNULL(SUM(is_active),0) AS active_links FROM links').get(),
        ...db.prepare(
          `SELECT IFNULL(SUM(kind='view'),0) AS views, IFNULL(SUM(kind='click'),0) AS total_clicks,
                  COUNT(DISTINCT visitor_id) AS unique_visitors
           FROM events WHERE ${where}`,
        ).get(),
        clicks_7_days: clicksPerDay(),
        device_distribution: {
          mobile: 0, desktop: 0, tablet: 0,
          ...Object.fromEntries(devices.map((row) => [row.device_type, row.total])),
        },
        sites: db.prepare(
          `SELECT s.id, s.name, s.niche, COUNT(e.id) AS views, COUNT(DISTINCT e.visitor_id) AS unique_visitors
           FROM sites s LEFT JOIN events e ON e.site_id = s.id AND e.kind = 'view' AND ${within('e.created_at')}
           GROUP BY s.id ORDER BY views DESC, s.name`,
        ).all(),
        sources: db.prepare(
          `SELECT source, COUNT(*) AS events FROM events WHERE ${where} GROUP BY source ORDER BY events DESC`,
        ).all(),
      };
    },
  };
}

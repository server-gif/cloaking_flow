import { transaction } from '../db/index.js';
import { notFound } from '../utils/HttpError.js';
import { parseHost } from '../validators/domain.validator.js';

const HOUR = 3_600_000;
const iso = (sqlTime) => (sqlTime ? `${sqlTime.replace(' ', 'T')}Z` : null);
const sqlTime = (ms) => new Date(ms).toISOString().slice(0, 19).replace('T', ' ');

export function createDomainService(db, { probe }) {
  const find = (id) => {
    const domain = db.prepare('SELECT * FROM domains WHERE id = ?').get(id);
    if (!domain) throw notFound();
    return domain;
  };

  const toView = (domain) => ({
    id: domain.id,
    host: domain.host,
    verified_at: iso(domain.verified_at),
    created_at: iso(domain.created_at),
    link_count: db.prepare('SELECT COUNT(*) AS total FROM links WHERE domain_id = ?').get(domain.id).total,
  });

  function traffic(host, now) {
    const start = Math.floor(now / HOUR) * HOUR - 23 * HOUR;
    const count = (from, to) => db.prepare(
      `SELECT COUNT(*) AS total FROM events WHERE kind = 'click' AND host = ? AND created_at >= ? AND created_at < ?`,
    ).get(host, sqlTime(from), sqlTime(to)).total;
    const hourly = Array.from({ length: 24 }, (_, i) => count(start + i * HOUR, start + (i + 1) * HOUR));
    const current = count(now - 24 * HOUR, now + HOUR);
    const previous = count(now - 48 * HOUR, now - 24 * HOUR);
    const { last } = db.prepare(`SELECT MAX(created_at) AS last FROM events WHERE kind = 'click' AND host = ?`).get(host);

    let status = last ? 'quiet' : 'idle';
    if (current > 0) status = 'active';
    if (previous >= 10 && current < previous * 0.2) status = 'dropped';
    return {
      host, status, clicks_24h: current, clicks_prev_24h: previous,
      last_click_at: iso(last), hourly, hourly_start: new Date(start).toISOString(),
    };
  }

  return {
    list: () => db.prepare('SELECT * FROM domains ORDER BY host').all().map(toView),
    isVerified: (id) => Boolean(db.prepare('SELECT 1 FROM domains WHERE id = ? AND verified_at IS NOT NULL').get(id)),
    create(body) {
      const host = parseHost(body);
      return transaction(db, () => {
        const { lastInsertRowid } = db.prepare('INSERT INTO domains (host) VALUES (?)').run(host);
        return toView(find(lastInsertRowid));
      });
    },
    // A domain is verified when it reaches this application's /health address.
    async verify(id) {
      const { host } = find(id);
      const reason = await probe(host);
      db.prepare(`UPDATE domains SET verified_at = ${reason ? 'NULL' : "datetime('now')"} WHERE id = ?`).run(id);
      return { verified: !reason, reason: reason ?? '', domain: toView(find(id)) };
    },
    remove(id) {
      find(id);
      db.prepare('DELETE FROM domains WHERE id = ?').run(id);
    },
    activity(primaryHost) {
      const now = Date.now();
      const hosts = new Set([primaryHost, ...db.prepare('SELECT host FROM domains ORDER BY host').all().map((d) => d.host)]);
      return [...hosts].map((host) => traffic(host, now));
    },
  };
}

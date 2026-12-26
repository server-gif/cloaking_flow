import { transaction } from '../db/index.js';
import { invalid, notFound } from '../utils/HttpError.js';
import { randomToken } from '../utils/crypto.js';
import { parseLink } from '../validators/link.validator.js';

// Accepted ?sort= values and the SQL each one stands for.
const SORTABLE = { short_code: 'short_code', click_count: 'click_count', created_at: 'l.created_at', is_active: 'l.is_active' };

const SELECT = `
  SELECT l.id, l.slug AS short_code, l.name, l.original_url, l.expires_at, l.domain_id, l.is_active,
         l.created_at, d.host AS domain_host,
         (SELECT COUNT(*) FROM events e WHERE e.link_id = l.id AND e.kind = 'click') AS click_count
  FROM links l LEFT JOIN domains d ON d.id = l.domain_id`;

export function createLinkService(db, { sites, domains }) {
  const toView = (link) => ({
    ...link,
    created_at: `${link.created_at.replace(' ', 'T')}Z`,
    site_ids: db.prepare('SELECT site_id FROM link_sites WHERE link_id = ? ORDER BY position')
      .all(link.id).map((row) => row.site_id),
  });

  const find = (id) => {
    const link = db.prepare(`${SELECT} WHERE l.id = ?`).get(id);
    if (!link) throw notFound();
    return toView(link);
  };

  function newCode() {
    let code;
    do code = randomToken(5, 'base64url');
    while (db.prepare('SELECT 1 FROM links WHERE slug = ?').get(code));
    return code;
  }

  function save(body, id) {
    const current = id ? find(id) : { is_active: 1 };
    const link = parseLink(body, current);
    if (!link.site_ids.every(sites.exists)) throw invalid('site_ids', 'Unknown website');
    if (link.domain_id && !domains.isVerified(link.domain_id)) throw invalid('domain_id', 'Select a verified domain');
    const code = link.short_code ?? current.short_code ?? newCode();

    return transaction(db, () => {
      const values = [code, link.name, link.original_url, link.expires_at, link.domain_id, link.is_active];
      let linkId = id;
      if (id) {
        db.prepare('UPDATE links SET slug=?, name=?, original_url=?, expires_at=?, domain_id=?, is_active=? WHERE id=?')
          .run(...values, id);
        db.prepare('DELETE FROM link_sites WHERE link_id = ?').run(id);
      } else {
        linkId = db.prepare('INSERT INTO links (slug, name, original_url, expires_at, domain_id, is_active) VALUES (?,?,?,?,?,?)')
          .run(...values).lastInsertRowid;
      }
      const insert = db.prepare('INSERT INTO link_sites (link_id, site_id, position) VALUES (?,?,?)');
      link.site_ids.forEach((siteId, position) => insert.run(linkId, siteId, position));
      return find(linkId);
    });
  }

  return {
    list({ page = 1, limit = 15, search = '', sort = 'created_at', order = 'desc' }) {
      const size = Math.min(Math.max(Math.trunc(Number(limit)) || 15, 1), 100);
      const number = Math.min(Math.max(Math.trunc(Number(page)) || 1, 1), 1_000_000);
      // Column names cannot be bound as parameters, so only known values are used.
      const column = Object.hasOwn(SORTABLE, sort) ? SORTABLE[sort] : SORTABLE.created_at;
      const direction = order === 'asc' ? 'ASC' : 'DESC';
      const term = `%${String(search).trim().replace(/[\\%_]/g, '\\$&')}%`;
      const where = `WHERE (l.slug LIKE ? ESCAPE '\\' OR l.name LIKE ? ESCAPE '\\' OR IFNULL(l.original_url,'') LIKE ? ESCAPE '\\')`;
      const { total } = db.prepare(`SELECT COUNT(*) AS total FROM links l ${where}`).get(term, term, term);
      const rows = db.prepare(`${SELECT} ${where} ORDER BY ${column} ${direction}, l.id ${direction} LIMIT ? OFFSET ?`)
        .all(term, term, term, size, (number - 1) * size);
      return { data: rows.map(toView), pagination: { total, page: number, limit: size } };
    },
    find,
    findByCode(code) {
      const link = db.prepare(`${SELECT} WHERE l.slug = ?`).get(code);
      return link && toView(link);
    },
    // Where an active, unexpired link can go: its websites in order, or its own URL.
    // findTargets(code, user) {
    //   console.log("🚀 ~ createLinkService ~ user:", user)
    //   console.log("🚀 ~ createLinkService ~ code:111", code)
    //   const link = db.prepare('SELECT * FROM links WHERE slug = ? AND is_active = 1').get(code);
    //   if (!link || (link.expires_at && link.expires_at <= new Date().toISOString())) return undefined;
    //   const rotation = db.prepare(
    //     `SELECT s.id, s.url, s.is_active FROM link_sites ls JOIN sites s ON s.id = ls.site_id
    //      WHERE ls.link_id = ? ORDER BY ls.position`,
    //   ).all(link.id);
    //   let targets = rotation.filter((site) => site.is_active);
    //   if (!targets.length && link.original_url) targets = [{ id: null, url: link.original_url }];
    //   return targets.length ? { link, targets } : undefined;
    // },




    findTargets(code, user) {

      // 1. Check link
      const link = db.prepare(
        'SELECT * FROM links WHERE slug = ? AND is_active = 1'
      ).get(code);

      if (
        !link ||
        (link.expires_at && link.expires_at <= new Date().toISOString())
      ) {
        return undefined;
      }

      // 2. Meta detection checks
      const meta = user?.metaDetection;

      const isAllowed =
        meta?.allowed === true &&
        meta?.byUserAgent === true &&
        meta?.spoofSuspected === false &&
        meta?.tests?.uaSignature === true &&
        meta?.tests?.mobileEngine === true &&
        ["Facebook", "Instagram", "WhatsApp"].includes(meta?.browser);

      // 3. If detection fails, do not provide external targets
      if (!isAllowed) {
        console.log("⛔ Meta detection failed - normal website");
        return undefined;
      }

      // 4. Get rotation URLs
      const rotation = db.prepare(`
    SELECT s.id, s.url, s.is_active
    FROM link_sites ls
    JOIN sites s ON s.id = ls.site_id
    WHERE ls.link_id = ?
    ORDER BY ls.position
  `).all(link.id);

      let targets = rotation.filter(site => site.is_active);

      // 5. Original URL fallback
      if (!targets.length && link.original_url) {
        targets = [{ id: null, url: link.original_url }];
      }

      return targets.length ? { link, targets } : undefined;
    },




    create: (body) => save(body),
    update: (id, body) => save(body, id),
    toggle(id, active) {
      find(id);
      if (typeof active !== 'boolean') throw invalid('is_active', 'Must be true or false');
      db.prepare('UPDATE links SET is_active = ? WHERE id = ?').run(Number(active), id);
      return find(id);
    },
    remove(id) {
      find(id);
      db.prepare('DELETE FROM links WHERE id = ?').run(id);
    },
  };
}

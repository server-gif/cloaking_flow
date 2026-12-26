import { transaction } from '../db/index.js';
import { notFound } from '../utils/HttpError.js';
import { randomToken } from '../utils/crypto.js';
import { parseSite } from '../validators/site.validator.js';

export function createSiteService(db) {
  const find = (id) => {
    const site = db.prepare('SELECT * FROM sites WHERE id = ?').get(id);
    if (!site) throw notFound();
    return site;
  };

  function save(body, id) {
    const site = parseSite(body, id ? find(id) : { is_main: 0, is_active: 1 });
    return transaction(db, () => {
      // Only one website can be the main one.
      if (site.is_main) db.exec('UPDATE sites SET is_main = 0');
      const values = [site.name, site.niche, site.url, site.is_main, site.is_active];
      if (id) {
        db.prepare('UPDATE sites SET name=?, niche=?, url=?, is_main=?, is_active=? WHERE id=?').run(...values, id);
        return find(id);
      }
      const { lastInsertRowid } = db
        .prepare('INSERT INTO sites (name, niche, url, is_main, is_active, site_key) VALUES (?,?,?,?,?,?)')
        .run(...values, randomToken(9, 'base64url'));
      return find(lastInsertRowid);
    });
  }

  return {
    list: () => db.prepare('SELECT * FROM sites ORDER BY niche, name').all(),
    exists: (id) => Boolean(db.prepare('SELECT 1 FROM sites WHERE id = ?').get(id)),
    findMain: () => db.prepare('SELECT site_key FROM sites WHERE is_main = 1 AND is_active = 1').get(),
    findActiveByKey: (key) => db.prepare('SELECT * FROM sites WHERE site_key = ? AND is_active = 1').get(key),
    create: (body) => save(body),
    update: (id, body) => save(body, id),
    remove(id) {
      find(id);
      db.prepare('DELETE FROM sites WHERE id = ?').run(id);
    },
  };
}

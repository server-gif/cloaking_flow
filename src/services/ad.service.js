import { transaction } from "../db/index.js";
import { invalid, notFound } from "../utils/HttpError.js";
import { parseAd } from "../validators/ad.validator.js";

export function createAdService(db, sites) {
  const toView = (ad) => ({ ...ad, sizes: JSON.parse(ad.sizes) });

  const find = (id) => {
    const ad = db.prepare("SELECT * FROM ads WHERE id = ?").get(id);
    if (!ad) throw notFound();
    return ad;
  };

  function save(body, id) {
    const ad = parseAd(body, id ? find(id) : { is_active: 1 });
    if (ad.site_id && !sites.exists(ad.site_id))
      throw invalid("site_id", "Unknown website");
    return transaction(db, () => {
      const values = [
        ad.slot_key,
        ad.site_id,
        ad.ad_unit_path,
        JSON.stringify(ad.sizes),
        ad.is_active,
      ];
      if (id) {
        db.prepare(
          "UPDATE ads SET slot_key=?, site_id=?, ad_unit_path=?, sizes=?, is_active=? WHERE id=?",
        ).run(...values, id);
        return toView(find(id));
      }
      const { lastInsertRowid } = db
        .prepare(
          "INSERT INTO ads (slot_key, site_id, ad_unit_path, sizes, is_active) VALUES (?,?,?,?,?)",
        )
        .run(...values);
      return toView(find(lastInsertRowid));
    });
  }

  return {
    list: () =>
      db
        .prepare("SELECT * FROM ads ORDER BY slot_key, site_id")
        .all()
        .map(toView),
    // A site specific ad replaces the default ad for the same slot, even when it is paused.
    forSite(siteId) {
      const rows = db
        .prepare(
          `SELECT slot_key, ad_unit_path, sizes, is_active FROM ads
         WHERE site_id = ? OR site_id IS NULL ORDER BY site_id IS NOT NULL`,
        )
        .all(siteId);
      const slots = new Map(rows.map((row) => [row.slot_key, row]));
      return [...slots.values()]
        .filter((ad) => ad.is_active)
        .map((ad) => ({
          slot_key: ad.slot_key,
          ad_unit_path: ad.ad_unit_path,
          sizes: JSON.parse(ad.sizes),
        }));
    },
    create: (body) => save(body),
    update: (id, body) => save(body, id),
    remove(id) {
      find(id);
      db.prepare("DELETE FROM ads WHERE id = ?").run(id);
    },
  };
}

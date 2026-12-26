export const schema = `
  PRAGMA journal_mode = WAL;
  PRAGMA foreign_keys = ON;

  CREATE TABLE IF NOT EXISTS admins (
    id INTEGER PRIMARY KEY,
    email TEXT NOT NULL UNIQUE,
    password_hash TEXT NOT NULL,
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  );
  CREATE TABLE IF NOT EXISTS sessions (
    token_hash TEXT PRIMARY KEY,
    admin_id INTEGER NOT NULL REFERENCES admins(id) ON DELETE CASCADE,
    expires_at INTEGER NOT NULL
  );
  CREATE TABLE IF NOT EXISTS sites (
    id INTEGER PRIMARY KEY,
    name TEXT NOT NULL,
    niche TEXT NOT NULL,
    url TEXT NOT NULL,
    site_key TEXT NOT NULL UNIQUE,
    is_main INTEGER NOT NULL DEFAULT 0,
    is_active INTEGER NOT NULL DEFAULT 1,
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  );
  CREATE TABLE IF NOT EXISTS links (
    id INTEGER PRIMARY KEY,
    slug TEXT NOT NULL UNIQUE,
    name TEXT NOT NULL,
    is_active INTEGER NOT NULL DEFAULT 1,
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  );
  CREATE TABLE IF NOT EXISTS link_sites (
    link_id INTEGER NOT NULL REFERENCES links(id) ON DELETE CASCADE,
    site_id INTEGER NOT NULL REFERENCES sites(id) ON DELETE CASCADE,
    position INTEGER NOT NULL,
    PRIMARY KEY (link_id, site_id)
  );
  CREATE TABLE IF NOT EXISTS ads (
    id INTEGER PRIMARY KEY,
    slot_key TEXT NOT NULL,
    site_id INTEGER REFERENCES sites(id) ON DELETE CASCADE,
    ad_unit_path TEXT NOT NULL,
    sizes TEXT NOT NULL,
    is_active INTEGER NOT NULL DEFAULT 1
  );
  -- one ad per slot and site; site_id NULL is the default for every site
  CREATE UNIQUE INDEX IF NOT EXISTS ads_slot_site ON ads (slot_key, IFNULL(site_id, 0));
  CREATE TABLE IF NOT EXISTS events (
    id INTEGER PRIMARY KEY,
    kind TEXT NOT NULL CHECK (kind IN ('view','click')),
    site_id INTEGER REFERENCES sites(id) ON DELETE CASCADE,
    link_id INTEGER REFERENCES links(id) ON DELETE SET NULL,
    visitor_id TEXT NOT NULL,
    source TEXT NOT NULL,
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  );
  CREATE INDEX IF NOT EXISTS events_lookup ON events (kind, created_at, site_id);
`;

export const domainsTable = `
  CREATE TABLE IF NOT EXISTS domains (
    id INTEGER PRIMARY KEY,
    host TEXT NOT NULL UNIQUE,
    verified_at TEXT,
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  );
`;

// Columns added after the first release. Existing databases get them on start.
export const addedColumns = {
  links: {
    original_url: 'TEXT',
    expires_at: 'TEXT',
    domain_id: 'INTEGER REFERENCES domains(id) ON DELETE SET NULL',
  },
  events: {
    device_type: 'TEXT',
    os: 'TEXT',
    browser: 'TEXT',
    referer: 'TEXT',
    country: 'TEXT',
    host: 'TEXT',
    campaign: 'TEXT',
  },
};

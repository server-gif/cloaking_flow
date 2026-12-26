import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { createApp } from '../src/app.js';
import { openDb } from '../src/db/index.js';

const invite = 'test-invite-code';
let server, base, session;

before(async () => {
  // Domain checks are faked so that tests need no network.
  const probe = async (host) => (host === 'go.example.com' ? undefined : 'unreachable');
  const app = createApp({ db: openDb(':memory:'), inviteCode: invite, probe });
  await new Promise((resolve) => { server = app.listen(0, resolve); });
  base = `http://127.0.0.1:${server.address().port}`;
});
after(() => server.close());

async function call(path, method = 'GET', body, headers = {}) {
  const res = await fetch(base + path, {
    method,
    redirect: 'manual',
    headers: { 'Content-Type': 'application/json', ...(session && { Cookie: session }), ...headers },
    body: body && JSON.stringify(body),
  });
  const text = await res.text();
  return { status: res.status, headers: res.headers, body: text && JSON.parse(text) };
}

const admin = { email: 'admin@example.com', password: 'long-password-1', invite_code: invite };

test('only invite code holders can register or log in', async () => {
  assert.equal((await call('/api/v1/sites')).status, 401);
  assert.equal((await call('/api/v1/auth/register', 'POST', { ...admin, invite_code: 'wrong' })).status, 403);
  const created = await call('/api/v1/auth/register', 'POST', admin);
  assert.equal(created.status, 201);
  assert.equal((await call('/api/v1/auth/login', 'POST', { ...admin, invite_code: 'wrong' })).status, 403);
  assert.equal((await call('/api/v1/auth/login', 'POST', { ...admin, password: 'nope-nope-nope' })).status, 401);
  const login = await call('/api/v1/auth/login', 'POST', admin);
  session = login.headers.get('set-cookie').split(';')[0];
  assert.equal((await call('/api/v1/auth/me')).body.data.email, admin.email);
});

test('links rotate the same way for every traffic source', async () => {
  const ids = [];
  for (const name of ['one', 'two']) {
    const res = await call('/api/v1/sites', 'POST', { name, niche: 'news', url: `https://${name}.example.com/` });
    ids.push(res.body.data.id);
  }
  assert.equal((await call('/api/v1/urls', 'POST', { name: 'promo', custom_alias: 'promo', site_ids: ids })).status, 201);

  for (const query of ['', '?fbclid=abc', '?gclid=xyz']) {
    let jar = '';
    const hosts = [];
    for (let i = 0; i < 3; i++) {
      const res = await call(`/go/promo${query}`, 'GET', undefined, { Cookie: jar });
      assert.equal(res.status, 302);
      hosts.push(new URL(res.headers.get('location')).hostname.split('.')[0]);
      jar = res.headers.getSetCookie().map((c) => c.split(';')[0]).join('; ');
    }
    assert.deepEqual(hosts, ['one', 'two', 'one']);
  }
});

test('ad changes reach websites and views are counted', async () => {
  const [site] = (await call('/api/v1/sites')).body.data;
  const ad = { slot_key: 'top', ad_unit_path: '/123/default', sizes: [[300, 250]] };
  const saved = (await call('/api/v1/ads', 'POST', ad)).body.data;
  const read = async () => (await call(`/api/public/ads?site=${site.site_key}`)).body.data;
  assert.equal((await read())[0].ad_unit_path, '/123/default');
  await call(`/api/v1/ads/${saved.id}`, 'PUT', { ...ad, ad_unit_path: '/123/changed' });
  assert.equal((await read())[0].ad_unit_path, '/123/changed');
  await call('/api/v1/ads', 'POST', { ...ad, site_id: site.id, ad_unit_path: '/123/own' });
  assert.equal((await read())[0].ad_unit_path, '/123/own');

  const view = { site: site.site_key, visitor_id: 'v1', page_url: site.url };
  assert.equal((await call('/api/public/view', 'POST', view)).status, 204);
  const stats = (await call('/api/v1/dashboard/stats?range=today')).body.data;
  assert.equal(stats.sites.find((s) => s.id === site.id).views, 1);
});

test('rejects bad input and cross-site form posts', async () => {
  const bad = await call('/api/v1/sites', 'POST', { name: 'x', niche: 'n', url: 'javascript:alert(1)' });
  assert.equal(bad.status, 400);
  assert.ok(bad.body.fields.url);
  const form = await call('/api/v1/sites', 'POST', {}, { 'Content-Type': 'text/plain' });
  assert.equal(form.status, 415);
});

test('public API is open to other origins and ignores bots', async () => {
  const [site] = (await call('/api/v1/sites')).body.data;
  const missing = await call('/api/public/ads?site=nope');
  assert.equal(missing.status, 404);
  assert.equal(missing.headers.get('access-control-allow-origin'), '*');

  const total = async () => (await call('/api/v1/dashboard/stats?range=7d')).body.data.views;
  const before = await total();
  const view = { site: site.site_key, visitor_id: 'v2', page_url: site.url };
  const bot = await call('/api/public/view', 'POST', view, { 'User-Agent': 'Googlebot', 'Content-Type': 'text/plain' });
  assert.equal(bot.status, 204);
  assert.equal(await total(), before);
  const person = await call('/api/public/view', 'POST', view, { 'Content-Type': 'text/plain' });
  assert.equal(person.headers.get('access-control-allow-origin'), '*');
  assert.equal(await total(), before + 1);
});

test('keeps query strings on redirect and reports errors consistently', async () => {
  const redirect = await call('/go/promo?utm_source=fb&x=1');
  assert.equal(new URL(redirect.headers.get('location')).search, '?utm_source=fb&x=1');
  assert.equal((await call('/go/missing')).status, 400);
  assert.equal((await call('/api/v1/nothing')).status, 404);
  assert.equal((await call('/api/v1/sites/abc', 'DELETE')).status, 404);
  assert.equal((await call('/api/v1/sites/999', 'DELETE')).status, 404);
  assert.equal((await call('/api/v1/dashboard/stats?range=year')).status, 400);
  const duplicate = await call('/api/v1/urls', 'POST', { custom_alias: 'promo', site_ids: [1] });
  assert.equal(duplicate.status, 409);

  const raw = (body) => fetch(`${base}/api/v1/sites`, {
    method: 'POST', headers: { 'Content-Type': 'application/json', Cookie: session }, body,
  });
  const broken = await raw('{oops');
  assert.deepEqual([broken.status, (await broken.json()).error], [400, 'Invalid JSON']);
  assert.equal((await raw(JSON.stringify({ name: 'x'.repeat(40_000) }))).status, 413);
});

test('creates, lists, edits, toggles and expires short links', async () => {
  assert.equal((await call('/api/v1/urls', 'POST', {})).status, 400);
  assert.equal((await call('/api/v1/urls', 'POST', { original_url: 'https://a.example.com/', custom_alias: 'health' })).status, 400);

  const created = (await call('/api/v1/urls', 'POST', { original_url: 'https://a.example.com/p?q=1' })).body.data;
  assert.match(created.short_code, /^[\w-]{7}$/);
  const open = () => call(`/${created.short_code}?utm_campaign=diwali`, 'GET', undefined,
    { 'User-Agent': 'Mozilla/5.0 (iPhone) Mobile Safari', 'cf-ipcountry': 'IN' });
  const redirect = await open();
  assert.equal(redirect.status, 302);
  assert.equal(redirect.headers.get('location'), 'https://a.example.com/p?q=1&utm_campaign=diwali');

  const found = (await call(`/api/v1/urls?search=${created.short_code}&sort=click_count`)).body;
  assert.equal(found.pagination.total, 1);
  assert.equal(found.data[0].click_count, 1);
  assert.equal((await call('/api/v1/urls?search=%25')).body.pagination.total, 0);
  const paged = (await call('/api/v1/urls?limit=1&page=2&sort=slug;drop&order=asc')).body;
  assert.equal(paged.data.length, 1);

  const report = (await call(`/api/v1/analytics/${created.short_code}?days=30`)).body.data;
  assert.equal(report.stats.total_clicks, 1);
  assert.equal(report.stats.mobile_clicks, 1);
  assert.deepEqual({ ...report.top_countries[0] }, { country: 'IN', clicks: 1 });
  assert.equal(report.campaigns[0].campaign_id, 'diwali');
  assert.equal(report.recent_clicks[0].os, 'iOS');
  assert.equal((await call('/api/v1/analytics/nope')).status, 404);
  assert.equal((await call(`/api/v1/analytics/${created.short_code}?days=8`)).status, 400);

  const path = `/api/v1/urls/${created.id}`;
  assert.equal((await call(`${path}?basic=1`)).body.data.url.short_code, created.short_code);
  assert.equal((await call(`${path}/toggle`, 'PUT', { is_active: false })).body.data.is_active, 0);
  assert.equal((await open()).status, 400);
  const edited = await call(path, 'PUT', { original_url: 'https://b.example.com/', is_active: true, expires_at: '2000-01-01T00:00:00Z' });
  assert.equal(edited.body.data.short_code, created.short_code);
  assert.equal((await open()).status, 400);

  const stats = (await call('/api/v1/dashboard/stats?range=today')).body.data;
  assert.equal(stats.clicks_7_days.length, 7);
  assert.ok(stats.total_links >= 2);
  assert.ok(stats.device_distribution.mobile >= 1);
  assert.equal((await call('/api/v1/dashboard/stats?range=yesterday')).body.data.total_clicks, 0);
});

test('manages custom domains', async () => {
  assert.equal((await call('/api/v1/domains', 'POST', { host: '127.0.0.1' })).status, 400);
  const domain = (await call('/api/v1/domains', 'POST', { host: 'Go.Example.com' })).body.data;
  assert.equal(domain.host, 'go.example.com');
  assert.equal((await call('/api/v1/domains', 'POST', { host: 'go.example.com' })).status, 409);

  const link = { original_url: 'https://a.example.com/', domain_id: domain.id };
  assert.equal((await call('/api/v1/urls', 'POST', link)).status, 400);
  assert.equal((await call(`/api/v1/domains/${domain.id}/verify`, 'POST', {})).body.data.verified, true);
  const created = (await call('/api/v1/urls', 'POST', link)).body.data;
  assert.equal(created.domain_host, 'go.example.com');

  const list = (await call('/api/v1/domains')).body.data;
  assert.equal(list.primary_host, '127.0.0.1');
  assert.equal(list.domains[0].link_count, 1);
  const [primary] = (await call('/api/v1/domains/activity')).body.data.hosts;
  assert.equal(primary.hourly.length, 24);
  assert.equal(primary.status, 'active');
  assert.equal(primary.hourly.reduce((a, b) => a + b, 0), primary.clicks_24h);

  assert.equal((await call(`/api/v1/domains/${domain.id}`, 'DELETE')).status, 200);
  assert.equal((await call(`/api/v1/urls/${created.id}`)).body.data.url.domain_id, null);
});

test('changes the password and signs out other devices', async () => {
  const other = (await call('/api/v1/auth/login', 'POST', admin)).headers.get('set-cookie').split(';')[0];
  const change = (old_password, new_password) =>
    call('/api/v1/auth/change-password', 'POST', { old_password, new_password });
  assert.equal((await change('wrong-password', 'another-password')).status, 400);
  assert.equal((await change(admin.password, 'short')).status, 400);
  assert.equal((await change(admin.password, 'another-password')).status, 200);
  assert.equal((await call('/api/v1/auth/me', 'GET', undefined, { Cookie: other })).status, 401);
  assert.equal((await call('/api/v1/auth/me')).status, 200);
  admin.password = 'another-password';
  const bearer = await call('/api/v1/auth/me', 'GET', undefined, { Cookie: '', Authorization: `Bearer ${session.split('=')[1]}` });
  assert.equal(bearer.status, 200);
});

test('upgrades a database created by the first version', async () => {
  const { DatabaseSync } = await import('node:sqlite');
  const { mkdtempSync, rmSync } = await import('node:fs');
  const { join } = await import('node:path');
  const { tmpdir } = await import('node:os');
  const dir = mkdtempSync(join(tmpdir(), 'sm-'));
  const file = join(dir, 'old.db');
  const old = new DatabaseSync(file);
  old.exec(`CREATE TABLE links (id INTEGER PRIMARY KEY, slug TEXT NOT NULL UNIQUE, name TEXT NOT NULL,
              is_active INTEGER NOT NULL DEFAULT 1, created_at TEXT NOT NULL DEFAULT (datetime('now')));
            INSERT INTO links (slug, name) VALUES ('old', 'Old link');`);
  old.close();
  openDb(file).close();
  const db = openDb(file); // a second start must not fail
  assert.equal(db.prepare('SELECT slug, original_url FROM links').get().slug, 'old');
  db.close();
  rmSync(dir, { recursive: true, force: true });
});

test('serves the dashboard, deletes records and logs out', async () => {
  const page = await fetch(`${base}/`);
  assert.equal(page.status, 200);
  assert.equal(page.headers.get('x-frame-options'), 'DENY');
  for (const file of ['js/app.js', 'style.css', 'sdk.js', 'health']) {
    assert.equal((await fetch(`${base}/${file}`)).status, 200, file);
  }
  const [link] = (await call('/api/v1/urls')).body.data;
  assert.equal((await call(`/api/v1/urls/${link.id}`, 'DELETE')).status, 200);
  assert.equal((await call('/api/v1/auth/logout', 'POST')).status, 200);
  assert.equal((await call('/api/v1/auth/me')).status, 401);
});

test('shows the home page at / and the dashboard at /login', async () => {
  const html = async (path) => (await fetch(base + path)).text();
  assert.match(await html('/'), /href="\/login"/);
  for (const path of ['/login', '/admin']) assert.match(await html(path), /id="auth"/);
  for (const file of ['home.css', 'js/home.js']) assert.equal((await fetch(`${base}/${file}`)).status, 200, file);
  assert.equal((await call('/api/public/main-site')).body.data, null);

  session = (await call('/api/v1/auth/login', 'POST', admin)).headers.get('set-cookie').split(';')[0];
  const site = (await call('/api/v1/sites', 'POST', { name: 'Home', niche: 'main', url: base, is_main: true })).body.data;
  assert.equal((await call('/api/public/main-site')).body.data.site_key, site.site_key);
});

test('limits repeated login attempts', async () => {
  let last;
  for (let i = 0; i < 11; i++) last = await call('/api/v1/auth/login', 'POST', { ...admin, invite_code: 'guess' });
  assert.equal(last.status, 429);
});

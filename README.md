# Site Manager

Admin dashboard for managing several websites by niche, with rotation links,
view counts and central Google Ad Manager (GAM) tags. Built with Node.js 24+ and
Express; data is kept in SQLite.

## Run

    npm install
    cp .env.example .env     # then set ADMIN_INVITE_CODE
    npm start                # home page: http://localhost:3000, admin: /login
    npm run dev              # restarts and refreshes the browser on every change
    npm test

Register once with your email, a password and the invite code.

## Use

The home page at `/` is public and the same for every visitor. To count its visits
and show ads on it, add a website with this server's address, tick "main website",
and create an ad with the slot key `home_top`.

1. **Websites**: add each site with its niche. Copy its script tag into the site.
2. **Ads**: add a slot key and GAM ad unit, then put `<div data-ad="SLOT_KEY"></div>`
   on the page. An ad set for one website overrides the "All websites" ad.
3. **Links**: a short link `/{short_code}` opens its destination URL, or moves through
   the selected websites one visit at a time. Links can expire or be paused.
   Every visitor gets the same rule; the traffic source is only reported.
4. **Domains**: point a domain's DNS here, add it and press Verify.
5. **Overview / Stats**: views, clicks, visitors, devices and sources. Countries
   appear only when the server is behind Cloudflare.

## Code layout

    src/
      server.js       start the server
      app.js          Express setup
      container.js    connects db, services and controllers
      config/         environment settings
      db/             SQLite connection and schema
      routes/         URL paths
      middleware/     login check, rate limit, body parsing, errors
      controllers/    read the request, send the response
      services/       business rules and SQL
      validators/     input checks
      utils/          errors, password hashing, traffic source
    public/
      js/             dashboard: api, shared UI and one file per page
      sdk.js          script for your websites
    test/             API tests

## API

Errors look like `{ "error": "message", "fields": { "name": "message" } }`.
Admin calls need the session cookie, or `Authorization: Bearer <session token>`.

| Method | Path | Notes |
| --- | --- | --- |
| POST | /api/v1/auth/register, /login | `email, password, invite_code` |
| POST | /api/v1/auth/logout | |
| POST | /api/v1/auth/change-password | `old_password, new_password` |
| GET | /api/v1/auth/me | |
| GET | /api/v1/dashboard/stats | `range=today, yesterday, 7d, 30d` |
| GET, POST | /api/v1/urls | list takes `page, limit, search, sort, order` |
| GET, PUT, DELETE | /api/v1/urls/{id} | `original_url, site_ids, custom_alias, name, domain_id, expires_at, is_active` |
| PUT | /api/v1/urls/{id}/toggle | `is_active` |
| GET | /api/v1/analytics/{short_code} | `days=7, 30, 90` |
| GET, POST | /api/v1/domains | `host` |
| GET | /api/v1/domains/activity | |
| POST | /api/v1/domains/{id}/verify | |
| DELETE | /api/v1/domains/{id} | |
| GET, POST, PUT, DELETE | /api/v1/sites[/id] | `name, niche, url, is_main, is_active` |
| GET, POST, PUT, DELETE | /api/v1/ads[/id] | `slot_key, ad_unit_path, sizes, site_id, is_active` |
| GET | /api/public/ads?site=KEY | used by sdk.js |
| POST | /api/public/view | used by sdk.js |
| GET | /api/public/main-site | used by the home page |
| GET | /health | |
| GET | /, /login | home page, dashboard |
| GET | /{short_code} | redirect; `/go/{short_code}` also works |

Behind a reverse proxy, the login rate limit sees the proxy's address, so all
users share one limit.

import { createAnalyticsController } from './controllers/analytics.controller.js';
import { createDomainController } from './controllers/domain.controller.js';
import { createUrlController } from './controllers/url.controller.js';
import { createAnalyticsService } from './services/analytics.service.js';
import { createDomainService } from './services/domain.service.js';
import { createAuthController } from './controllers/auth.controller.js';
import { createCrudController } from './controllers/crud.controller.js';
import { createPublicController } from './controllers/public.controller.js';
import { createRedirectController } from './controllers/redirect.controller.js';
import { createStatsController } from './controllers/stats.controller.js';
import { createAdService } from './services/ad.service.js';
import { createAuthService } from './services/auth.service.js';
import { createEventService } from './services/event.service.js';
import { createLinkService } from './services/link.service.js';
import { createSiteService } from './services/site.service.js';
import { createStatsService } from './services/stats.service.js';

// Connects the database to services, and services to controllers.
export function createContainer({ db, inviteCode, secureCookie, probe }) {
  const sites = createSiteService(db);
  const domains = createDomainService(db, { probe });
  const links = createLinkService(db, { sites, domains });
  const services = {
    sites,
    domains,
    links,
    analytics: createAnalyticsService(db, { links }),
    auth: createAuthService(db, { inviteCode }),
    ads: createAdService(db, sites),
    events: createEventService(db),
    stats: createStatsService(db),
  };
  const controllers = {
    auth: createAuthController(services.auth, { secureCookie }),
    sites: createCrudController(services.sites),
    urls: createUrlController(services.links),
    domains: createDomainController(services.domains),
    analytics: createAnalyticsController(services.analytics),
    ads: createCrudController(services.ads),
    stats: createStatsController(services.stats),
    public: createPublicController(services),
    redirect: createRedirectController(services),
  };
  return { services, controllers };
}

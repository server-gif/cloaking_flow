import { listPage } from '../list.js';
import { badge, checkbox, chips, copyButton, externalLink, field, input, status, titled } from '../ui.js';

export const websites = {
  title: 'Websites',
  subtitle: 'Manage your websites by niche.',
  load: (param, reload) => listPage({
    path: 'sites',
    noun: 'website',
    reload,
    hint: 'Add your first website, then copy its script tag into the site.',
    headings: ['Website', 'Address', 'Status', 'Script tag'],
    nameOf: (s) => s.name,
    searchText: (s) => `${s.name} ${s.niche} ${s.url}`,
    cells: (s) => [
      titled(s.name, s.niche),
      externalLink(s.url),
      chips(s.is_main ? badge('Main', 'accent') : null, status(s.is_active)),
      copyButton(`<script async src="${location.origin}/sdk.js" data-site="${s.site_key}"></script>`, 'Copy tag'),
    ],
    fields: (site) => [
      field('Name', input('name', { value: site?.name ?? '', placeholder: 'Daily News', maxLength: 100 })),
      field('Niche', input('niche', { value: site?.niche ?? '', placeholder: 'news, health, finance', maxLength: 50 })),
      field('Website URL', input('url', { type: 'url', value: site?.url ?? '', placeholder: 'https://example.com' })),
      checkbox('is_main', 'This is my main website', Boolean(site?.is_main)),
      checkbox('is_active', 'Active', site ? Boolean(site.is_active) : true),
    ],
    toBody: (f) => ({ name: f.get('name'), niche: f.get('niche'), url: f.get('url'), is_main: f.has('is_main'), is_active: f.has('is_active') }),
  }),
};

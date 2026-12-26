import { listPage } from '../list.js';
import { badge, checkbox, chips, copyButton, el, field, input, select, status } from '../ui.js';

const sizeText = (sizes) => sizes.map((s) => s.join('x')).join(', ');
const siteName = (sites, id) => sites.find((s) => s.id === id)?.name ?? 'All websites';

export const ads = {
  title: 'Ads',
  subtitle: 'Change a Google Ad Manager tag once and every website picks it up.',
  load: (param, reload) => listPage({
    path: 'ads',
    noun: 'ad',
    reload,
    hint: 'Add a Google Ad Manager unit and place its slot on your pages.',
    headings: ['Slot', 'Ad unit', 'Sizes', 'Shown on', 'Status', 'Placement'],
    nameOf: (ad) => ad.slot_key,
    searchText: (ad, sites) => `${ad.slot_key} ${ad.ad_unit_path} ${siteName(sites, ad.site_id)}`,
    cells: (ad, sites) => [
      el('div', { className: 'primary-cell', textContent: ad.slot_key }),
      el('code', { textContent: ad.ad_unit_path }),
      chips(...ad.sizes.map((s) => badge(s.join('x')))),
      siteName(sites, ad.site_id),
      status(ad.is_active),
      copyButton(`<div data-ad="${ad.slot_key}"></div>`, 'Copy div'),
    ],
    fields: (ad, sites) => [
      field('Slot key', input('slot_key', { value: ad?.slot_key ?? '', placeholder: 'top_banner', maxLength: 40 })),
      field('GAM ad unit path', input('ad_unit_path', { value: ad?.ad_unit_path ?? '', placeholder: '/1234567/unit_name' })),
      field('Sizes', input('sizes', { value: ad ? sizeText(ad.sizes) : '', placeholder: '300x250, 336x280' }), 'Width x height, separated by commas.'),
      field('Show on', select('site_id', [['', 'All websites'], ...sites.map((s) => [s.id, s.name])], ad?.site_id ?? ''),
        'An ad for one website replaces the "All websites" ad in the same slot.'),
      checkbox('is_active', 'Active', ad ? Boolean(ad.is_active) : true),
    ],
    toBody: (f) => ({
      slot_key: f.get('slot_key'),
      ad_unit_path: f.get('ad_unit_path'),
      site_id: Number(f.get('site_id')) || null,
      sizes: f.get('sizes').split(',').map((s) => s.trim().toLowerCase().split('x').map(Number)),
      is_active: f.has('is_active'),
    }),
  }),
};

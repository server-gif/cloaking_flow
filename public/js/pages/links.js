import { api, request } from '../api.js';
import {
  badge, button, checkbox, chips, confirmDelete, copyButton, dataTable, dateTime, el, emptyState, field, input, muted,
  number, openDialog, report, rowActions, select, status, titled, toast,
} from '../ui.js';

const LIMIT = 15;
const query = { page: 1, search: '', sort: 'created_at', order: 'desc' };
const SORTS = [['created_at desc', 'Newest first'], ['created_at asc', 'Oldest first'], ['click_count desc', 'Most clicks'],
  ['short_code asc', 'Short code A-Z'], ['is_active desc', 'Active first']];

const shareAddress = (link) => (link.domain_host
  ? `https://${link.domain_host}/${link.short_code}`
  : `${location.origin}/${link.short_code}`);

// <input type="datetime-local"> works in local time, the API in UTC.
const toLocalInput = (iso) => {
  if (!iso) return '';
  const date = new Date(iso);
  return new Date(date.getTime() - date.getTimezoneOffset() * 60_000).toISOString().slice(0, 16);
};

function formFields(link, sites, domains) {
  const chosen = link?.site_ids ?? [];
  // Selected websites come first, in their saved rotation order.
  const rank = (site) => (chosen.includes(site.id) ? chosen.indexOf(site.id) : chosen.length);
  const ordered = [...sites].sort((a, b) => rank(a) - rank(b));
  const verified = domains.filter((d) => d.verified_at);
  return [
    field('Destination URL', input('original_url', { type: 'url', required: false, value: link?.original_url ?? '', placeholder: 'https://example.com/article' }),
      'Leave empty if the link only rotates your websites.'),
    el('fieldset', {}, el('legend', { textContent: 'Or rotate these websites' }),
      ...(ordered.length ? ordered.map((s) => checkbox('site_ids', `${s.name} (${s.niche})`, chosen.includes(s.id), s.id))
        : [muted('No websites added yet.')])),
    field('Short code', input('custom_alias', { required: false, value: link?.short_code ?? '', placeholder: 'Created automatically', pattern: '[A-Za-z0-9_\\-]+', maxLength: 60 }),
      'Letters, numbers, - and _ only.'),
    field('Name (optional)', input('name', { required: false, value: link?.name ?? '', maxLength: 100 })),
    field('Domain', select('domain_id', [['', 'Main domain'], ...verified.map((d) => [d.id, d.host])], link?.domain_id ?? '')),
    field('Expires (optional)', input('expires_at', { type: 'datetime-local', required: false, value: toLocalInput(link?.expires_at) })),
    checkbox('is_active', 'Active', link ? Boolean(link.is_active) : true),
  ];
}

const toBody = (f) => ({
  original_url: f.get('original_url') || null,
  site_ids: f.getAll('site_ids').map(Number),
  custom_alias: f.get('custom_alias') || null,
  name: f.get('name'),
  domain_id: Number(f.get('domain_id')) || null,
  expires_at: f.get('expires_at') ? new Date(f.get('expires_at')).toISOString() : null,
  is_active: f.has('is_active'),
});

export const links = {
  title: 'Links',
  subtitle: 'Short links that work the same way for every visitor.',
  async load() {
    const box = el('div', { className: 'card table' });
    const pager = el('div', { className: 'pager' });
    const content = el('div', { className: 'stack' }, box, pager);
    let sites = [];
    let domains = [];
    let latest = 0;

    const edit = (link) => openDialog(link ? 'Edit link' : 'Add link', formFields(link, sites, domains),
      link ? 'Save changes' : 'Add link', async (form) => {
        await api(link ? `urls/${link.id}` : 'urls', link ? 'PUT' : 'POST', toBody(form));
        toast(link ? 'Changes saved' : 'Link added');
        await refresh();
      });

    const toggle = async (link) => {
      try {
        await api(`urls/${link.id}/toggle`, 'PUT', { is_active: !link.is_active });
        toast(link.is_active ? 'Link paused' : 'Link activated');
        await refresh();
      } catch (error) { report(error); }
    };

    const remove = (link) => confirmDelete('link', link.short_code, async () => {
      await api(`urls/${link.id}`, 'DELETE');
      toast('Link deleted');
      await refresh();
    });

    const destination = (link) => {
      if (!link.site_ids.length) return el('span', { className: 'wrap', textContent: link.original_url });
      const name = (id) => sites.find((s) => s.id === id)?.name ?? 'Removed website';
      return chips(...link.site_ids.map((id, i) => badge(`${i + 1}. ${name(id)}`, 'accent')));
    };

    async function refresh() {
      const ticket = ++latest;
      const params = new URLSearchParams({ ...query, limit: LIMIT });
      const [result, siteList, domainData] = await Promise.all([request(`urls?${params}`), api('sites'), api('domains')]);
      if (ticket !== latest) return; // a newer search has already started
      sites = siteList;
      domains = domainData.domains;
      const { data, pagination: { total } } = result;
      const pages = Math.max(1, Math.ceil(total / LIMIT));
      if (query.page > pages) {
        query.page = pages;
        await refresh();
        return;
      }

      box.replaceChildren(data.length
        ? dataTable(['Link', 'Destination', 'Clicks', 'Status', ''], data.map((link) => [
          el('div', {}, titled(link.name || link.short_code, `Created ${dateTime(link.created_at)}`),
            el('div', { className: 'copy' }, el('code', { textContent: shareAddress(link) }), copyButton(shareAddress(link)))),
          destination(link),
          number(link.click_count),
          chips(status(link.is_active), link.expires_at && new Date(link.expires_at) < new Date() ? badge('Expired') : null),
          rowActions(
            button('Stats', () => { location.hash = `analytics/${link.short_code}`; }, 'small'),
            button(link.is_active ? 'Pause' : 'Activate', () => toggle(link), 'small'),
            button('Edit', () => edit(link), 'small'),
            button('Delete', () => remove(link), 'small danger')),
        ]))
        : emptyState(query.search ? 'No matching links' : 'No links yet',
          query.search ? 'Try another search.' : 'Create a short link to a URL, or rotate your websites.',
          query.search ? null : button('Add link', () => edit(null), 'primary')));

      const previous = button('Previous', () => { query.page -= 1; refresh().catch(report); }, 'small');
      const next = button('Next', () => { query.page += 1; refresh().catch(report); }, 'small');
      previous.disabled = query.page <= 1;
      next.disabled = query.page >= pages;
      pager.replaceChildren(muted(`${number(total)} link(s) · page ${query.page} of ${pages}`), previous, next);
    }

    let timer;
    const search = el('input', { type: 'search', placeholder: 'Search links', ariaLabel: 'Search links', value: query.search });
    search.oninput = () => {
      clearTimeout(timer);
      timer = setTimeout(() => { query.search = search.value; query.page = 1; refresh().catch(report); }, 250);
    };
    const sort = select('sort', SORTS, `${query.sort} ${query.order}`);
    sort.ariaLabel = 'Sort links';
    sort.onchange = () => {
      [query.sort, query.order] = sort.value.split(' ');
      query.page = 1;
      refresh().catch(report);
    };

    await refresh();
    return { actions: [search, sort, button('+ Add link', () => edit(null), 'primary')], content: [content] };
  },
};

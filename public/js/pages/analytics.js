import { api } from '../api.js';
import { SOURCE_NAMES, barPanel, button, dataTable, dateTime, el, muted, segmented, tile } from '../ui.js';

let days = 7;

export const analytics = {
  title: 'Link stats',
  subtitle: 'Clicks for one short link.',
  nav: 'links',
  async load(shortCode, reload) {
    const data = await api(`analytics/${encodeURIComponent(shortCode)}?days=${days}`);
    const { stats } = data;
    const bars = (title, rows, key, label = (v) => v) =>
      barPanel(title, rows.map((row) => ({ label: label(row[key]), value: row.clicks })));
    return {
      subtitle: `/${data.link.short_code}${data.link.name ? ` · ${data.link.name}` : ''}`,
      actions: [
        button('← All links', () => { location.hash = 'links'; }),
        segmented('Period', [[7, '7 days'], [30, '30 days'], [90, '90 days']], days, (value) => { days = value; reload(); }),
      ],
      content: [
        el('div', { className: 'tiles' },
          tile('Total clicks', stats.total_clicks), tile('Unique visitors', stats.unique_visitors),
          tile('Mobile', stats.mobile_clicks), tile('Desktop', stats.desktop_clicks), tile('Tablet', stats.tablet_clicks)),
        el('div', { className: 'panels' },
          bars('Traffic sources', data.sources, 'source', (v) => SOURCE_NAMES[v] ?? v),
          bars('Countries', data.top_countries, 'country'),
          bars('Domains', data.domains, 'host'),
          bars('Campaigns (utm_campaign)', data.campaigns, 'campaign_id')),
        el('div', { className: 'card table' },
          el('h2', { className: 'table-title', textContent: 'Recent clicks' }),
          data.recent_clicks.length
            ? dataTable(['Time', 'Country', 'Device', 'System', 'Browser', 'Came from'], data.recent_clicks.map((c) => [
              dateTime(c.clicked_at), c.country ?? '-', c.device_type ?? '-', c.os ?? '-', c.browser ?? '-',
              el('span', { className: 'wrap', textContent: c.referer ?? '-' })]))
            : el('p', { className: 'empty' }, muted('No clicks in this period.'))),
      ],
    };
  },
};

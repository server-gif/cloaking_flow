import { api } from '../api.js';
import { SOURCE_NAMES, barPanel, button, el, number, segmented, tile } from '../ui.js';

let range = 'today';

export const overview = {
  title: 'Overview',
  subtitle: 'Visits and link clicks across your websites (days are counted in UTC).',
  async load(param, reload) {
    const data = await api(`dashboard/stats?range=${range}`);
    const picker = segmented('Date range', [['today', 'Today'], ['yesterday', 'Yesterday'], ['7d', '7 days'], ['30d', '30 days']],
      range, (value) => { range = value; reload(); });
    const { device_distribution: devices } = data;
    const day = (date) => new Date(`${date}T00:00:00Z`).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', timeZone: 'UTC' });
    return {
      actions: [picker, button('Refresh', reload)],
      content: [
        el('div', { className: 'tiles' },
          tile('Page views', data.views), tile('Link clicks', data.total_clicks), tile('Unique visitors', data.unique_visitors),
          tile('Total links', data.total_links), tile('Active links', data.active_links)),
        el('div', { className: 'panels' },
          barPanel('Views by website', data.sites.map((s) => ({
            label: s.name, value: s.views, detail: `${number(s.views)} views · ${number(s.unique_visitors)} unique`,
          })), 'Add a website to see its views.'),
          barPanel('Link clicks, last 7 days', data.clicks_7_days.map((d) => ({ label: day(d.date), value: d.clicks }))),
          barPanel('Traffic sources', data.sources.map((s) => ({ label: SOURCE_NAMES[s.source] ?? s.source, value: s.events }))),
          barPanel('Devices', [['Mobile', devices.mobile], ['Desktop', devices.desktop], ['Tablet', devices.tablet]]
            .map(([label, value]) => ({ label, value })))),
      ],
    };
  },
};

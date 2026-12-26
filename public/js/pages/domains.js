import { api } from '../api.js';
import {
  badge, button, confirmDelete, dataTable, dateTime, el, emptyState, field, input, muted, number, openDialog, report,
  rowActions, toast,
} from '../ui.js';

const STATUS = { active: ['Active', 'good'], dropped: ['Traffic dropped', 'bad'], quiet: ['Quiet', ''], idle: ['No traffic yet', ''] };

function sparkline(hours) {
  const max = Math.max(1, ...hours);
  return el('div', { className: 'spark', title: `Clicks per hour, last 24 hours (highest: ${max})`, role: 'img', ariaLabel: 'Clicks per hour' },
    ...hours.map((value) => {
      const bar = el('i');
      bar.style.height = `${Math.max(value ? 12 : 4, (value / max) * 100)}%`;
      if (!value) bar.className = 'zero';
      return bar;
    }));
}

export const domains = {
  title: 'Domains',
  subtitle: 'Use your own domains for short links, and watch their traffic.',
  async load(param, reload) {
    const [list, activity] = await Promise.all([api('domains'), api('domains/activity')]);

    const add = () => openDialog('Add domain', [
      field('Domain', input('host', { placeholder: 'go.example.com' }), 'First point its DNS to this server, then press Verify.'),
    ], 'Add domain', async (form) => {
      await api('domains', 'POST', { host: form.get('host') });
      toast('Domain added');
      reload();
    });

    const verify = async (domain, control) => {
      control.disabled = true;
      try {
        const result = await api(`domains/${domain.id}/verify`, 'POST', {});
        toast(result.verified ? 'Domain verified' : result.reason, !result.verified);
        reload();
      } catch (error) {
        control.disabled = false;
        report(error);
      }
    };

    const remove = (domain) => confirmDelete('domain', domain.host, async () => {
      await api(`domains/${domain.id}`, 'DELETE');
      toast('Domain deleted');
      reload();
    });

    const traffic = el('div', { className: 'card table' },
      el('h2', { className: 'table-title', textContent: 'Traffic in the last 24 hours' }),
      dataTable(['Domain', 'Status', 'Clicks', 'Day before', 'Last click', 'Per hour'], activity.hosts.map((h) => [
        el('strong', { textContent: h.host }),
        badge(...STATUS[h.status]),
        number(h.clicks_24h),
        number(h.clicks_prev_24h),
        dateTime(h.last_click_at),
        sparkline(h.hourly),
      ])));

    const owned = list.domains.length
      ? el('div', { className: 'card table' }, dataTable(['Domain', 'Verification', 'Links', 'Added', ''], list.domains.map((d) => {
        const check = button('Verify', () => verify(d, check), 'small');
        return [
          el('strong', { textContent: d.host }),
          d.verified_at ? badge('Verified', 'good') : badge('Not verified'),
          number(d.link_count),
          dateTime(d.created_at),
          rowActions(check, button('Delete', () => remove(d), 'small danger')),
        ];
      })))
      : emptyState('No custom domains yet', `Links currently use ${list.primary_host}.`, button('Add domain', add, 'primary'));

    return {
      actions: [button('Refresh', reload), button('+ Add domain', add, 'primary')],
      content: [el('p', {}, muted('Main domain: '), list.primary_host), owned, traffic],
    };
  },
};

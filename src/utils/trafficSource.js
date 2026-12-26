const BOT = /bot|crawl|spider|slurp|facebookexternalhit|preview/i;

export const isBot = (userAgent = '') => BOT.test(userAgent);

// Used for reporting only. It never changes which page a visitor gets.
export function detectSource(params, referrer = '') {
  const utmSource = (params.get('utm_source') ?? '').toLowerCase();
  const utmMedium = (params.get('utm_medium') ?? '').toLowerCase();
  let host = '';
  try { host = new URL(referrer).hostname; } catch { /* no referrer */ }

  if (['gclid', 'gbraid', 'wbraid'].some((key) => params.has(key))) return 'google_ads';
  if (params.has('fbclid') || ['fb', 'facebook', 'ig', 'instagram'].includes(utmSource)
    || /(^|\.)(facebook|instagram)\.com$/.test(host)) return 'facebook';
  if (['cpc', 'ppc', 'paid'].includes(utmMedium)) return 'other_ads';
  return host ? 'referral' : 'direct';
}

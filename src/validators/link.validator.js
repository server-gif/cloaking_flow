import { invalid } from '../utils/HttpError.js';
import { flag, httpUrl, identifier } from './common.js';

// These addresses belong to the application itself.
const RESERVED = ['admin', 'api', 'go', 'health', 'js', 'login'];

export function parseLink(body, current) {
  const siteIds = [...new Set(Array.isArray(body.site_ids) ? body.site_ids.map(Number) : [])];
  const originalUrl = body.original_url ? httpUrl(body, 'original_url') : null;
  if (!originalUrl && !siteIds.length) throw invalid('original_url', 'Enter a URL or select websites to rotate');

  let shortCode = null;
  if (body.custom_alias) {
    shortCode = identifier(body, 'custom_alias', 60);
    if (RESERVED.includes(shortCode.toLowerCase())) throw invalid('custom_alias', 'This word is reserved');
  }

  let expiresAt = null;
  if (body.expires_at) {
    const date = new Date(body.expires_at);
    if (Number.isNaN(date.getTime())) throw invalid('expires_at', 'Enter a valid date');
    expiresAt = date.toISOString();
  }

  const name = String(body.name ?? '').trim();
  if (name.length > 100) throw invalid('name', 'At most 100 characters');

  return {
    name,
    short_code: shortCode,
    original_url: originalUrl,
    expires_at: expiresAt,
    domain_id: body.domain_id ? Number(body.domain_id) : null,
    is_active: flag(body.is_active, current.is_active),
    site_ids: siteIds,
  };
}

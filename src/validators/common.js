import { invalid } from '../utils/HttpError.js';

export function text(body, field, max = 100) {
  const value = String(body[field] ?? '').trim();
  if (!value || value.length > max) throw invalid(field, `Required, at most ${max} characters`);
  return value;
}

export function identifier(body, field, max) {
  const value = text(body, field, max);
  if (!/^[A-Za-z0-9_-]+$/.test(value)) throw invalid(field, 'Letters, numbers, - and _ only');
  return value;
}

export function httpUrl(body, field) {
  const value = text(body, field, 500);
  let url;
  try { url = new URL(value); } catch { throw invalid(field, 'Enter a full URL'); }
  if (!['http:', 'https:'].includes(url.protocol)) throw invalid(field, 'Only http and https');
  return url.href;
}

// Booleans are stored as 0 or 1. A missing value keeps the fallback.
export const flag = (value, fallback) => Number(value === undefined ? fallback : Boolean(value));

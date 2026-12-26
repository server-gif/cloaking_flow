import { invalid } from '../utils/HttpError.js';

// A public host name such as go.example.com. IP addresses and localhost are rejected.
export function parseHost(body) {
  const host = String(body.host ?? '').trim().toLowerCase();
  const pattern = /^(?=.{4,253}$)([a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/;
  if (!pattern.test(host)) throw invalid('host', 'Enter a domain such as go.example.com');
  return host;
}

import { invalid } from '../utils/HttpError.js';

export const parseCredentials = (body) => ({
  email: String(body.email ?? '').trim().toLowerCase(),
  password: String(body.password ?? ''),
  inviteCode: String(body.invite_code ?? ''),
});

export function assertNewAccount({ email, password }) {
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw invalid('email', 'Enter a valid email');
  if (password.length < 10) throw invalid('password', 'At least 10 characters');
}

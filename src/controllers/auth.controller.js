import { SESSION_MS } from '../services/auth.service.js';
import { parseCredentials } from '../validators/auth.validator.js';

export function createAuthController(auth, { secureCookie }) {
  const cookie = { httpOnly: true, sameSite: 'lax', secure: secureCookie, path: '/' };

  const signIn = (res, status, { user, token }) =>
    res.status(status).cookie('session', token, { ...cookie, maxAge: SESSION_MS }).json({ data: { user } });

  return {
    async register(req, res) {
      signIn(res, 201, await auth.register(parseCredentials(req.body)));
    },
    async login(req, res) {
      signIn(res, 200, await auth.login(parseCredentials(req.body)));
    },
    async changePassword(req, res) {
      await auth.changePassword(req.admin.id, req.sessionToken, {
        oldPassword: String(req.body.old_password ?? ''),
        newPassword: String(req.body.new_password ?? ''),
      });
      res.json({ data: null });
    },
    logout(req, res) {
      auth.logout(req.cookies.session);
      res.clearCookie('session', cookie).json({ data: null });
    },
    me(req, res) {
      res.json({ success: true, data: { email: req.admin.email, created_at: req.admin.created_at } });
    },
  };
}

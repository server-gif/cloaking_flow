import { HttpError, invalid } from '../utils/HttpError.js';
import { hashPassword, randomToken, safeEqual, sha256, verifyPassword } from '../utils/crypto.js';
import { assertNewAccount } from '../validators/auth.validator.js';

export const SESSION_MS = 7 * 86_400_000;

export function createAuthService(db, { inviteCode }) {
  function assertInvite(code) {
    if (!safeEqual(code, inviteCode)) throw new HttpError(403, 'Invalid invite code');
  }

  function startSession(adminId) {
    const token = randomToken();
    db.prepare('DELETE FROM sessions WHERE expires_at < ?').run(Date.now());
    db.prepare('INSERT INTO sessions (token_hash, admin_id, expires_at) VALUES (?, ?, ?)')
      .run(sha256(token), adminId, Date.now() + SESSION_MS);
    return token;
  }

  return {
    async register(credentials) {
      assertInvite(credentials.inviteCode);
      assertNewAccount(credentials);
      const { email, password } = credentials;
      const hash = await hashPassword(password);
      if (db.prepare('SELECT 1 FROM admins WHERE email = ?').get(email)) {
        throw new HttpError(409, 'Admin already registered');
      }
      const { lastInsertRowid } = db.prepare('INSERT INTO admins (email, password_hash) VALUES (?, ?)').run(email, hash);
      return { user: { email }, token: startSession(lastInsertRowid) };
    },

    async login({ email, password, inviteCode: code }) {
      assertInvite(code);
      const admin = db.prepare('SELECT * FROM admins WHERE email = ?').get(email);
      if (!admin || !(await verifyPassword(password, admin.password_hash))) {
        throw new HttpError(401, 'Wrong email or password');
      }
      return { user: { email }, token: startSession(admin.id) };
    },

    async changePassword(adminId, token, { oldPassword, newPassword }) {
      const admin = db.prepare('SELECT * FROM admins WHERE id = ?').get(adminId);
      if (!(await verifyPassword(oldPassword, admin.password_hash))) {
        throw invalid('old_password', 'Current password is wrong');
      }
      if (newPassword.length < 10) throw invalid('new_password', 'At least 10 characters');
      db.prepare('UPDATE admins SET password_hash = ? WHERE id = ?').run(await hashPassword(newPassword), adminId);
      // Sign out every other device.
      db.prepare('DELETE FROM sessions WHERE admin_id = ? AND token_hash <> ?').run(adminId, sha256(token));
    },

    logout(token) {
      if (token) db.prepare('DELETE FROM sessions WHERE token_hash = ?').run(sha256(token));
    },

    findBySession(token) {
      if (!token) return undefined;
      return db.prepare(
        `SELECT a.id, a.email, a.created_at FROM sessions s JOIN admins a ON a.id = s.admin_id
         WHERE s.token_hash = ? AND s.expires_at > ?`,
      ).get(sha256(token), Date.now());
    },
  };
}

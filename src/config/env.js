export function loadConfig(env = process.env) {
  return {
    port: Number(env.PORT ?? 3000),
    dbFile: env.DB_FILE ?? 'data/app.db',
    inviteCode: env.ADMIN_INVITE_CODE,
    secureCookie: env.COOKIE_SECURE === 'true',
  };
}

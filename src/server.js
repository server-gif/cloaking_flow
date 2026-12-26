import { createApp } from './app.js';
import { loadConfig } from './config/env.js';
import { openDb } from './db/index.js';

const { port, dbFile, inviteCode, secureCookie } = loadConfig();

createApp({ db: openDb(dbFile), inviteCode, secureCookie }).listen(port, (error) => {
  if (error) throw error;
  console.log(`Dashboard: http://localhost:${port}`);
});

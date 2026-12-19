import { createApp } from './app.js';
import { loadConfig } from './config.js';
import { createPool } from './db/pool.js';

const port = Number(process.env.PORT ?? 3000);
const config = loadConfig(process.env);
const db = createPool(config.databaseUrl);

createApp({
  db,
  jwtSecret: config.jwtSecret,
  secureCookies: process.env.NODE_ENV === 'production',
  trustProxy: Number(process.env.TRUST_PROXY ?? 0),
}).listen(port, () => {
  console.log(`Server listening on port ${port}`);
});

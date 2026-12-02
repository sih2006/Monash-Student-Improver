// Settings for the improver. Each can be changed with an environment variable, or a line in `.env`
// at the top of the repository (ignored by git). `.env.example` lists them all.

import { mkdirSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
try { process.loadEnvFile(path.join(root, '.env')); } catch { /* no .env: the defaults are used */ }

const env = process.env;
const dataFile = path.resolve(root, env.DATA_FILE ?? 'backend/data/improver.db');
mkdirSync(path.dirname(dataFile), { recursive: true });

export const config = {
  root,
  host: env.HOST ?? '127.0.0.1',            // only this computer can reach the app
  port: Number(env.PORT ?? 8090),
  dataFile,
  webDir: path.resolve(root, env.WEB_DIR ?? 'web'),
  token: env.APP_TOKEN ?? '',                // when set, every API call must send it
  trackerUrl: (env.TRACKER_URL ?? 'http://127.0.0.1:8080').replace(/\/$/, ''),
  trackerToken: env.TRACKER_TOKEN ?? ''      // the tracker's APP_TOKEN, if it has one
};

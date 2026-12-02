// Starts the improver: `npm start` in the backend folder, or `node backend/src/server.js`.
// The real parts are put together here: the database, the store and the link to the tracker.

import http from 'node:http';

import { createApp } from './api.js';
import { config } from './config.js';
import { openDatabase } from './db.js';
import { createStore } from './store.js';
import { createTracker } from './tracker.js';

const db = openDatabase(config.dataFile);
const app = createApp({
  store: createStore(db),
  tracker: createTracker({ url: config.trackerUrl, token: config.trackerToken }),
  webDir: config.webDir,
  token: config.token,
  log: (entry) => console.log(JSON.stringify({ time: new Date().toISOString(), ...entry }))
});

const server = http.createServer(app);
server.listen(config.port, config.host, () => {
  console.log(`Improver is running at http://${config.host === '0.0.0.0' ? 'localhost' : config.host}:${config.port}`);
  console.log(`  data file: ${config.dataFile}`);
  console.log(`  tracker:   ${config.trackerUrl} (start it too, or the stats leave out daily life)`);
});

for (const signal of ['SIGINT', 'SIGTERM']) {
  process.on(signal, () => server.close(() => { db.close(); process.exit(0); }));
}

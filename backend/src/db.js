// The improver's own database: the test results and a few settings. Everything else is read from the tracker.

import { DatabaseSync } from 'node:sqlite';

export function openDatabase(file) {
  const db = new DatabaseSync(file);
  db.exec(`
    CREATE TABLE IF NOT EXISTS tests (
      id      INTEGER PRIMARY KEY,
      done_on TEXT NOT NULL,
      test    TEXT NOT NULL,
      value   REAL NOT NULL
    );
    CREATE INDEX IF NOT EXISTS tests_by_day ON tests(done_on);
    CREATE TABLE IF NOT EXISTS settings (
      key   TEXT PRIMARY KEY,
      value TEXT NOT NULL
    );
  `);
  return db;
}

// Reads and writes the improver's database. Settings are stored as JSON.

export function createStore(db) {
  return {
    listTests: () => db.prepare('SELECT id, done_on AS date, test, value FROM tests ORDER BY done_on, id').all(),
    insertTest: (t) => Number(db.prepare('INSERT INTO tests (done_on, test, value) VALUES (?, ?, ?)').run(t.date, t.test, t.value).lastInsertRowid),
    deleteTest: (id) => db.prepare('DELETE FROM tests WHERE id = ?').run(id).changes,
    getSetting(key, fallback) {
      const row = db.prepare('SELECT value FROM settings WHERE key = ?').get(key);
      return row ? JSON.parse(row.value) : fallback;
    },
    setSetting: (key, value) => db.prepare('INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value').run(key, JSON.stringify(value))
  };
}

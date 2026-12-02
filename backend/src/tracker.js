// Reads daily life from the tracker through its one read-only address, GET /api/improver/life.
// The improver never writes to the tracker.

export function createTracker({ url, token = '', fetchImpl = globalThis.fetch }) {
  return {
    url,
    async life(date) {
      const res = await fetchImpl(`${url}/api/improver/life?date=${encodeURIComponent(date)}`, {
        headers: token ? { authorization: `Bearer ${token}` } : {},
        signal: AbortSignal.timeout(5000)
      });
      if (!res.ok) throw new Error(`The tracker answered with ${res.status}.`);
      return res.json();
    }
  };
}

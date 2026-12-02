// Every call to the improver's backend goes through here.

export class ApiError extends Error {
  constructor(status, code, message, field) {
    super(message);
    Object.assign(this, { status, code, field });
  }
}

export function createApi({ fetchImpl = (...args) => fetch(...args), getToken = () => '' } = {}) {
  async function call(method, address, body) {
    const headers = {};
    if (body !== undefined) headers['Content-Type'] = 'application/json';
    const token = getToken();
    if (token) headers.Authorization = `Bearer ${token}`;
    let response;
    try {
      response = await fetchImpl(address, { method, headers, body: body === undefined ? undefined : JSON.stringify(body) });
    } catch {
      throw new ApiError(0, 'offline', 'The improver could not reach its server. Check that it is running, then try again.');
    }
    let data = null;
    try { data = await response.json(); } catch { /* not JSON */ }
    if (!response.ok) {
      const e = data?.error ?? {};
      throw new ApiError(response.status, e.code ?? 'error', e.message ?? 'Something went wrong. Nothing was changed.', e.field);
    }
    return data;
  }
  return {
    stats: () => call('GET', '/api/stats'),
    logTest: (t) => call('POST', '/api/tests', t),
    deleteTest: (id) => call('DELETE', `/api/tests/${id}`, {}),
    saveSettings: (s) => call('PUT', '/api/settings', s)
  };
}

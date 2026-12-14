/** Thin client for the existing /api/news endpoints. */

const BASE_URL = '/api/news';
const READ_TIMEOUT_MS = 15000;

const FALLBACK_MESSAGES = {
  404: 'სიახლე ვერ მოიძებნა.',
  413: 'ტექსტი ძალიან დიდია. შეამოკლეთ და სცადეთ ხელახლა.'
};

export class ApiError extends Error {
  /** @param {number} status HTTP status, or 0 when the server was unreachable. */
  constructor(message, status) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
  }
}

async function request(path = '', { method = 'GET', body } = {}) {
  const options = { method, headers: { Accept: 'application/json' } };
  if (body) {
    options.headers['Content-Type'] = 'application/json';
    options.body = JSON.stringify(body);
  }
  // Writes are never aborted: the server may already have applied them.
  if (method === 'GET') options.signal = AbortSignal.timeout(READ_TIMEOUT_MS);

  let response;
  let data;
  try {
    response = await fetch(BASE_URL + path, options);
    // Errors raised before the route handler (e.g. 413) are HTML, not JSON.
    const isJson = response.headers.get('content-type')?.includes('application/json');
    data = isJson ? await response.json() : null;
  } catch {
    throw new ApiError('სერვერთან კავშირი ვერ დამყარდა. შეამოწმეთ ინტერნეტი და სცადეთ ხელახლა.', 0);
  }

  if (!response.ok || data === null) {
    const message = data?.message ?? FALLBACK_MESSAGES[response.status] ?? 'სერვერმა მოთხოვნა ვერ შეასრულა. სცადეთ მოგვიანებით.';
    throw new ApiError(message, response.status);
  }
  return data;
}

const itemPath = (id) => `/${encodeURIComponent(id)}`;

export const listNews = () => request();
export const getNews = (id) => request(itemPath(id));
export const createNews = (body) => request('', { method: 'POST', body });
export const updateNews = (id, body) => request(itemPath(id), { method: 'PUT', body });
export const deleteNews = (id) => request(itemPath(id), { method: 'DELETE' });

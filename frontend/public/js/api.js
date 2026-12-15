/** Thin client for the existing /api/news endpoints. */

const BASE_URL = '/api/news';
const READ_TIMEOUT_MS = 15000;

const FALLBACK_MESSAGES = {
  404: 'სიახლე ვერ მოიძებნა.',
  413: 'ტექსტი ძალიან დიდია. შეამოკლეთ და სცადეთ ხელახლა.'
};
const OFFLINE_MESSAGE = 'სერვერთან კავშირი ვერ დამყარდა. შეამოწმეთ ინტერნეტი და სცადეთ ხელახლა.';

export class ApiError extends Error {
  /** @param {number} status HTTP status, or 0 when the server was unreachable. */
  constructor(message, status) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
  }
}

/** Returns the JSON body of a successful response, or throws an ApiError. */
function settle(status, ok, data) {
  if (!ok || data === null) {
    const message = data?.message ?? FALLBACK_MESSAGES[status] ?? 'სერვერმა მოთხოვნა ვერ შეასრულა. სცადეთ მოგვიანებით.';
    throw new ApiError(message, status);
  }
  return data;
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
    throw new ApiError(OFFLINE_MESSAGE, 0);
  }
  return settle(response.status, response.ok, data);
}

/**
 * Sends multipart/form-data, which the routes read with multer's
 * upload.single('image'). XHR instead of fetch, because only XHR reports
 * upload progress. The browser sets the Content-Type with its boundary.
 * @param {(fraction: number) => void} [onProgress] Called with 0…1 while sending.
 */
function upload(path, method, formData, onProgress) {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open(method, BASE_URL + path);
    xhr.setRequestHeader('Accept', 'application/json');
    if (onProgress) {
      xhr.upload.addEventListener('progress', (event) => {
        if (event.lengthComputable) onProgress(event.loaded / event.total);
      });
    }
    xhr.addEventListener('load', () => {
      let data = null;
      if (xhr.getResponseHeader('content-type')?.includes('application/json')) {
        try { data = JSON.parse(xhr.responseText); } catch { data = null; }
      }
      try {
        resolve(settle(xhr.status, xhr.status >= 200 && xhr.status < 300, data));
      } catch (error) {
        reject(error);
      }
    });
    xhr.addEventListener('error', () => reject(new ApiError(OFFLINE_MESSAGE, 0)));
    xhr.send(formData);
  });
}

/**
 * Text fields go as JSON, as before. With an image the same fields go as
 * multipart form data, with the file under the name the route expects.
 */
function write(path, method, fields, { image, onProgress } = {}) {
  if (!image) return request(path, { method, body: fields });
  const formData = new FormData();
  Object.entries(fields).forEach(([name, value]) => formData.append(name, value));
  formData.append('image', image);
  return upload(path, method, formData, onProgress);
}

const itemPath = (id) => `/${encodeURIComponent(id)}`;

export const listNews = () => request();
export const getNews = (id) => request(itemPath(id));
/** @param {{ image?: File, onProgress?: (fraction: number) => void }} [options] */
export const createNews = (fields, options) => write('', 'POST', fields, options);
/** @param {{ image?: File, onProgress?: (fraction: number) => void }} [options] */
export const updateNews = (id, fields, options) => write(itemPath(id), 'PUT', fields, options);
export const deleteNews = (id) => request(itemPath(id), { method: 'DELETE' });

export class ApiError extends Error {
  constructor(first, second = {}, third = {}) {
    let kind = 'http';
    let message = first;
    let opts = second;

    if (typeof second === 'string') {
      kind = first;
      message = second;
      opts = third || {};
    } else {
      opts = second || {};
      kind = opts.kind || 'http';
    }

    super(message);
    this.name = 'ApiError';
    this.kind = kind;
    this.status = opts.status;
    this.code = opts.code;
    this.details = opts.details;
    this.url = opts.url;
    this.cause = opts.cause;
  }
}

export function buildUrl(baseUrl, path, query = {}) {
  if (!baseUrl || typeof baseUrl !== 'string') {
    throw new TypeError('Нужен строковый baseUrl');
  }
  const base = baseUrl.endsWith('/') ? baseUrl : baseUrl + '/';
  const rel = path.startsWith('/') ? path.slice(1) : path;
  const url = new URL(rel, base);

  if (query && typeof query === 'object') {
    for (const [key, val] of Object.entries(query)) {
      if (val !== undefined && val !== null && val !== '') {
        url.searchParams.set(key, String(val));
      }
    }
  }
  return url.toString();
}

export function createApiClient(config) {
  if (!config || typeof config !== 'object') {
    throw new TypeError('Нужен объект конфигурации');
  }

  const baseUrl = config.baseUrl;
  const fetchFn = config.fetchFn === undefined ? globalThis.fetch : config.fetchFn;
  const timeoutMs = config.timeoutMs === undefined ? 5000 : config.timeoutMs;

  if (typeof baseUrl !== 'string') {
    throw new TypeError('baseUrl должен быть строкой');
  }

  let parsedUrl;
  try {
    parsedUrl = new URL(baseUrl);
  } catch {
    throw new TypeError('Неверный формат baseUrl');
  }

  if (parsedUrl.protocol !== 'http:' && parsedUrl.protocol !== 'https:') {
    throw new TypeError('Поддерживаются только http и https');
  }
  if (parsedUrl.search || parsedUrl.hash) {
    throw new TypeError('В baseUrl не должно быть query или hash');
  }
  if (typeof fetchFn !== 'function') {
    throw new TypeError('fetchFn должен быть функцией');
  }
  if (!Number.isSafeInteger(timeoutMs) || timeoutMs <= 0) {
    throw new TypeError('timeoutMs должен быть положительным целым числом');
  }

  return {
    async requestJson(path, { method = 'GET', query, body, signal, timeoutMs: customTimeout } = {}) {
      const upper = method.toUpperCase();
      if (upper !== 'GET' && upper !== 'POST' && upper !== 'PATCH' && upper !== 'DELETE') {
        throw new TypeError('Неподдерживаемый HTTP-метод');
      }
      if (upper === 'GET' && body !== undefined) {
        throw new TypeError('GET не может содержать тело запроса');
      }

      const requestUrl = buildUrl(baseUrl, path, query);
      const limit = customTimeout ?? timeoutMs;
      const timerSignal = AbortSignal.timeout(limit);
      const finalSignal = signal ? AbortSignal.any([signal, timerSignal]) : timerSignal;

      const headers = { Accept: 'application/json' };
      let payloadBody;
      if (body !== undefined) {
        headers['Content-Type'] = 'application/json';
        payloadBody = JSON.stringify(body);
      }

      let response;
      try {
        response = await fetchFn(requestUrl, {
          method: upper,
          headers,
          body: payloadBody,
          signal: finalSignal,
        });
      } catch (err) {
        if (err && (err.name === 'AbortError' || err.name === 'TimeoutError')) {
          if (signal && signal.aborted) {
            throw new ApiError('aborted', 'Запрос отменён', { url: requestUrl, cause: err });
          }
          throw new ApiError('timeout', 'Истекло время ожидания', { url: requestUrl, cause: err });
        }
        throw new ApiError('network', 'Сетевая ошибка при запросе', { url: requestUrl, cause: err });
      }

      if (!response || typeof response.json !== 'function') {
        throw new ApiError('invalid-response', 'Некорректный ответ сервера', { url: requestUrl });
      }

      let data = null;
      const contentType = response.headers.get('content-type') || '';

      if (response.status !== 204) {
        try {
          data = await response.json();
        } catch (err) {
          if (!response.ok) {
            throw new ApiError('http', `Ошибка HTTP ${response.status}`, {
              status: response.status,
              url: requestUrl,
            });
          }
          throw new ApiError('invalid-response', 'Ошибка чтения JSON', {
            url: requestUrl,
            cause: err,
          });
        }
      }

      if (!response.ok) {
        const errBody = (data && (data.error || data)) || {};
        throw new ApiError('http', errBody.message || `Ошибка HTTP ${response.status}`, {
          status: response.status,
          code: errBody.code,
          details: errBody.details,
          url: requestUrl,
        });
      }

      if (response.status !== 204 && !contentType.includes('application/json')) {
        throw new ApiError('invalid-response', 'Ожидался application/json', { url: requestUrl });
      }

      return data;
    },
  };
}

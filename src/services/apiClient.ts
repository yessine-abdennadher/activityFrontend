/**
 * apiClient.ts
 * Client et normalisation centralisée des erreurs réseau/HTTP pour les services mobiles (API-03, API-04, API-12).
 */

export type ApiErrorCode =
  | 'NETWORK'
  | 'TIMEOUT'
  | 'UNAUTHORIZED'
  | 'FORBIDDEN'
  | 'NOT_FOUND'
  | 'VALIDATION'
  | 'RATE_LIMITED'
  | 'SERVER'
  | 'UNKNOWN';

export class ApiError extends Error {
  readonly code: ApiErrorCode;
  readonly status: number | null;
  readonly retryable: boolean;

  constructor(
    message: string,
    { code = 'UNKNOWN', status = null, retryable = false }: { code?: ApiErrorCode; status?: number | null; retryable?: boolean } = {}
  ) {
    super(message);
    this.name = 'ApiError';
    this.code = code;
    this.status = status;
    this.retryable = retryable;
  }
}

export const DEFAULT_API_TIMEOUT_MS = 10_000;

export function statusToErrorCode(status: number): ApiErrorCode {
  if (status === 401) return 'UNAUTHORIZED';
  if (status === 403) return 'FORBIDDEN';
  if (status === 404) return 'NOT_FOUND';
  if (status === 429) return 'RATE_LIMITED';
  if (status >= 400 && status < 500) return 'VALIDATION';
  if (status >= 500) return 'SERVER';
  return 'UNKNOWN';
}

export function isTimeoutError(error: unknown): boolean {
  if (error instanceof ApiError) return error.code === 'TIMEOUT';
  return Boolean(error && typeof error === 'object' && (error as { name?: string }).name === 'AbortError');
}

export function isNetworkError(error: unknown): boolean {
  if (error instanceof ApiError) return error.code === 'NETWORK' || error.code === 'TIMEOUT';
  return error instanceof TypeError;
}

/**
 * Exécute un fetch avec timeout strict (AbortController).
 */
export async function fetchWithTimeout(
  url: string,
  options: RequestInit = {},
  timeoutMs: number = DEFAULT_API_TIMEOUT_MS
): Promise<Response> {
  const controller = new AbortController();
  const externalSignal = options.signal;
  let timedOut = false;

  const onExternalAbort = () => controller.abort();
  if (externalSignal) {
    if (externalSignal.aborted) {
      controller.abort();
    } else {
      externalSignal.addEventListener('abort', onExternalAbort, { once: true });
    }
  }

  const timer = setTimeout(() => {
    timedOut = true;
    controller.abort();
  }, timeoutMs);

  try {
    return await fetch(url, { ...options, signal: controller.signal });
  } catch (err) {
    if ((err as { name?: string })?.name === 'AbortError') {
      if (timedOut) {
        throw new ApiError('La requête a expiré. Vérifiez votre connexion.', {
          code: 'TIMEOUT',
          status: null,
          retryable: true,
        });
      }
      throw err;
    }
    if (err instanceof TypeError) {
      throw new ApiError('Impossible de joindre le serveur.', {
        code: 'NETWORK',
        status: null,
        retryable: true,
      });
    }
    throw err;
  } finally {
    clearTimeout(timer);
    if (externalSignal) {
      externalSignal.removeEventListener('abort', onExternalAbort);
    }
  }
}

/**
 * Transforme une Response HTTP non-ok en ApiError typée et exploitable par l'UI.
 */
export async function parseApiError(response: Response, fallbackMessage?: string): Promise<ApiError> {
  let serverMessage = '';
  try {
    const body = await response.clone().json();
    if (body && typeof body.message === 'string') serverMessage = body.message;
  } catch {
    // Corps non JSON ou vide
  }
  const code = statusToErrorCode(response.status);
  const message = serverMessage || fallbackMessage || `Erreur API (${response.status})`;
  const retryable = code === 'SERVER' || code === 'RATE_LIMITED';
  return new ApiError(message, { code, status: response.status, retryable });
}

/**
 * Normalise n'importe quelle erreur attrapée en ApiError.
 */
export function normalizeApiError(error: unknown, fallbackMessage = 'Une erreur réseau est survenue.'): ApiError {
  if (error instanceof ApiError) return error;
  if (isTimeoutError(error)) {
    return new ApiError('La requête a expiré. Vérifiez votre connexion.', {
      code: 'TIMEOUT',
      retryable: true,
    });
  }
  if (isNetworkError(error)) {
    return new ApiError('Impossible de joindre le serveur.', {
      code: 'NETWORK',
      retryable: true,
    });
  }
  const msg = error instanceof Error ? error.message : fallbackMessage;
  return new ApiError(msg || fallbackMessage, { code: 'UNKNOWN', retryable: false });
}

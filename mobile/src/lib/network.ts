import { isAxiosError } from 'axios';

/**
 * True when the request never reached the server (no response): airplane mode,
 * DNS failure, connection refused, timeout. Drives the offline UX state (§4.4).
 */
export function isNetworkError(error: unknown): boolean {
  return isAxiosError(error) && !error.response;
}

/**
 * True when the server responded but the endpoint is not implemented yet
 * (404 / 501). Used by the alerts/stats services to fall back to dev fixtures
 * while AlertsController / StatsController are still pending (agt.md §11).
 *
 * TODO(Fase 4+): remove the mock fallback once these endpoints ship.
 */
export function isNotImplemented(error: unknown): boolean {
  if (!isAxiosError(error)) return false;
  const status = error.response?.status;
  return status === 404 || status === 501;
}

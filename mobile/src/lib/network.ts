import { isAxiosError } from 'axios';

// True cuando la petición nunca llegó al servidor (sin respuesta): modo avión,
// fallo de DNS, conexión rechazada o timeout. Alimenta el estado de sin conexión.
export function isNetworkError(error: unknown): boolean {
  return isAxiosError(error) && !error.response;
}

// True cuando el servidor respondió pero el endpoint aún no está implementado (404/501).
// Lo usan los servicios para caer en datos de prueba mientras faltan controladores.
export function isNotImplemented(error: unknown): boolean {
  if (!isAxiosError(error)) return false;
  const status = error.response?.status;
  return status === 404 || status === 501;
}

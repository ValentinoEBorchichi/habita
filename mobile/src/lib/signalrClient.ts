import {
  HubConnection,
  HubConnectionBuilder,
  HubConnectionState,
  LogLevel,
  type IRetryPolicy,
} from '@microsoft/signalr';
import * as SecureStore from 'expo-secure-store';

import { env } from './env';

const ACCESS_TOKEN_KEY = 'habita.accessToken';

// Nombres de eventos servidor→cliente. Debe coincidir con ReportRealtimeNotifier.
export const ReportHubEvents = {
  newReportNearby: 'NewReportNearby',
  confirmationsUpdated: 'ReportConfirmationsUpdated',
  statusChanged: 'ReportStatusChanged',
} as const;

// Reconexión indefinida con backoff exponencial acotado; la política por defecto
// se rinde a los ~30s y una app móvil puede perder señal por minutos.
const backoffPolicy: IRetryPolicy = {
  nextRetryDelayInMilliseconds: (ctx) => {
    const steps = [0, 2000, 5000, 10000, 30000];
    return steps[Math.min(ctx.previousRetryCount, steps.length - 1)];
  },
};

let connection: HubConnection | null = null;
let refCount = 0;
let startPromise: Promise<HubConnection> | null = null;

function build(): HubConnection {
  return new HubConnectionBuilder()
    .withUrl(env.signalrUrl, {
      accessTokenFactory: async () =>
        (await SecureStore.getItemAsync(ACCESS_TOKEN_KEY)) ?? '',
    })
    .withAutomaticReconnect(backoffPolicy)
    .configureLogging(LogLevel.Warning)
    .build();
}

// Conexión compartida al ReportsHub (se construye perezosamente, no se inicia acá).
export function getSignalrConnection(): HubConnection {
  if (!connection) connection = build();
  return connection;
}

// Inicio con conteo de referencias: la conexión se levanta con el primer suscriptor
// y el resto la reutiliza. Los llamados concurrentes comparten un mismo inicio.
export async function ensureStarted(): Promise<HubConnection> {
  refCount += 1;
  const conn = getSignalrConnection();

  if (conn.state === HubConnectionState.Connected) return conn;
  if (startPromise) return startPromise;

  startPromise = (async () => {
    if (conn.state === HubConnectionState.Disconnected) {
      await conn.start();
    }
    return conn;
  })();

  try {
    return await startPromise;
  } finally {
    startPromise = null;
  }
}

// Libera un suscriptor. Cuando se va el último, detiene la conexión para no dejar
// un socket abierto en segundo plano.
export async function release(): Promise<void> {
  refCount = Math.max(0, refCount - 1);
  if (refCount === 0 && connection) {
    const conn = connection;
    connection = null;
    await conn.stop().catch(() => {
      // ya se estaba deteniendo; nada que hacer.
    });
  }
}

// Registra un callback para cuando SignalR reconecta. Los grupos son por conexión y
// la reconexión genera un id nuevo, así que hay que volver a unirse a los grupos.
export function onReconnected(cb: () => void): () => void {
  // signalr no tiene off() para onreconnected: se usa una bandera que anula el handler.
  let disposed = false;
  getSignalrConnection().onreconnected(() => {
    if (!disposed) cb();
  });
  return () => {
    disposed = true;
  };
}

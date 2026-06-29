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

/** Server→client event names (agt.md §12). Keep in sync with AlertRealtimeNotifier. */
export const AlertHubEvents = {
  newAlertNearby: 'NewAlertNearby',
  confirmationsUpdated: 'AlertConfirmationsUpdated',
  statusChanged: 'AlertStatusChanged',
} as const;

/**
 * Indefinite reconnect with capped exponential backoff. The built-in policy gives up after ~30s;
 * a mobile app that backgrounds/loses signal for minutes needs to keep trying.
 */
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

/** The shared AlertsHub connection (built lazily, not started here). */
export function getSignalrConnection(): HubConnection {
  if (!connection) connection = build();
  return connection;
}

/**
 * Ref-counted start: the connection comes up on the first subscriber and is reused by the rest.
 * Concurrent callers share one in-flight start. Returns the live connection.
 */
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

/**
 * Release a subscriber. When the last one leaves, stop the connection so a backgrounded app
 * isn't holding a socket open. Safe to call after a failed start.
 */
export async function release(): Promise<void> {
  refCount = Math.max(0, refCount - 1);
  if (refCount === 0 && connection) {
    const conn = connection;
    connection = null;
    await conn.stop().catch(() => {
      // Already stopping/stopped — nothing to do.
    });
  }
}

/**
 * Register a callback for when SignalR transparently reconnects. Server-side group memberships are
 * per-connection and a reconnect issues a NEW connection id, so subscribers must re-join their
 * groups here. Returns an unsubscribe.
 */
export function onReconnected(cb: () => void): () => void {
  // signalr has no off() for onreconnected handlers, so we guard with a disposed flag the
  // returned unsubscribe flips. The handler stays registered but becomes a no-op.
  let disposed = false;
  getSignalrConnection().onreconnected(() => {
    if (!disposed) cb();
  });
  return () => {
    disposed = true;
  };
}

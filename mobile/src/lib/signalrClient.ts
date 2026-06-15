import {
  HubConnection,
  HubConnectionBuilder,
  LogLevel,
} from '@microsoft/signalr';
import * as SecureStore from 'expo-secure-store';

import { env } from './env';

const ACCESS_TOKEN_KEY = 'habita.accessToken';

let connection: HubConnection | null = null;

/**
 * Builds the AlertsHub connection (with JWT in the handshake) but does NOT
 * start it. Connection lifecycle is wired up in a later phase.
 */
export function getSignalrConnection(): HubConnection {
  if (connection) {
    return connection;
  }

  connection = new HubConnectionBuilder()
    .withUrl(env.signalrUrl, {
      accessTokenFactory: async () =>
        (await SecureStore.getItemAsync(ACCESS_TOKEN_KEY)) ?? '',
    })
    .withAutomaticReconnect()
    .configureLogging(LogLevel.Warning)
    .build();

  return connection;
}

import { readFileSync } from 'node:fs';
import { cert, initializeApp, type ServiceAccount } from 'firebase-admin/app';
import { getMessaging } from 'firebase-admin/messaging';
import type { Logger } from 'pino';
import type { Env } from '../config/env';

export interface PushMessage {
  token: string;
  title: string;
  body: string;
  data: Record<string, string>;
}

export interface PushSender {
  /** Sends up to 500 messages and returns the tokens that no longer exist. */
  send(messages: PushMessage[]): Promise<string[]>;
}

const DEAD_TOKEN = new Set([
  'messaging/registration-token-not-registered',
  'messaging/invalid-registration-token',
]);

export function createPushSender(env: Env, logger: Logger): PushSender {
  if (!env.FIREBASE_SERVICE_ACCOUNT_FILE) {
    return {
      send: (messages) => {
        logger.warn({ count: messages.length }, 'push not sent: Firebase is not configured');
        return Promise.resolve([]);
      },
    };
  }

  const account = JSON.parse(
    readFileSync(env.FIREBASE_SERVICE_ACCOUNT_FILE, 'utf8'),
  ) as ServiceAccount;
  const messaging = getMessaging(initializeApp({ credential: cert(account) }));

  return {
    send: async (messages) => {
      if (messages.length === 0) return [];
      const { responses } = await messaging.sendEach(
        messages.map(({ token, title, body, data }) => ({
          token,
          notification: { title, body },
          data,
          android: { priority: 'high' as const },
        })),
      );
      return responses.flatMap((response, index) => {
        const message = messages[index];
        if (response.success || !message) return [];
        if (response.error && DEAD_TOKEN.has(response.error.code)) return [message.token];
        logger.warn({ code: response.error?.code }, 'push delivery failed');
        return [];
      });
    },
  };
}

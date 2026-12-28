import { createTransport } from 'nodemailer';
import type { Logger } from 'pino';
import type { Env } from '../config/env';

export interface LinkMessage {
  channel: 'email' | 'sms';
  to: string;
  subject: string;
  text: string;
  link: string;
}

export interface MessageSender {
  send(message: LinkMessage): Promise<void>;
}

const escapeHtml = (value: string) =>
  value.replace(/[&<>"']/g, (char) => `&#${char.charCodeAt(0)};`);

export function createMessageSender(env: Env, logger: Logger): MessageSender {
  const mailer = env.SMTP_URL ? createTransport(env.SMTP_URL) : undefined;

  const notConfigured = (message: LinkMessage) => {
    if (env.NODE_ENV === 'production') {
      // Links are credentials, so they never reach production logs.
      throw new Error(`${message.channel} delivery is not configured`);
    }
    logger.warn(
      { channel: message.channel, to: message.to, link: message.link },
      'DEVELOPMENT ONLY: message not sent, provider not configured',
    );
  };

  const sendEmail = async (message: LinkMessage) => {
    if (!mailer) return notConfigured(message);
    await mailer.sendMail({
      from: env.MAIL_FROM,
      to: message.to,
      subject: message.subject,
      text: `${message.text}\n\n${message.link}`,
      html: `<p>${escapeHtml(message.text)}</p><p><a href="${escapeHtml(message.link)}">${escapeHtml(message.subject)}</a></p>`,
    });
  };

  /** Uses an MSG91 Flow whose DLT-approved template contains a `link` variable. */
  const sendSms = async (message: LinkMessage) => {
    if (!env.MSG91_AUTH_KEY || !env.MSG91_TEMPLATE_ID) return notConfigured(message);
    const response = await fetch('https://control.msg91.com/api/v5/flow', {
      method: 'POST',
      headers: { authkey: env.MSG91_AUTH_KEY, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        template_id: env.MSG91_TEMPLATE_ID,
        recipients: [{ mobiles: message.to.replace('+', ''), link: message.link }],
      }),
      signal: AbortSignal.timeout(10_000),
    });
    const result = (await response.json().catch(() => ({}))) as { type?: string };
    if (!response.ok || result.type === 'error') {
      throw new Error(`MSG91 rejected the message (HTTP ${response.status})`);
    }
  };

  return { send: (message) => (message.channel === 'email' ? sendEmail : sendSms)(message) };
}

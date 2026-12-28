import type { Container } from '../container';
import type { MessageSender } from '../integrations/messaging';
import type { JobName, JobPayloads } from '../queues/jobs';

type Handlers = { [N in JobName]: (payload: JobPayloads[N]) => Promise<void> };

const NOTIFICATION_RETENTION_DAYS = 90;

/** Maps each job to the service that performs it. Every handler is safe to retry. */
export function createProcessor(container: Container, messages: MessageSender) {
  const { authRepository, offers, offerRepository, offerViews, notifications } = container;
  const handlers: Handlers = {
    'send-message': (message) => messages.send(message),
    notify: (campaign) => notifications.deliverCampaign(campaign),
    'push-campaign': ({ dedupeKey, afterId }) => notifications.pushCampaign(dedupeKey, afterId),
    'offer-live': ({ offerId }) => offers.notifyLive(offerId),
    'expire-offers': async () => void (await offerRepository.markExpired()),
    'flush-views': () => offerViews.flush((views) => offerRepository.addViews(views)),
    'remind-expiring': () => offers.remindExpiring(),
    cleanup: async () => {
      await authRepository.deleteStale();
      await container.notificationRepository.deleteOlderThan(NOTIFICATION_RETENTION_DAYS);
    },
  };

  return async (name: string, payload: unknown): Promise<void> => {
    if (!Object.hasOwn(handlers, name)) throw new Error(`Unknown job: ${name}`);
    await handlers[name as JobName](payload as never);
  };
}

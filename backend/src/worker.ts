import { Worker } from 'bullmq';
import { createRedis } from './config/redis';
import { createContainer } from './container';
import { connectInfrastructure, onShutdown, runMain } from './infrastructure';
import { createMessageSender } from './integrations/messaging';
import { QUEUE_NAME, type JobName } from './queues/jobs';
import { createProcessor } from './workers/processor';

const MINUTE = 60_000;

const SCHEDULE: Partial<Record<JobName, number>> = {
  'expire-offers': MINUTE,
  'flush-views': MINUTE,
  'remind-expiring': 15 * MINUTE,
  cleanup: 24 * 60 * MINUTE,
};

runMain(async () => {
  const { infra, queue, close } = await connectInfrastructure();
  const { env, logger } = infra;
  const process = createProcessor(createContainer(infra), createMessageSender(env, logger));

  for (const [name, every] of Object.entries(SCHEDULE)) {
    // Upserting keeps one schedule however many workers start.
    await queue.upsertJobScheduler(name, { every }, { name, data: {} });
  }

  const connection = createRedis('worker');
  const worker = new Worker(QUEUE_NAME, (job) => process(job.name, job.data), {
    connection,
    concurrency: 5,
  });
  worker.on('failed', (job, err) =>
    logger.error({ err, job: job?.name, id: job?.id, attempt: job?.attemptsMade }, 'job failed'),
  );
  worker.on('error', (err) => logger.error({ err }, 'worker error'));
  logger.info('worker started');

  onShutdown(async () => {
    await worker.close();
    connection.disconnect();
    await close();
  });
});

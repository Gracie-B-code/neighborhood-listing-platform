import { Queue, Worker } from 'bullmq';

const connection = {
  host: process.env.REDIS_HOST || '127.0.0.1',
  port: Number(process.env.REDIS_PORT || 6379),
};

export const syncQueue = new Queue('mls-sync-queue', {
  connection,
  defaultJobOptions: {
    attempts: 3,
    backoff: {
      type: 'exponential',
      delay: 2000,
    },
    removeOnComplete: 50,
    removeOnFail: false,
  },
});

export const syncWorker = new Worker(
  'mls-sync-queue',
  async () => {
    const baseUrl = process.env.RESO_API_BASE_URL;
    if (!baseUrl) throw new Error('RESO_API_BASE_URL is not configured');

    const response = await fetch(`${baseUrl.replace(/\/$/, '')}/properties`);
    if (!response.ok) throw new Error(`RESO API returned ${response.status}`);

    return { status: response.status };
  },
  { connection },
);

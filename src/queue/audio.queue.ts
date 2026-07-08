import { Queue } from 'bullmq';
import { redisConnection, ensureRedisAvailable } from './connection';

const queueName = 'audio-processing' as const;

export interface AudioJobData {
  audioRecordId: string;
}

export const audioQueue = new Queue<AudioJobData>(queueName, {
  connection: redisConnection as any,
  defaultJobOptions: {
    attempts: 3,
    backoff: {
      type: 'exponential',
      delay: 5000,
    },
    removeOnComplete: {
      age: 3600,
      count: 1000,
    },
    removeOnFail: {
      age: 86400,
    },
  },
});

export async function enqueueAudioProcessing(audioRecordId: string) {
  const redisReady = await ensureRedisAvailable();
  if (!redisReady) {
    return;
  }

  await audioQueue.add('process-audio', { audioRecordId } as AudioJobData);
}
import IORedis from 'ioredis';

const redisUrl = process.env.REDIS_URL ?? 'redis://localhost:6379';

export const redisConnection = new IORedis(redisUrl, {
  maxRetriesPerRequest: null,
  enableReadyCheck: false,
  lazyConnect: true,
});

export async function ensureRedisAvailable() {
  try {
    await redisConnection.connect();
    return true;
  } catch {
    return false;
  }
}
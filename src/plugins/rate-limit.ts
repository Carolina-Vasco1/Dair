import fp from 'fastify-plugin';
import rateLimit from '@fastify/rate-limit';
import { FastifyInstance } from 'fastify';
import { redisConnection, ensureRedisAvailable } from '../queue/connection';

export default fp(async (fastify: FastifyInstance) => {
  const redisReady = await ensureRedisAvailable();

  if (!redisReady) {
    fastify.log.warn('Redis no está disponible; se omite el rate-limit y el worker quedará en modo degradado.');
    return;
  }

  await fastify.register(rateLimit, {
    global: false,
    redis: redisConnection,
    nameSpace: 'rate-limit:',
  });
});
import fp from 'fastify-plugin';
import { PrismaClient } from '@prisma/client';
import { FastifyInstance } from 'fastify';

declare module 'fastify' {
  interface FastifyInstance {
    prisma: PrismaClient;
  }
}

export default fp(async (fastify: FastifyInstance) => {
  const prisma = new PrismaClient();

  try {
    await prisma.$connect();
    fastify.decorate('prisma', prisma);

    fastify.addHook('onClose', async (instance) => {
      await instance.prisma.$disconnect();
    });
  } catch (error) {
    fastify.log.warn('Prisma connection unavailable, continuing without database for local startup.');
    fastify.decorate('prisma', prisma);
  }
});
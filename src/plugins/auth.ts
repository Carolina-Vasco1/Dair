import fp from 'fastify-plugin';
import jwt from '@fastify/jwt';
import { FastifyInstance, FastifyRequest, FastifyReply } from 'fastify';
import authRoutes from '../modules/auth/auth.routes';

export default fp(async (fastify: FastifyInstance) => {
  await fastify.register(jwt, { secret: fastify.config.JWT_SECRET });

  fastify.decorate('authenticate', async function (request: FastifyRequest, reply: FastifyReply) {
    try {
      await request.jwtVerify<{ userId: string }>();
    } catch {
      reply.code(401).send({ error: 'Unauthorized' });
    }
  });

  await fastify.register(authRoutes, { prefix: '/api/auth' });
});

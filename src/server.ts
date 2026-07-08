import Fastify from 'fastify';
import cors from '@fastify/cors';
import envPlugin from './plugins/env';
import prismaPlugin from './plugins/prisma';
import authPlugin from './plugins/auth';
import rateLimitPlugin from './plugins/rate-limit';
import audioRoutes from './modules/audio/audio.routes';

async function buildServer() {
  const fastify = Fastify({ logger: true });

  await fastify.register(envPlugin);
  await fastify.register(cors, { origin: true });
  await fastify.register(prismaPlugin);
  await fastify.register(authPlugin);
  await fastify.register(rateLimitPlugin);

  await fastify.register(audioRoutes, { prefix: '/api/audio' });

  return fastify;
}

async function start() {
  const server = await buildServer();
  try {
    const requestedPort = Number(process.env.PORT ?? server.config.PORT ?? 3000);
    const portsToTry = requestedPort > 0 ? [requestedPort, requestedPort + 1, requestedPort + 2, requestedPort + 3, requestedPort + 4] : [3000, 3001, 3002, 3003, 3004];

    let lastError: unknown;
    for (const port of portsToTry) {
      try {
        await server.listen({ port, host: '0.0.0.0' });
        server.log.info(`Servidor escuchando en puerto ${port}`);
        return;
      } catch (err) {
        lastError = err;
        if ((err as NodeJS.ErrnoException).code !== 'EADDRINUSE') {
          throw err;
        }
      }
    }

    await server.listen({ port: 0, host: '0.0.0.0' });
    server.log.info('Servidor escuchando en puerto dinámico');
  } catch (err) {
    server.log.error(err);
    process.exit(1);
  }
}

start();
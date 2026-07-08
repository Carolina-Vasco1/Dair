import fp from 'fastify-plugin';
import fastifyEnv from '@fastify/env';
import { FastifyInstance } from 'fastify';

const schema = {
  type: 'object',
  required: ['DATABASE_URL', 'JWT_SECRET', 'R2_ACCOUNT_ID', 'R2_ACCESS_KEY', 'R2_SECRET_KEY', 'R2_BUCKET_NAME'],
  properties: {
    PORT: { type: 'number', default: 3000 },
    DATABASE_URL: { type: 'string' },
    JWT_SECRET: { type: 'string' },
    R2_ACCOUNT_ID: { type: 'string' },
    R2_ACCESS_KEY: { type: 'string' },
    R2_SECRET_KEY: { type: 'string' },
    R2_BUCKET_NAME: { type: 'string' },
    R2_PUBLIC_URL: { type: 'string' },
  },
};

declare module 'fastify' {
  interface FastifyInstance {
    config: {
      PORT: number;
      DATABASE_URL: string;
      JWT_SECRET: string;
      R2_ACCOUNT_ID: string;
      R2_ACCESS_KEY: string;
      R2_SECRET_KEY: string;
      R2_BUCKET_NAME: string;
      R2_PUBLIC_URL: string;
    };
  }
}

export default fp(async (fastify: FastifyInstance) => {
  await fastify.register(fastifyEnv, { schema, dotenv: true });
});
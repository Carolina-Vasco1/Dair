import { FastifyInstance, FastifyRequest, FastifyReply } from 'fastify';
import { AudioService } from './audio.service';
import { AudioController } from './audio.controller';
import { StorageClient } from '../../lib/storage';
import { requestUploadUrlSchema, confirmUploadSchema, getStatusSchema } from './audio.schema';

export default async function audioRoutes(fastify: FastifyInstance) {
  const storage = new StorageClient({
    accountId: fastify.config.R2_ACCOUNT_ID,
    accessKeyId: fastify.config.R2_ACCESS_KEY,
    secretAccessKey: fastify.config.R2_SECRET_KEY,
    bucketName: fastify.config.R2_BUCKET_NAME,
  });

  const audioService = new AudioService(fastify.prisma, storage);
  const controller = new AudioController(audioService);

  // Todas las rutas de audio requieren autenticación
  fastify.addHook('onRequest', async (request: FastifyRequest, reply: FastifyReply) => {
    try {
      await request.jwtVerify();
    } catch {
      reply.code(401).send({ error: 'Unauthorized' });
    }
  });

  fastify.post('/upload-url', { schema: requestUploadUrlSchema }, controller.requestUploadUrl);
  fastify.post('/:id/confirm', { schema: confirmUploadSchema }, controller.confirmUpload);
  fastify.get('/history', controller.getHistory);
  fastify.get('/:id/status', { schema: getStatusSchema }, controller.getStatus);
}
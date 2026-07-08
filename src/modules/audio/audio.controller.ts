import { FastifyReply } from 'fastify';
import { AudioService } from './audio.service';

interface UploadUrlBody {
  fileName: string;
  mimeType: string;
  durationSec?: number;
  category?: string; // 💡 Agregado para soportar la materia/asignatura
}

export class AudioController {
  constructor(private audioService: AudioService) {}

  requestUploadUrl = async (
    request: any,
    reply: FastifyReply
  ) => {
    const userId = request.user?.userId;
    const { fileName, mimeType, durationSec, category } = (request.body ?? {}) as UploadUrlBody;

    // Nota: Recuerda actualizar la firma de 'createUploadRequest' en tu audio.service.ts 
    // para que acepte el parámetro 'category' y lo pase en el prisma.audioRecord.create({ data: { ..., category } })
    const result = await this.audioService.createUploadRequest(userId, fileName, mimeType, durationSec, category || 'Otros');
    return reply.code(200).send(result);
  };

  confirmUpload = async (
    request: any,
    reply: FastifyReply
  ) => {
    const userId = request.user?.userId;
    try {
      const record = await this.audioService.confirmUpload(userId, request.params?.id ?? '');
      return reply.code(200).send(record);
    } catch (err) {
      if (err instanceof Error && err.message === 'AUDIO_NOT_FOUND') {
        return reply.code(404).send({ error: 'Audio no encontrado' });
      }
      throw err;
    }
  };

  getStatus = async (
    request: any,
    reply: FastifyReply
  ) => {
    const userId = request.user?.userId;
    try {
      const record = await this.audioService.getStatus(userId, request.params?.id ?? '');
      return reply.code(200).send(record);
    } catch (err) {
      if (err instanceof Error && err.message === 'AUDIO_NOT_FOUND') {
        return reply.code(404).send({ error: 'Audio no encontrado' });
      }
      throw err;
    }
  };

  getHistory = async (request: any, reply: FastifyReply) => {
    const userId = request.user?.userId;
    const records = await this.audioService.getHistory(userId);
    return reply.code(200).send(records);
  };
}
import { PrismaClient, ProcessingStatus } from '@prisma/client';
import { enqueueAudioProcessing } from '../../queue/audio.queue';
import { StorageClient } from '../../lib/storage';

export class AudioService {
  constructor(
    private prisma: PrismaClient,
    private storage: StorageClient
  ) {}

  // 💡 Modificado: Ahora acepta 'category' como parámetro opcional (por defecto 'Otros')
  async createUploadRequest(
    userId: string, 
    fileName: string, 
    mimeType: string, 
    durationSec?: number,
    category: string = 'Otros'
  ) {
    const storageKey = this.storage.buildKey(userId, fileName);

    // 💡 Modificado: Se inyecta la categoría/asignatura al registro en PostgreSQL
    const record = await this.prisma.audioRecord.create({
      data: {
        userId,
        storageKey,
        mimeType,
        durationSec,
        category, // Realiza el mapeo directo a la nueva columna en DB
        status: ProcessingStatus.PENDING,
      },
    });

    const uploadUrl = await this.storage.getPresignedUploadUrl(storageKey, mimeType);

    return {
      uploadUrl,
      storageKey,
      audioRecordId: record.id,
    };
  }

  async confirmUpload(userId: string, audioRecordId: string) {
    const record = await this.prisma.audioRecord.findFirst({
      where: { id: audioRecordId, userId },
    });

    if (!record) {
      throw new Error('AUDIO_NOT_FOUND');
    }

    const publicUrl = await this.storage.getPresignedDownloadUrl(record.storageKey);

    const updated = await this.prisma.audioRecord.update({
      where: { id: audioRecordId },
      data: {
        storageUrl: publicUrl,
        status: ProcessingStatus.TRANSCRIBING,
      },
    });

    await enqueueAudioProcessing(audioRecordId);

    return updated;
  }

  async getStatus(userId: string, audioRecordId: string) {
    const record = await this.prisma.audioRecord.findFirst({
      where: { id: audioRecordId, userId },
      include: { transcription: true, summary: true },
    });

    if (!record) {
      throw new Error('AUDIO_NOT_FOUND');
    }

    return {
      id: record.id,
      status: record.status,
      category: record.category, // 💡 Agregado al retorno si tu frontend necesita leerlo aquí
      transcription: record.transcription
        ? { rawText: record.transcription.rawText, language: record.transcription.language }
        : undefined,
      summary: record.summary
        ? {
            executiveSummary: record.summary.executiveSummary,
            keywords: record.summary.keywords,
            conclusions: record.summary.conclusions,
          }
        : undefined,
      errorMessage: record.errorMessage,
    };
  }

  async getHistory(userId: string) {
    const records = await this.prisma.audioRecord.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
      include: { summary: true },
    });

    return records.map((record) => ({
      id: record.id,
      status: record.status,
      category: record.category, // 💡 Mapeado: Ahora el historial de clases en la App sabrá qué materia es
      createdAt: record.createdAt.toISOString(),
      summary: record.summary ? { executiveSummary: record.summary.executiveSummary } : undefined,
    }));
  }
}
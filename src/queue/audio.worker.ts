import { Worker, Job } from 'bullmq';
import { PrismaClient, ProcessingStatus } from '@prisma/client';
import { redisConnection, ensureRedisAvailable } from './connection';
import { AudioJobData } from './audio.queue';
import { GeminiService } from '../services/gemini.service';

const prisma = new PrismaClient();
// 💡 Instanciamos el servicio utilizando tu nueva variable de entorno
const geminiService = new GeminiService(process.env.GEMINI_API_KEY!);

async function processAudioJob(job: Job<AudioJobData>) {
  const { audioRecordId } = job.data;

  const audioRecord = await prisma.audioRecord.findUniqueOrThrow({
    where: { id: audioRecordId },
  });

  // --- FASE 1: Inicialización del Procesamiento Global ---
  await prisma.audioRecord.update({
    where: { id: audioRecordId },
    data: { status: ProcessingStatus.TRANSCRIBING },
  });

  // Ejecutamos la llamada integral al pipeline inteligente de Gemini
  const aiResult = await geminiService.processAudio(audioRecord.storageUrl!, audioRecordId);

  await job.updateProgress(40);

  // --- FASE 2: Inserción de la Transcripción ---
  await prisma.transcription.create({
    data: {
      audioId: audioRecordId,
      rawText: aiResult.rawText || 'No se pudo extraer texto.',
      language: aiResult.language || 'es',
      provider: 'google-gemini-2.5',
    },
  });

  await prisma.audioRecord.update({
    where: { id: audioRecordId },
    data: { status: ProcessingStatus.SUMMARIZING },
  });

  await job.updateProgress(70);

  // --- FASE 3: Inserción del Resumen ---
  await prisma.summary.create({
    data: {
      audioId: audioRecordId,
      executiveSummary: aiResult.executiveSummary || 'No se pudo generar el resumen.',
      keywords: aiResult.keywords || [],
      conclusions: aiResult.conclusions || [],
      llmProvider: 'gemini-2.5-flash',
      tokensUsed: 0, // Gemini File API gestiona precios por duración y contenido
    },
  });

  // --- FASE 4: Cierre Exitoso ---
  await prisma.audioRecord.update({
    where: { id: audioRecordId },
    data: { status: ProcessingStatus.COMPLETED },
  });

  await job.updateProgress(100);
}

export const audioWorker = new Worker<AudioJobData>(
  'audio-processing',
  processAudioJob,
  {
    connection: redisConnection as any,
    concurrency: 3,
  }
);

(async () => {
  const redisReady = await ensureRedisAvailable();
  if (!redisReady) {
    console.warn('Redis no disponible; el worker queda en modo degradado.');
    return;
  }
})();

// --- Manejo robusto de errores del ciclo de vida ---

audioWorker.on('failed', async (job, error) => {
  if (!job) return;

  console.error(`Job ${job.id} falló definitivamente:`, error.message);

  await prisma.audioRecord.update({
    where: { id: job.data.audioRecordId },
    data: {
      status: ProcessingStatus.FAILED,
      errorMessage: error.message.slice(0, 500),
    },
  });
});

audioWorker.on('error', (error) => {
  console.error('Error crítico del worker:', error);
});
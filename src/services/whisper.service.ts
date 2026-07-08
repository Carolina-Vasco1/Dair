import OpenAI from 'openai';
import { Readable } from 'stream';

export class WhisperService {
  private openai: OpenAI;

  constructor(apiKey: string) {
    this.openai = new OpenAI({ apiKey });
  }

  /**
   * Recibe un stream del audio (no lo carga entero en memoria)
   * y lo envía a Whisper. El SDK de OpenAI acepta streams/File-like objects.
   */
  async transcribe(audioStream: Readable, fileName: string): Promise<{
    text: string;
    language: string | null;
  }> {
    // El SDK de OpenAI requiere un objeto tipo File; convertimos el stream.
    const file = await OpenAI.toFile(audioStream, fileName);

    const response = await this.openai.audio.transcriptions.create({
      file,
      model: 'whisper-1',
      response_format: 'verbose_json', // nos da idioma detectado
    });

    return {
      text: response.text,
      language: (response as any).language ?? null,
    };
  }
}
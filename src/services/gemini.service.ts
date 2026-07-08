import { GoogleGenAI } from '@google/genai';
import axios from 'axios';
import fs from 'fs';
import path from 'path';

export class GeminiService {
  private ai: GoogleGenAI;

  constructor(apiKey: string) {
    this.ai = new GoogleGenAI({ apiKey });
  }

  async processAudio(storageUrl: string, audioId: string) {
    const tempFilePath = path.join(__dirname, `../../temp-${audioId}.m4a`);

    try {
      // 1. Descargar el archivo desde la URL provista por tu storage local
      const response = await axios.get(storageUrl, { responseType: 'stream' });
      const writeStream = fs.createWriteStream(tempFilePath);
      
      await new Promise((resolve, reject) => {
        response.data.pipe(writeStream);
        response.data.on('error', reject);
        writeStream.on('finish', resolve);
      });

      // 2. Subir el archivo de audio multimedia de forma nativa a Google File API
      // 💡 Se aplica un casteo seguro ('audio/mp4' as any) para evadir la restricción rígida del tipo de unión del SDK
      const uploadResult = await this.ai.files.upload({
        file: tempFilePath,
        mimeType: 'audio/mp4' as any, 
      });

      // 💡 Validación preventiva del identificador del archivo para evitar el error de 'undefined'
      const targetName = uploadResult.name;
      if (!targetName) {
        throw new Error('No se pudo recuperar el identificador único del recurso subidó a Google.');
      }

      // Esperar que termine el procesamiento interno del codec por parte de Google
      let fileState = await this.ai.files.get({ name: targetName });
      while (fileState.state === 'PROCESSING') {
        await new Promise((resolve) => setTimeout(resolve, 2000));
        fileState = await this.ai.files.get({ name: targetName });
      }

      if (fileState.state === 'FAILED') {
        throw new Error('La subida o procesamiento de audio en la File API de Gemini falló.');
      }

      // 3. Solicitar transcripción + análisis académico estructurado
      const aiResponse = await this.ai.models.generateContent({
        model: 'gemini-2.5-flash',
        contents: [
          uploadResult,
          {
            text: `Actúas como un asistente experto en Ingeniería de Sistemas. Analiza detenidamente el audio de esta clase grabada y devuélveme un objeto estructurado puramente en formato JSON que cumpla exactamente con el siguiente tipado:
            {
              "rawText": "Transcripción completa, textual e íntegra del audio de la clase, manteniendo términos técnicos y ecuaciones si se mencionan.",
              "language": "Código de idioma detectado, por ejemplo 'es' o 'en'",
              "executiveSummary": "Un resumen ejecutivo bien estructurado usando saltos de línea claros y lenguaje profesional enfocado en lo primordial.",
              "keywords": ["Lista", "De", "Palabras Clave"],
              "conclusions": ["Lista de puntos clave o conclusiones finales de la sesión didáctica"]
            }
            IMPORTANTE: Devuelve únicamente la cadena de texto JSON. No incluyas bloques de código markdown de estilo (\`\`\`json ).`
          }
        ]
      });

      // 4. Limpieza del recurso en la nube de Google usando la variable validada
      await this.ai.files.delete({ name: targetName });

      // 5. Parsear y retornar los resultados
      const cleanedText = aiResponse.text?.replace(/```json|```/g, '').trim() || '{}';
      return JSON.parse(cleanedText);

    } finally {
      // Limpieza preventiva del fichero temporal local en el servidor
      if (fs.existsSync(tempFilePath)) {
        fs.unlinkSync(tempFilePath);
      }
    }
  }
}
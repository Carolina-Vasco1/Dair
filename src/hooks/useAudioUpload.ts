import { useState, useCallback } from 'react';
import { audioService } from '../services/api/audio.service';

export type UploadPhase =
  | 'idle'
  | 'requesting-url'
  | 'uploading'
  | 'confirming'
  | 'done'
  | 'error';

interface UseAudioUploadReturn {
  phase: UploadPhase;
  audioRecordId: string | null;
  error: string | null;
  // 💡 Modificado: Ahora TypeScript acepta el cuarto parámetro 'category'
  upload: (localUri: string, mimeType: string, durationSec: number, category: string) => Promise<string | null>;
  reset: () => void;
}

export function useAudioUpload(): UseAudioUploadReturn {
  const [phase, setPhase] = useState<UploadPhase>('idle');
  const [audioRecordId, setAudioRecordId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const upload = useCallback(
    // 💡 Modificado: Agregado 'category' al flujo de ejecución
    async (localUri: string, mimeType: string, durationSec: number, category: string): Promise<string | null> => {
      try {
        setError(null);

        setPhase('requesting-url');
        const fileName = localUri.split('/').pop() ?? `audio-${Date.now()}.m4a`;
        
        // 💡 Pasamos la duración y la categoría a la solicitud inicial del endpoint
        const { uploadUrl, audioRecordId: id } = await audioService.requestUploadUrl(
          fileName, 
          mimeType, 
          durationSec, 
          category
        );

        setPhase('uploading');
        await audioService.uploadFile(localUri, uploadUrl);

        setPhase('confirming');
        await audioService.confirmUpload(id);

        setAudioRecordId(id);
        setPhase('done');
        return id;
      } catch (err) {
        setPhase('error');
        setError(err instanceof Error ? err.message : 'Error al subir el audio');
        return null;
      }
    },
    []
  );

  const reset = useCallback(() => {
    setPhase('idle');
    setAudioRecordId(null);
    setError(null);
  }, []);

  return { phase, audioRecordId, error, upload, reset };
}
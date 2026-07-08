import { useState, useEffect, useRef, useCallback } from 'react';
import { audioService } from '../services/api/audio.service';

export type ProcessingStatus =
  | 'PENDING'
  | 'TRANSCRIBING'
  | 'SUMMARIZING'
  | 'COMPLETED'
  | 'FAILED';

interface StatusResult {
  status: ProcessingStatus;
  transcription?: { rawText: string; language: string | null };
  summary?: { executiveSummary: string; keywords: string[]; conclusions: string[] };
  errorMessage?: string | null;
}

const POLLING_INTERVAL_MS = 2500;
const TERMINAL_STATES: ProcessingStatus[] = ['COMPLETED', 'FAILED'];

export function useProcessingStatus(audioRecordId: string | null) {
  const [data, setData] = useState<StatusResult | null>(null);
  const [isPolling, setIsPolling] = useState(false);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const stopPolling = useCallback(() => {
    if (intervalRef.current) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
    setIsPolling(false);
  }, []);

  const fetchStatus = useCallback(async () => {
    if (!audioRecordId) return;

    try {
      const result = await audioService.getStatus(audioRecordId);
      setData(result);

      if (TERMINAL_STATES.includes(result.status)) {
        stopPolling();
      }
    } catch {
      // Un fallo puntual de red no debe detener el polling;
      // el próximo intervalo reintenta automáticamente.
    }
  }, [audioRecordId, stopPolling]);

  useEffect(() => {
    if (!audioRecordId) return;

    setIsPolling(true);
    fetchStatus(); // primer chequeo inmediato, sin esperar el intervalo

    intervalRef.current = setInterval(fetchStatus, POLLING_INTERVAL_MS);

    return () => stopPolling();
  }, [audioRecordId, fetchStatus, stopPolling]);

  return { data, isPolling };
}
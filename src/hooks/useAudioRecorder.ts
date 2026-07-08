import { useCallback, useEffect, useRef, useState } from 'react';
import { Audio, InterruptionModeAndroid, InterruptionModeIOS } from 'expo-av';

export type RecorderStatus = 'idle' | 'recording' | 'stopped' | 'error';

export function useAudioRecorder() {
  const [status, setStatus] = useState<RecorderStatus>('idle');
  const [durationMillis, setDurationMillis] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const recordingRef = useRef<Audio.Recording | null>(null);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const stopTimer = useCallback(() => {
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  const startRecording = useCallback(async () => {
    try {
      setError(null);
      const permission = await Audio.requestPermissionsAsync();
      if (!permission.granted) {
        throw new Error('Permiso de micrófono denegado');
      }

      await Audio.setAudioModeAsync({
        allowsRecordingIOS: true,
        playsInSilentModeIOS: true,
        interruptionModeIOS: InterruptionModeIOS.DoNotMix,
        interruptionModeAndroid: InterruptionModeAndroid.DoNotMix,
      });

      const recording = new Audio.Recording();
      await recording.prepareToRecordAsync(Audio.RecordingOptionsPresets.HIGH_QUALITY);
      await recording.startAsync();

      recordingRef.current = recording;
      setStatus('recording');
      setDurationMillis(0);

      timerRef.current = setInterval(() => {
        setDurationMillis((current) => current + 250);
      }, 250);
    } catch (err) {
      setStatus('error');
      setError(err instanceof Error ? err.message : 'No se pudo iniciar la grabación');
    }
  }, []);

  const stopRecording = useCallback(async (): Promise<string | null> => {
    const recording = recordingRef.current;
    if (!recording) {
      return null;
    }

    try {
      stopTimer();
      const uri = await recording.stopAndUnloadAsync();
      recordingRef.current = null;
      setStatus('stopped');
      return typeof uri === 'string' ? uri : null;
    } catch (err) {
      setStatus('error');
      setError(err instanceof Error ? err.message : 'No se pudo detener la grabación');
      return null;
    }
  }, [stopTimer]);

  useEffect(() => {
    return () => {
      stopTimer();
      recordingRef.current?.stopAndUnloadAsync().catch(() => undefined);
    };
  }, [stopTimer]);

  return {
    status,
    durationMillis,
    error,
    startRecording,
    stopRecording,
  };
}

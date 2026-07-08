import { useState } from 'react';
import { View, Text, StyleSheet, Pressable, ActivityIndicator } from 'react-native';
import { useRouter } from 'expo-router';
import { useAudioRecorder } from '../../src/hooks/useAudioRecorder';
import { useAudioUpload } from '../../src/hooks/useAudioUpload';
import { theme } from '../../src/constants/theme';
import { formatDuration } from '../../src/utils/formatters';

const ASIGNATURAS = ['Sistemas Operativos', 'Bases de Datos', 'Desarrollo Móvil', 'Otros'];

export default function HomeScreen() {
  const router = useRouter();
  const recorder = useAudioRecorder();
  const uploader = useAudioUpload();
  const [isFinishing, setIsFinishing] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState('Otros');

  const handlePress = async () => {
    if (recorder.status === 'idle' || recorder.status === 'stopped') {
      uploader.reset();
      await recorder.startRecording();
      return;
    }

    if (recorder.status === 'recording') {
      setIsFinishing(true);
      const uri = await recorder.stopRecording();
      setIsFinishing(false);

      if (!uri) return;

      const durationSec = Math.round(recorder.durationMillis / 1000);
      
      // Enviamos el archivo junto con la categoría seleccionada
      const audioRecordId = await uploader.upload(uri, 'audio/m4a', durationSec, selectedCategory);

      if (audioRecordId) {
        router.push(`/recording/${audioRecordId}`);
      }
    }
  };

  const isBusy = uploader.phase !== 'idle' && uploader.phase !== 'done' && uploader.phase !== 'error';

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Graba tu Clase</Text>
      <Text style={styles.subtitle}>Selecciona una asignatura para clasificar tu grabación.</Text>

      {/* Selector Visual de Materias */}
      <View style={styles.categoryContainer}>
        {ASIGNATURAS.map((materia) => (
          <Pressable
            key={materia}
            disabled={recorder.status === 'recording'}
            style={[styles.categoryChip, selectedCategory === materia && styles.categoryChipActive]}
            onPress={() => setSelectedCategory(materia)}
          >
            <Text style={[styles.categoryText, selectedCategory === materia && styles.categoryTextActive]}>
              {materia}
            </Text>
          </Pressable>
        ))}
      </View>

      <View style={styles.recordArea}>
        {recorder.status === 'recording' && (
          <Text style={styles.duration}>{formatDuration(recorder.durationMillis)}</Text>
        )}

        <Pressable
          onPress={handlePress}
          disabled={isFinishing || isBusy}
          style={({ pressed }) => [
            styles.recordButton,
            recorder.status === 'recording' && styles.recordButtonActive,
            pressed && styles.recordButtonPressed,
          ]}
        >
          {isFinishing || isBusy ? (
            <ActivityIndicator color={theme.colors.white} />
          ) : (
            <View style={recorder.status === 'recording' ? styles.stopIcon : styles.micIcon} />
          )}
        </Pressable>

        <Text style={styles.hint}>
          {recorder.status === 'recording'
            ? 'Toca para finalizar y resumir'
            : isBusy
            ? uploadPhaseLabel(uploader.phase)
            : 'Toca el micrófono para grabar'}
        </Text>
      </View>

      {recorder.error && <Text style={styles.errorText}>{recorder.error}</Text>}
      {uploader.error && <Text style={styles.errorText}>{uploader.error}</Text>}
    </View>
  );
}

function uploadPhaseLabel(phase: string): string {
  switch (phase) {
    case 'requesting-url': return 'Preparando espacio...';
    case 'uploading': return 'Subiendo audio a la nube (R2)...';
    case 'confirming': return 'Registrando clase...';
    default: return 'IA procesando resumen...';
  }
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: theme.colors.background, alignItems: 'center', justifyContent: 'center', padding: 24 },
  title: { fontSize: 24, fontWeight: '700', color: theme.colors.text },
  subtitle: { fontSize: 14, color: theme.colors.textMuted, textAlign: 'center', marginTop: 6, marginBottom: 32, paddingHorizontal: 20 },
  categoryContainer: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 8, marginBottom: 40 },
  categoryChip: { backgroundColor: theme.colors.white, borderWidth: 1, borderColor: '#E2E8F0', borderRadius: 20, paddingHorizontal: 16, paddingVertical: 8 },
  categoryChipActive: { backgroundColor: theme.colors.primary, borderColor: theme.colors.primary },
  categoryText: { fontSize: 13, color: theme.colors.text },
  categoryTextActive: { color: theme.colors.white, fontWeight: '600' },
  recordArea: { alignItems: 'center', gap: 16 },
  duration: { fontSize: 36, fontWeight: '300', color: theme.colors.text, fontVariant: ['tabular-nums'], marginBottom: 10 },
  recordButton: { width: 96, height: 96, borderRadius: 48, backgroundColor: theme.colors.primary, alignItems: 'center', justifyContent: 'center', elevation: 5 },
  recordButtonActive: { backgroundColor: theme.colors.danger },
  recordButtonPressed: { transform: [{ scale: 0.95 }] },
  micIcon: { width: 28, height: 28, borderRadius: 14, backgroundColor: theme.colors.white },
  stopIcon: { width: 24, height: 24, borderRadius: 4, backgroundColor: theme.colors.white },
  hint: { fontSize: 14, color: theme.colors.textMuted, marginTop: 4 },
  errorText: { marginTop: 16, fontSize: 13, color: theme.colors.danger, textAlign: 'center' },
});
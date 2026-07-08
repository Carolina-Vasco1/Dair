import { useEffect, useState, useCallback, useRef } from 'react';
import { View, Text, StyleSheet, ScrollView, ActivityIndicator, RefreshControl } from 'react-native';
import { useLocalSearchParams, Stack } from 'expo-router';
import { audioService } from '../../src/services/api/audio.service';
import { ProcessingStatusBadge } from '../../src/components/audio/ProcessingStatusBadge';
import { theme } from '../../src/constants/theme';

interface RecordingDetails {
  id: string;
  status: 'PENDING' | 'TRANSCRIBING' | 'SUMMARIZING' | 'COMPLETED' | 'FAILED';
  category?: string;
  createdAt: string;
  transcript?: string;
  summary?: {
    executiveSummary: string;
  };
}

export default function RecordingDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [data, setData] = useState<RecordingDetails | null>(null);
  
  // Referencia para limpiar el temporizador de polling de forma segura
  const timerRef = useRef<NodeJS.Timeout | null>(null);

  const fetchDetails = useCallback(async (isSilent = false) => {
    if (!isSilent) setLoading(true);
    try {
      const response = await audioService.getRecordingDetails(id);
      setData(response);
      
      // 💡 Si el estado ya finalizó (COMPLETED o FAILED), limpiamos el polling activo
      if (response.status === 'COMPLETED' || response.status === 'FAILED') {
        stopPolling();
      }
    } catch (err) {
      console.error('Error cargando los detalles del audio:', err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [id]);

  // Funciones de control para el Polling automático
  const startPolling = useCallback(() => {
    if (timerRef.current) return; // Evita duplicar intervalos
    timerRef.current = setInterval(() => {
      fetchDetails(true); // Petición silenciosa en segundo plano
    }, 5000); // Consulta cada 5 segundos
  }, [fetchDetails]);

  const stopPolling = () => {
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
  };

  // Efecto inicial de carga y manejo del ciclo de vida del Polling
  useEffect(() => {
    fetchDetails();

    return () => stopPolling(); // Limpieza obligatoria al desmontar la pantalla
  }, [fetchDetails]);

  // Activa el Polling si el estado actual está procesándose en segundo plano
  useEffect(() => {
    if (data && (data.status === 'PENDING' || data.status === 'TRANSCRIBING' || data.status === 'SUMMARIZING')) {
      startPolling();
    } else {
      stopPolling();
    }
  }, [data, startPolling]);

  const handleRefresh = async () => {
    setRefreshing(true);
    await fetchDetails(true);
  };

  if (loading) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator size="large" color={theme.colors.primary} />
      </View>
    );
  }

  const isProcessing = data?.status !== 'COMPLETED' && data?.status !== 'FAILED';

  return (
    <ScrollView 
      style={styles.container} 
      contentContainerStyle={styles.content}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={handleRefresh} />}
    >
      <Stack.Screen options={{ title: data?.category ?? 'Detalle de Clase', headerShown: true }} />

      <View style={styles.header}>
        <Text style={styles.date}>
          {data?.createdAt ? new Date(data.createdAt).toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric', month: 'long' }) : ''}
        </Text>
        {data?.status && <ProcessingStatusBadge status={data.status} />}
      </View>

      {/* Contenedor del Resumen Ejecutivo generado por la IA */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>📚 Resumen Ejecutivo de la IA</Text>
        {isProcessing ? (
          <View style={styles.processingContainer}>
            <ActivityIndicator size="small" color={theme.colors.primary} style={{ marginBottom: 8 }} />
            <Text style={styles.processingText}>
              La IA está procesando tu clase. Esta pantalla se actualizará sola en unos segundos...
            </Text>
          </View>
        ) : (
          <Text style={styles.bodyText}>
            {data?.summary?.executiveSummary ?? 'No se pudo generar el resumen.'}
          </Text>
        )}
      </View>

      {/* Contenedor del texto transcrito */}
      {!isProcessing && data?.transcript && (
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>🗣️ Transcripción Completa</Text>
          <Text style={styles.transcriptText}>{data.transcript}</Text>
        </View>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: theme.colors.background },
  content: { padding: 20, gap: 20 },
  centered: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: theme.colors.background },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', borderBottomWidth: 1, borderBottomColor: '#E2E8F0', paddingBottom: 12 },
  date: { fontSize: 14, color: theme.colors.textMuted, textTransform: 'capitalize' },
  section: { backgroundColor: theme.colors.white, borderRadius: 12, padding: 16, elevation: 1 },
  sectionTitle: { fontSize: 16, fontWeight: '700', color: theme.colors.text, marginBottom: 10 },
  bodyText: { fontSize: 15, color: theme.colors.text, lineHeight: 22 },
  transcriptText: { fontSize: 14, color: '#4A5568', lineHeight: 20, fontStyle: 'italic' },
  processingContainer: { paddingVertical: 12, alignItems: 'center', justifyContent: 'center' },
  processingText: { fontSize: 14, color: theme.colors.textMuted, textAlign: 'center', lineHeight: 20 },
});
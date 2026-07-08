import { View, Text, StyleSheet } from 'react-native';
import { theme } from '../../constants/theme';
import { ProcessingStatus } from '../../hooks/useProcessingStatus';

const STATUS_CONFIG: Record<ProcessingStatus, { label: string; color: string }> = {
  PENDING: { label: 'En cola', color: theme.colors.textMuted },
  TRANSCRIBING: { label: 'Transcribiendo audio...', color: theme.colors.primary },
  SUMMARIZING: { label: 'Generando resumen...', color: theme.colors.primary },
  COMPLETED: { label: 'Completado', color: theme.colors.success },
  FAILED: { label: 'Error en el procesamiento', color: theme.colors.danger },
};

export function ProcessingStatusBadge({ status }: { status: ProcessingStatus }) {
  const config = STATUS_CONFIG[status];

  return (
    <View style={[styles.badge, { backgroundColor: `${config.color}20` }]}>
      <View style={[styles.dot, { backgroundColor: config.color }]} />
      <Text style={[styles.label, { color: config.color }]}>{config.label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
    gap: 8,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  label: {
    fontSize: 13,
    fontWeight: '600',
  },
});
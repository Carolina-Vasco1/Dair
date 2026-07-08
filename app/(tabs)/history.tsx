import { useCallback, useState } from 'react';
import { View, Text, FlatList, Pressable, StyleSheet, RefreshControl } from 'react-native';
import { useRouter, useFocusEffect } from 'expo-router';
import { audioService } from '../../src/services/api/audio.service';
import { ProcessingStatusBadge } from '../../src/components/audio/ProcessingStatusBadge';
import { theme } from '../../src/constants/theme';

interface HistoryItem {
  id: string;
  status: 'PENDING' | 'TRANSCRIBING' | 'SUMMARIZING' | 'COMPLETED' | 'FAILED';
  createdAt: string;
  summary?: { executiveSummary: string };
}

export default function HistoryScreen() {
  const router = useRouter();
  const [items, setItems] = useState<HistoryItem[]>([]);
  const [refreshing, setRefreshing] = useState(false);

  const loadHistory = useCallback(async () => {
    const data = await audioService.getHistory();
    setItems(data);
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadHistory();
    }, [loadHistory])
  );

  const handleRefresh = async () => {
    setRefreshing(true);
    await loadHistory();
    setRefreshing(false);
  };

  return (
    <FlatList
      style={styles.container}
      contentContainerStyle={styles.content}
      data={items}
      keyExtractor={(item) => item.id}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={handleRefresh} />}
      ListEmptyComponent={
        <Text style={styles.emptyText}>Aún no tienes grabaciones. ¡Graba tu primera nota!</Text>
      }
      renderItem={({ item }) => (
        <Pressable style={styles.card} onPress={() => router.push(`/recording/${item.id}`)}>
          <View style={styles.cardHeader}>
            <Text style={styles.cardDate}>
              {new Date(item.createdAt).toLocaleDateString('es-ES', { day: 'numeric', month: 'short' })}
            </Text>
            <ProcessingStatusBadge status={item.status} />
          </View>
          <Text style={styles.cardPreview} numberOfLines={2}>
            {item.summary?.executiveSummary ?? 'Procesando resumen...'}
          </Text>
        </Pressable>
      )}
    />
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: theme.colors.background },
  content: { padding: 16, gap: 12 },
  emptyText: {
    textAlign: 'center',
    color: theme.colors.textMuted,
    marginTop: 60,
    fontSize: 14,
  },
  card: {
    backgroundColor: theme.colors.white,
    borderRadius: 12,
    padding: 16,
    gap: 10,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  cardDate: {
    fontSize: 12,
    color: theme.colors.textMuted,
  },
  cardPreview: {
    fontSize: 14,
    color: theme.colors.text,
    lineHeight: 20,
  },
});
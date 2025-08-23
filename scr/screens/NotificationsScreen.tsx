// src/screens/NotificationsScreen.tsx
import React, { useCallback, useEffect, useState } from 'react';
import { Alert, FlatList, RefreshControl, Text, TouchableOpacity, View } from 'react-native';
import { colors } from '../ui/theme';
import { Card, Loader, Row, styles } from '../ui/components';
import { getAccountId } from '../ui/config';
import { notificationsApi } from '../api/client';

type NotificationItem = {
  id: number;
  title?: string;
  createdAt?: string;
  status?: 'PENDING' | 'READ' | string;
};

export default function NotificationsScreen() {
  const [items, setItems] = useState<NotificationItem[] | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      setErr(null);
      const accountId = await getAccountId();
      const res = await notificationsApi.list(accountId, { limit: 50 });
      setItems(res.data || []);
    } catch (e: any) {
      setErr(e?.message ?? 'Error cargando notificaciones');
      setItems([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const onRefresh = async () => {
    try {
      setRefreshing(true);
      await load();
    } finally {
      setRefreshing(false);
    }
  };

  const markAllRead = async () => {
    try {
      const accountId = await getAccountId();
      await notificationsApi.markAllRead(accountId);
      await load();
    } catch (e: any) {
      Alert.alert('Error', e?.message ?? 'No se pudo marcar todo leído');
    }
  };

  const deleteRead = async () => {
    try {
      const accountId = await getAccountId();
      await notificationsApi.deleteRead(accountId);
      await load();
    } catch (e: any) {
      Alert.alert('Error', e?.message ?? 'No se pudo borrar leídas');
    }
  };

  const markOne = async (id: number, status?: string) => {
    try {
      if (status === 'READ') return;
      await notificationsApi.markRead(id);
      await load();
    } catch (e: any) {
      Alert.alert('Error', e?.message ?? 'No se pudo marcar como leída');
    }
  };

  if (loading) return <Loader text="Cargando notificaciones…" />;

  if (err) {
    return (
      <View style={styles.center}>
        <Text style={{ color: colors.danger, fontWeight: '600', marginBottom: 8 }}>Error: {err}</Text>
        <TouchableOpacity
          onPress={load}
          style={{ backgroundColor: colors.accent, paddingHorizontal: 16, paddingVertical: 10, borderRadius: 8 }}
        >
          <Text style={{ color: 'white', fontWeight: '700' }}>Reintentar</Text>
        </TouchableOpacity>
      </View>
    );
  }

  const data = items ?? [];
  const empty = data.length === 0;

  return (
    <View style={[styles.screen, { padding: 12 }]}>
      <View style={{ flexDirection: 'row', gap: 10, marginBottom: 10 }}>
        <TouchableOpacity
          onPress={markAllRead}
          style={{ backgroundColor: colors.border, paddingHorizontal: 12, paddingVertical: 8, borderRadius: 8 }}
        >
          <Text style={{ color: colors.text, fontWeight: '700' }}>Marcar todo leído</Text>
        </TouchableOpacity>
        <TouchableOpacity
          onPress={deleteRead}
          style={{ backgroundColor: '#374151', paddingHorizontal: 12, paddingVertical: 8, borderRadius: 8 }}
        >
          <Text style={{ color: colors.text, fontWeight: '700' }}>Borrar leídas</Text>
        </TouchableOpacity>
      </View>

      <Card>
        {empty ? (
          <Text style={{ color: colors.muted }}>No hay notificaciones.</Text>
        ) : (
          <FlatList
            data={data}
            keyExtractor={(it, i) => String(it.id ?? i)}
            renderItem={({ item }) => (
              <TouchableOpacity onPress={() => markOne(item.id, item.status)}>
                <Row
                  left={
                    <Text style={{ color: colors.text, fontWeight: item.status === 'PENDING' ? '800' : '400' }}>
                      {item.title ?? 'Notificación'}
                    </Text>
                  }
                  right={item.createdAt ? new Date(item.createdAt).toLocaleDateString() : undefined}
                />
              </TouchableOpacity>
            )}
            ItemSeparatorComponent={() => <View style={{ height: 6 }} />}
            refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.accent} />}
            showsVerticalScrollIndicator={false}
          />
        )}
      </Card>
    </View>
  );
}

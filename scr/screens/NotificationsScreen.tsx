// src/screens/NotificationsScreen.tsx
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Alert,
  FlatList,
  RefreshControl
} from 'react-native';
import { Card, Loader, Row, styles } from '../ui/components';
import { TouchableOpacity, View, Text, ActivityIndicator } from 'react-native'; // si no lo tienes
import { colors, radius } from '../ui/theme';                                   // si no lo tienes
import { notificationsApi } from '../api/client';
import { getAccountId } from '../ui/config';


type NotificationItem = {
  id: number;
  type?: string;
  title?: string;
  message?: string;
  dueDate?: string;     // LocalDate en backend
  createdAt?: string;   // Instant en backend
  status?: 'PENDING' | 'READ';
};

type Filter = 'ALL' | 'PENDING' | 'READ';

export default function NotificationsScreen() {
  const [items, setItems] = useState<NotificationItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [filter, setFilter] = useState<Filter>('PENDING');
  const [selected, setSelected] = useState<Set<number>>(new Set());

  const load = useCallback(async () => {
    try {
      setErr(null);
      setLoading(true);
      const accountId = await getAccountId();
      const status = filter === 'ALL' ? undefined : filter;
      const res = await notificationsApi.list(accountId, { status });
      setItems(res.data || []);
      setSelected(new Set());
    } catch (e: any) {
      setErr(e?.message ?? 'Error cargando notificaciones');
      setItems([]);
    } finally {
      setLoading(false);
    }
  }, [filter]);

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

  const accountOps = useMemo(() => {
    return {
      markAllRead: async () => {
        const accountId = await getAccountId();
        await notificationsApi.markAllRead(accountId);
        await load();
      },
      deleteRead: async () => {
        const accountId = await getAccountId();
        await notificationsApi.deleteRead(accountId);
        await load();
      },
      markManyRead: async (ids: number[]) => {
        if (!ids.length) return;
        await notificationsApi.markManyRead(ids);
        await load();
      },
    };
  }, [load]);

  const toggleSelect = (id: number) => {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const markOneRead = async (id: number) => {
    try {
      await notificationsApi.markRead(id);
      await load();
    } catch (e: any) {
      Alert.alert('Error', e?.message ?? 'No se pudo marcar como leída');
    }
  };

  const fmtDate = (iso?: string) =>
    iso ? new Date(iso).toLocaleDateString() : '';

  if (loading) return <Loader text="Cargando notificaciones…" />;

  return (
    <View style={[styles.screen, { padding: 12 }]}>
      <Card>
        {/* Filtros */}
        <View style={{ flexDirection: 'row', gap: 8, marginBottom: 10 }}>
          {(['PENDING', 'READ', 'ALL'] as Filter[]).map((f) => {
            const active = filter === f;
            const label =
              f === 'PENDING' ? 'Pendientes' : f === 'READ' ? 'Leídas' : 'Todas';
            return (
              <TouchableOpacity
                key={f}
                onPress={() => setFilter(f)}
                style={{
                  backgroundColor: active ? colors.accent : '#0b1220',
                  borderWidth: 1,
                  borderColor: active ? 'transparent' : colors.border,
                  paddingVertical: 10,
                  paddingHorizontal: 12,
                  borderRadius: radius.md,
                }}
              >
                <Text style={{ color: active ? 'white' : colors.text, fontWeight: '800' }}>
                  {label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>

        {/* Acciones */}
        <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap', marginBottom: 8 }}>
          <TouchableOpacity
            onPress={() =>
              Alert.alert('Confirmación', '¿Marcar TODAS como leídas?', [
                { text: 'Cancelar', style: 'cancel' },
                { text: 'Sí', onPress: accountOps.markAllRead },
              ])
            }
            style={{
              backgroundColor: colors.border,
              paddingVertical: 10,
              paddingHorizontal: 12,
              borderRadius: radius.md,
            }}
          >
            <Text style={{ color: colors.text, fontWeight: '800' }}>Marcar todas leídas</Text>
          </TouchableOpacity>

          <TouchableOpacity
            onPress={() =>
              Alert.alert('Confirmación', '¿Borrar todas las leídas?', [
                { text: 'Cancelar', style: 'cancel' },
                { text: 'Sí', onPress: accountOps.deleteRead },
              ])
            }
            style={{
              backgroundColor: '#374151',
              paddingVertical: 10,
              paddingHorizontal: 12,
              borderRadius: radius.md,
            }}
          >
            <Text style={{ color: colors.text, fontWeight: '800' }}>Borrar leídas</Text>
          </TouchableOpacity>

          {selected.size > 0 && (
            <TouchableOpacity
              onPress={() => accountOps.markManyRead(Array.from(selected))}
              style={{
                backgroundColor: colors.accent,
                paddingVertical: 10,
                paddingHorizontal: 12,
                borderRadius: radius.md,
              }}
            >
              <Text style={{ color: 'white', fontWeight: '800' }}>
                Marcar seleccionadas ({selected.size})
              </Text>
            </TouchableOpacity>
          )}
        </View>

        {/* Lista */}
        {err ? (
          <View>
            <Text style={{ color: colors.danger, marginBottom: 8 }}>{err}</Text>
            <TouchableOpacity
              onPress={load}
              style={{
                backgroundColor: colors.accent,
                padding: 10,
                borderRadius: radius.md,
                alignSelf: 'flex-start',
              }}
            >
              <Text style={{ color: 'white', fontWeight: '800' }}>Reintentar</Text>
            </TouchableOpacity>
          </View>
        ) : items.length === 0 ? (
          <Text style={{ color: colors.muted }}>No hay notificaciones.</Text>
        ) : (
          <FlatList
            data={items}
            keyExtractor={(it) => String(it.id)}
            renderItem={({ item }) => {
              const isSelected = selected.has(item.id);
              const pending = item.status !== 'READ';
              return (
                <Row
                  left={
                    <TouchableOpacity onLongPress={() => toggleSelect(item.id)} onPress={() => toggleSelect(item.id)}>
                      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                        <Text style={{ color: isSelected ? colors.accent : colors.text, fontWeight: '700' }}>
                          {item.title ?? 'Notificación'}
                        </Text>
                        {pending && (
                          <View
                            style={{
                              width: 8,
                              height: 8,
                              borderRadius: 4,
                              backgroundColor: colors.accent,
                            }}
                          />
                        )}
                      </View>
                      {!!item.message && (
                        <Text style={{ color: colors.muted, marginTop: 2 }} numberOfLines={2}>
                          {item.message}
                        </Text>
                      )}
                    </TouchableOpacity>
                  }
                  right={
                    <View style={{ alignItems: 'flex-end' }}>
                      <Text style={{ color: colors.muted, fontSize: 12 }}>
                        {fmtDate(item.createdAt)}
                      </Text>
                      {pending && (
                        <TouchableOpacity
                          onPress={() => markOneRead(item.id)}
                          style={{
                            marginTop: 6,
                            backgroundColor: colors.border,
                            paddingVertical: 6,
                            paddingHorizontal: 10,
                            borderRadius: radius.sm,
                          }}
                        >
                          <Text style={{ color: colors.text, fontSize: 12, fontWeight: '800' }}>
                            Marcar leída
                          </Text>
                        </TouchableOpacity>
                      )}
                    </View>
                  }
                />
              );
            }}
            ItemSeparatorComponent={() => <View style={{ height: 8 }} />}
            refreshControl={
              <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.accent} />
            }
            showsVerticalScrollIndicator={false}
          />
        )}
      </Card>
    </View>
  );
}

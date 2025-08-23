import React, { useEffect, useMemo, useState } from 'react';
import { FlatList, Text, View } from 'react-native';
import { RouteProp, useRoute } from '@react-navigation/native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { Loader, Row, styles } from '../ui/components';
import { colors } from '../ui/theme';
import { dashboardApi } from '../api/client';
import { ACCOUNT_ID, DASHBOARD_DEFAULTS } from '../ui/config';
import type { DashboardDto } from '../api/models';
import { mapDashboardToUI } from '../api/models';
import type { RootStackParamList } from '../navigation';

export type NotificationItem = { id: string | number; title: string; createdAt?: string };

type ScreenRoute = RouteProp<RootStackParamList, 'Notifications'>;

export default function NotificationsScreen() {
  const route = useRoute<ScreenRoute>();
  const initialItems = route.params?.items;

  const [items, setItems] = useState<NotificationItem[] | null>(initialItems ?? null);
  const [loading, setLoading] = useState(!initialItems); // si no vinieron por params, cargamos
  const [err, setErr] = useState<string | null>(null);

  useEffect(() => {
    if (initialItems && initialItems.length >= 0) return; // ya tenemos datos desde el Dashboard
    (async () => {
      try {
        setLoading(true);
        setErr(null);
        const res = await dashboardApi.get(ACCOUNT_ID, DASHBOARD_DEFAULTS);
        const ui = mapDashboardToUI(res.data as DashboardDto);
        setItems(ui.notifications);
      } catch (e: any) {
        setErr(e?.message ?? 'Error cargando notificaciones');
      } finally {
        setLoading(false);
      }
    })();
  }, [initialItems]);

  const data = useMemo(() => items ?? [], [items]);

  if (loading) return <Loader text="Cargando notificaciones…" />;
  if (err) {
    return (
      <View style={styles.center}>
        <Text style={{ color: colors.danger, fontWeight: '600', marginBottom: 8 }}>Error: {err}</Text>
        <Text style={styles.muted}>Verifica la conexión con el backend.</Text>
      </View>
    );
  }
  if (data.length === 0) {
    return (
      <View style={styles.center}>
        <Text style={styles.muted}>No hay notificaciones.</Text>
      </View>
    );
  }

  return (
    <View style={[styles.screen, { padding: 12 }]}>
      <FlatList
        data={data}
        keyExtractor={(it, i) => String(it.id ?? i)}
        renderItem={({ item }) => (
          <Row
            left={item.title ?? 'Notificación'}
            right={item.createdAt ? new Date(item.createdAt).toLocaleDateString() : undefined}
          />
        )}
        ItemSeparatorComponent={() => <View style={{ height: 6 }} />}
        showsVerticalScrollIndicator={false}
      />
    </View>
  );
}

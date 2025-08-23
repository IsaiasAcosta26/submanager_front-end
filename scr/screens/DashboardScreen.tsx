import React, { useEffect, useMemo, useState } from 'react';
import { SectionList, Text, View } from 'react-native';
import { DASHBOARD_DEFAULTS, getAccountId } from '../ui/config';
import { dashboardApi } from '../api/client';
import type { DashboardDto, DashboardUI } from '../api/models';
import { mapDashboardToUI } from '../api/models';
import { Card, Loader, Row, SectionHeader, styles } from '../ui/components';
import { colors } from '../ui/theme';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useNavigation } from '@react-navigation/native';
import type { RootStackParamList } from '../navigation';

type SectionKey = 'summary' | 'top' | 'monthly' | 'notifs';
type SectionItem = { kind: SectionKey };

export default function DashboardScreen() {
  const [data, setData] = useState<DashboardUI | null>(null);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState<string | null>(null);

  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();

  useEffect(() => {
    (async () => {
      try {
        setLoading(true);
        setErr(null);
        const accountId = await getAccountId();
        const res = await dashboardApi.get(accountId, DASHBOARD_DEFAULTS);
        const ui = mapDashboardToUI(res.data as DashboardDto);
        setData(ui);
      } catch (e: any) {
        setErr(e?.message ?? 'Error cargando dashboard');
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const sections = useMemo(() => {
    const s: Array<{ key: SectionKey; title: string; data: SectionItem[]; actionLabel?: string }> = [
      { key: 'summary',  title: 'Resumen',                     data: [{ kind: 'summary' }] },
      { key: 'top',      title: 'Top categorías',              data: [{ kind: 'top' }]     },
      { key: 'monthly',  title: 'Gasto mensual',               data: [{ kind: 'monthly' }] },
      { key: 'notifs',   title: 'Notificaciones (últimas 5)',  data: [{ kind: 'notifs' }], actionLabel: 'Ver todas' },
    ];
    return s;
  }, []);

  if (loading) return <Loader text="Cargando dashboard…" />;

  if (err) {
    return (
      <View style={styles.center}>
        <Text style={{ color: colors.danger, fontWeight: '600', marginBottom: 8 }}>Error: {err}</Text>
        <Text style={styles.muted}>Verifica que el backend esté arriba y accesible.</Text>
      </View>
    );
  }

  if (!data) {
    return (
      <View style={styles.center}>
        <Text style={styles.muted}>Sin datos</Text>
      </View>
    );
  }

  return (
    <SectionList
      style={styles.screen}
      contentContainerStyle={styles.content}
      sections={sections}
      keyExtractor={(_, i) => String(i)}
      renderSectionHeader={({ section }) => (
        <SectionHeader
          title={section.title}
          actionLabel={section.actionLabel}
          onActionPress={
            section.key === 'notifs'
              ? () => navigation.navigate('Notifications', { items: data.notifications })
              : undefined
          }
        />
      )}
      renderItem={({ section }) => {
        switch (section.key as SectionKey) {
          case 'summary':
            return (
              <Card>
                <Text style={styles.kpiLabel}>Total (últimos {data.summary.periodDays} días)</Text>
                <Text style={styles.kpiValue}>${(data.summary.totalSpend).toFixed(2)}</Text>
              </Card>
            );
          case 'top':
            return (
              <Card>
                {data.topCategories.length === 0 ? (
                  <Text style={styles.muted}>No hay categorías.</Text>
                ) : (
                  <View>
                    {data.topCategories.map((item, idx) => (
                      <Row key={idx} left={item.category} right={`$${item.amount.toFixed(2)}`} />
                    ))}
                  </View>
                )}
              </Card>
            );
          case 'monthly':
            return (
              <Card>
                {data.monthlySpend.length === 0 ? (
                  <Text style={styles.muted}>Sin series de gasto.</Text>
                ) : (
                  <View>
                    {data.monthlySpend.map((item, idx) => (
                      <Row key={idx} left={item.label} right={`$${item.amount.toFixed(2)}`} />
                    ))}
                  </View>
                )}
              </Card>
            );
          case 'notifs':
            const preview = data.notifications.slice(0, 5);
            return (
              <Card>
                {preview.length === 0 ? (
                  <Text style={styles.muted}>No hay notificaciones.</Text>
                ) : (
                  <View>
                    {preview.map((n, idx) => (
                      <Row
                        key={String(n.id ?? idx)}
                        left={n.title ?? 'Notificación'}
                        right={n.createdAt ? new Date(n.createdAt).toLocaleDateString() : undefined}
                      />
                    ))}
                  </View>
                )}
              </Card>
            );
          default:
            return null;
        }
      }}
      stickySectionHeadersEnabled={false}
      showsVerticalScrollIndicator={false}
    />
  );
}

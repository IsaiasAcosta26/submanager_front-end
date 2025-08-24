// src/screens/DashboardScreen.tsx
import React, { useEffect, useMemo, useState } from 'react';
import { SectionList, Text, View, TouchableOpacity } from 'react-native';
import { getAccountId, getDashboardFilters, setDashboardFilters, type DashboardFilters } from '../ui/config';
import { dashboardApi } from '../api/client';
import type { DashboardDto, DashboardUI } from '../api/models';
import { mapDashboardToUI } from '../api/models';
import { Card, Loader, SectionHeader, styles } from '../ui/components';
import { colors, radius } from '../ui/theme'; // ← añade radius (nuevo)
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useNavigation } from '@react-navigation/native';
import type { RootStackParamList } from '../navigation';
import { MonthlySpendChart, TopCategoriesBar } from '../ui/charts';
import FiltersModal from '../ui/FiltersModal';
import { SkeletonDashboard } from '../ui/skeletons';

type SectionKey = 'summary' | 'top' | 'monthly' | 'upcoming' | 'notifs';
type SectionItem = { kind: SectionKey };

export default function DashboardScreen() {
  const [data, setData] = useState<DashboardUI | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [filters, setFiltersState] = useState<DashboardFilters | null>(null);
  const [showFilters, setShowFilters] = useState(false);

  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();

  async function loadDashboard(f: DashboardFilters) {
    const accountId = await getAccountId();
    const res = await dashboardApi.get(accountId, f);
    const ui = mapDashboardToUI(res.data as DashboardDto);
    setData(ui);
  }

  // primera carga
  useEffect(() => {
    (async () => {
      try {
        setLoading(true);
        setErr(null);
        const f = await getDashboardFilters();
        setFiltersState(f);
        await loadDashboard(f);
      } catch (e: any) {
        setErr(e?.message ?? 'Error cargando dashboard');
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const onRetry = async () => {
    if (!filters) return;
    try {
      setErr(null);
      setLoading(true);
      await loadDashboard(filters);
    } catch (e: any) {
      setErr(e?.message ?? 'Error cargando dashboard');
    } finally {
      setLoading(false);
    }
  };

  const onRefresh = async () => {
    if (!filters) return;
    try {
      setRefreshing(true);
      await loadDashboard(filters);
    } finally {
      setRefreshing(false);
    }
  };

  const sections = useMemo(() => {
    const s: Array<{ key: SectionKey; title: string; data: SectionItem[]; actionLabel?: string }> = [
      { key: 'summary',  title: 'Resumen',                     data: [{ kind: 'summary' }], actionLabel: 'Filtros' },
      { key: 'top',      title: 'Top categorías',              data: [{ kind: 'top' }]     },
      { key: 'monthly',  title: 'Gasto mensual',               data: [{ kind: 'monthly' }] },
      // ➕ nueva sección para navegar a Suscripciones con filtro
      { key: 'upcoming', title: 'Próximas renovaciones',       data: [{ kind: 'upcoming' }], actionLabel: 'Ver todas' },
      { key: 'notifs',   title: 'Notificaciones (últimas 5)',  data: [{ kind: 'notifs' }], actionLabel: 'Ver todas' },
    ];
    return s;
  }, []);

  // skeletons en primera carga
  if (loading && !data) return <SkeletonDashboard />;

  if (err) {
    return (
      <View style={styles.center}>
        <Text style={{ color: colors.danger, fontWeight: '600', marginBottom: 8 }}>Error: {err}</Text>
        <TouchableOpacity
          onPress={onRetry}
          style={{ backgroundColor: colors.accent, paddingHorizontal: 16, paddingVertical: 10, borderRadius: 8 }}
        >
          <Text style={{ color: 'white', fontWeight: '700' }}>Reintentar</Text>
        </TouchableOpacity>
      </View>
    );
  }

  if (!data || !filters) {
    return (
      <View style={styles.center}>
        <Text style={styles.muted}>Sin datos</Text>
      </View>
    );
  }

  return (
    <>
      <SectionList
        style={styles.screen}
        contentContainerStyle={styles.content}
        sections={sections}
        keyExtractor={(_, i) => String(i)}
        refreshing={refreshing}
        onRefresh={onRefresh}
        renderSectionHeader={({ section }) => (
          <SectionHeader
            title={section.title}
            actionLabel={section.actionLabel}
            onActionPress={
              section.key === 'notifs'
                ? () => navigation.navigate('Notifications', { items: data.notifications })
                : section.key === 'summary'
                  ? () => setShowFilters(true)
                  // ➕ si está en “Próximas”, abrimos Suscripciones con preset
                  : section.key === 'upcoming'
                    ? () => navigation.navigate('Subscriptions', { preset: 'upcoming', days: 14 } as any)
                    : undefined
            }
          />
        )}
        renderItem={({ section }) => {
          switch (section.key as SectionKey) {
            case 'summary':
              return (
                <Card>
                  <Text style={styles.kpiLabel}>
                    Total (últimos {filters.days} días) • Notifs {filters.notificationsLimit} • Top {filters.topCategories}
                  </Text>
                  <Text style={styles.kpiValue}>${(data.total ?? 0).toFixed(2)}</Text>
                </Card>
              );

            case 'top':
              return (
                <Card>
                  <TopCategoriesBar
                    items={data.topCategories.map(c => ({ category: c.name, amount: c.amount }))}
                  />
                  {/* ➕ Chips para navegar al detalle por categoría (ADITIVO, no reemplaza nada) */}
                  <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 10 }}>
                    {data.topCategories.map((c) => (
                      <TouchableOpacity
                        key={c.name}
                        onPress={() => navigation.navigate('CategoryDetail', { category: c.name, amount: c.amount })}
                        style={{
                          backgroundColor: '#0b1220',
                          borderWidth: 1,
                          borderColor: colors.border,
                          paddingVertical: 6,
                          paddingHorizontal: 10,
                          borderRadius: radius.md,
                        }}
                      >
                        <Text style={{ color: colors.text, fontWeight: '700' }}>{c.name}</Text>
                      </TouchableOpacity>
                    ))}
                  </View>
                </Card>
              );

            case 'monthly':
              return (
                <Card>
                  <MonthlySpendChart series={data.monthlySpend} />
                </Card>
              );

            // ➕ vista corta de próximas (para que “Ver todas” tenga sentido)
            case 'upcoming': {
              const items = (data.upcoming ?? []).slice(0, 3);
              return (
                <Card>
                  {items.length === 0 ? (
                    <Text style={styles.muted}>No hay renovaciones cercanas.</Text>
                  ) : (
                    <View>
                      {items.map((u, idx) => (
                        <View
                          key={String(u.id ?? idx)}
                          style={{
                            flexDirection: 'row',
                            justifyContent: 'space-between',
                            paddingVertical: 10,
                            borderBottomColor: '#1f2937',
                            borderBottomWidth: idx < items.length - 1 ? 1 : 0,
                          }}
                        >
                          <Text style={{ color: colors.text, fontWeight: '700' }}>
                            {u.name ?? u.provider ?? 'N/A'}
                          </Text>
                          <Text style={{ color: colors.text }}>
                            {(u.currency ? u.currency + ' ' : '') + Number(u.price ?? 0).toFixed(2)}
                            {' · '}
                            {u.nextRenewalDate ? new Date(u.nextRenewalDate).toLocaleDateString() : ''}
                          </Text>
                        </View>
                      ))}
                    </View>
                  )}
                </Card>
              );
            }

            case 'notifs': {
              const preview = data.notifications.slice(0, 5);
              return (
                <Card>
                  {preview.length === 0 ? (
                    <Text style={styles.muted}>No hay notificaciones.</Text>
                  ) : (
                    <View>
                      {preview.map((n, idx) => (
                        <View
                          key={String(n.id ?? idx)}
                          style={{
                            flexDirection: 'row',
                            justifyContent: 'space-between',
                            paddingVertical: 10,
                            borderBottomColor: '#1f2937',
                            borderBottomWidth: 1,
                          }}
                        >
                          <Text style={{ color: colors.text }}>{n.title ?? 'Notificación'}</Text>
                          <Text style={{ color: colors.text }}>
                            {n.createdAt ? new Date(n.createdAt).toLocaleDateString() : ''}
                          </Text>
                        </View>
                      ))}
                    </View>
                  )}
                </Card>
              );
            }

            default:
              return null;
          }
        }}
        stickySectionHeadersEnabled={false}
        showsVerticalScrollIndicator={false}
      />

      {/* Modal de filtros */}
      <FiltersModal
        visible={showFilters}
        initial={filters}
        onClose={() => setShowFilters(false)}
        onSave={async (next) => {
          setShowFilters(false);
          const merged = await setDashboardFilters(next);
          setFiltersState(merged);
          try {
            setLoading(true);
            await loadDashboard(merged);
          } finally {
            setLoading(false);
          }
        }}
      />
    </>
  );
}

// src/screens/SubscriptionsListScreen.tsx
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { FlatList, RefreshControl, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { Card, Loader, Row, styles } from '../ui/components';
import { colors, radius } from '../ui/theme';
import { getAccountId } from '../ui/config';
import { subscriptionsApi } from '../api/client';
import { useRoute, RouteProp } from '@react-navigation/native';
import type { RootStackParamList } from '../navigation';
// ➕ persistencia del preset
import { getSubscriptionsPreset, setSubscriptionsPreset } from '../ui/prefs';

type Sub = {
  id: number;
  name?: string;
  provider?: string;
  price?: number;
  currency?: string;
  nextRenewalDate?: string;
  status?: string;
};

type Page<T> = {
  content: T[];
  number: number;
  size: number;
  totalPages: number;
  totalElements: number;
  last?: boolean;
  first?: boolean;
};

// util para YYYY-MM-DD sin problemas de zona horaria
const fmtDate = (d: Date) => {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${dd}`;
};

export default function SubscriptionsListScreen() {
  const route = useRoute<RouteProp<RootStackParamList, 'Subscriptions'>>();
  const routePreset = route.params?.preset;
  const routeDays = route.params?.days ?? undefined;

  const [preset, setPreset] = useState<typeof routePreset>(undefined);
  const [days, setDays] = useState<number>(routeDays ?? 14);

  const [query, setQuery] = useState('');
  const [page, setPage] = useState<Page<Sub> | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [fetchingMore, setFetchingMore] = useState(false);

  // carga inicial: preferimos parámetros de ruta; si no hay, usamos lo persistido
  useEffect(() => {
    (async () => {
      const stored = await getSubscriptionsPreset(); // { preset?: 'upcoming', days?: number } | null
      const effectivePreset = routePreset ?? stored?.preset;
      const effectiveDays = routeDays ?? stored?.days ?? 14;
      setPreset(effectivePreset);
      setDays(effectiveDays);
      await load(true, { preset: effectivePreset, days: effectiveDays });
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // carga (acepta override para usar valores antes de que setState surta efecto)
  const load = useCallback(
    async (reset = true, override?: { preset?: 'upcoming'; days?: number }) => {
      try {
        setErr(null);
        if (reset) setLoading(true);
        const accountId = await getAccountId();
        const p = reset ? 0 : (page?.number ?? 0) + 1;

        const effPreset = override?.preset ?? preset;
        const effDays = override?.days ?? days;

        const params: Record<string, any> = {
          accountId,
          nameContains: query || undefined,
          page: p,
          size: 10,
          sortBy: 'nextRenewalDate',
          direction: 'asc',
        };

        if (effPreset === 'upcoming') {
          const from = new Date();
          const to = new Date();
          to.setDate(to.getDate() + (effDays ?? 14));
          params.renewalFrom = fmtDate(from);
          params.renewalTo = fmtDate(to);
        }

        const res = await subscriptionsApi.search(params);
        const data: Page<Sub> = res.data;
        setPage((prev) =>
          reset || !prev ? data : { ...data, content: [...(prev.content || []), ...data.content] }
        );
      } catch (e: any) {
        setErr(e?.message ?? 'Error cargando suscripciones');
        setPage({ content: [], number: 0, size: 10, totalPages: 0, totalElements: 0 });
      } finally {
        if (reset) setLoading(false);
      }
    },
    [query, page?.number, preset, days]
  );

  const onRefresh = async () => {
    try {
      setRefreshing(true);
      await load(true);
    } finally {
      setRefreshing(false);
    }
  };

  const onEnd = async () => {
    if (!page || fetchingMore || page.last) return;
    try {
      setFetchingMore(true);
      await load(false);
    } finally {
      setFetchingMore(false);
    }
  };

  const items = useMemo(() => page?.content ?? [], [page]);

  const onPickDays = async (d: number) => {
    setDays(d);
    if (preset !== 'upcoming') setPreset('upcoming');
    await setSubscriptionsPreset({ preset: 'upcoming', days: d });
    await load(true, { preset: 'upcoming', days: d });
  };

  const onClearPreset = async () => {
    setPreset(undefined);
    await setSubscriptionsPreset(null);
    await load(true, { preset: undefined });
  };

  if (loading && !page) return <Loader text="Cargando suscripciones…" />;

  return (
    <View style={[styles.screen, { padding: 12 }]}>
      <Card>
        <TextInput
          placeholder="Buscar por nombre…"
          placeholderTextColor={colors.muted}
          value={query}
          onChangeText={setQuery}
          onSubmitEditing={() => load(true)}
          style={{
            backgroundColor: '#0b1220',
            color: colors.text,
            borderRadius: radius.md,
            padding: 12,
            borderWidth: 1,
            borderColor: colors.border,
            marginBottom: 10,
          }}
        />

        {/* Aviso y chips cuando el preset 'upcoming' está activo */}
        {preset === 'upcoming' && (
          <View
            style={{
              backgroundColor: '#0b1220',
              borderColor: colors.border,
              borderWidth: 1,
              padding: 10,
              borderRadius: radius.md,
              marginBottom: 10,
            }}
          >
            <Text style={{ color: colors.text, marginBottom: 8 }}>
              Mostrando renovaciones de los próximos {days} días.
            </Text>

            <View style={{ flexDirection: 'row', gap: 8, marginBottom: 8 }}>
              {[7, 14, 30].map((d) => {
                const active = days === d;
                return (
                  <TouchableOpacity
                    key={d}
                    onPress={() => onPickDays(d)}
                    style={{
                      paddingHorizontal: 12,
                      paddingVertical: 8,
                      borderRadius: 999,
                      borderWidth: 1,
                      borderColor: active ? colors.accent : colors.border,
                      backgroundColor: active ? colors.accent : 'transparent',
                      marginRight: 8,
                    }}
                  >
                    <Text style={{ color: active ? 'white' : colors.text, fontWeight: '700' }}>{d} días</Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            <TouchableOpacity
              onPress={onClearPreset}
              style={{
                backgroundColor: colors.accent,
                paddingHorizontal: 12,
                paddingVertical: 8,
                borderRadius: 8,
                alignSelf: 'flex-start',
              }}
            >
              <Text style={{ color: 'white', fontWeight: '700' }}>Quitar filtro</Text>
            </TouchableOpacity>
          </View>
        )}

        {err ? (
          <View>
            <Text style={{ color: colors.danger, marginBottom: 8 }}>{err}</Text>
            <TouchableOpacity
              onPress={() => load(true)}
              style={{ backgroundColor: colors.accent, padding: 10, borderRadius: 8, alignSelf: 'flex-start' }}
            >
              <Text style={{ color: 'white', fontWeight: '700' }}>Reintentar</Text>
            </TouchableOpacity>
          </View>
        ) : items.length === 0 ? (
          <Text style={{ color: colors.muted }}>No hay suscripciones.</Text>
        ) : (
          <FlatList
            data={items}
            keyExtractor={(it) => String(it.id)}
            renderItem={({ item }) => {
              const price =
                item.price != null ? `${item.currency ?? ''} ${Number(item.price).toFixed(2)}` : '';
              const next = item.nextRenewalDate ? new Date(item.nextRenewalDate).toLocaleDateString() : '—';
              return (
                <Row
                  left={
                    <View>
                      <Text style={{ color: colors.text, fontWeight: '700' }}>{item.name ?? '—'}</Text>
                      <Text style={{ color: colors.muted, fontSize: 12 }}>{item.provider ?? ''}</Text>
                    </View>
                  }
                  right={
                    <View style={{ alignItems: 'flex-end' }}>
                      <Text style={{ color: colors.text }}>{price}</Text>
                      <Text style={{ color: colors.muted, fontSize: 12 }}>{next}</Text>
                    </View>
                  }
                />
              );
            }}
            ItemSeparatorComponent={() => <View style={{ height: 8 }} />}
            refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.accent} />}
            onEndReachedThreshold={0.2}
            onEndReached={onEnd}
            ListFooterComponent={
              fetchingMore ? (
                <Text style={{ color: colors.muted, textAlign: 'center', paddingVertical: 8 }}>Cargando…</Text>
              ) : null
            }
            showsVerticalScrollIndicator={false}
          />
        )}
      </Card>
    </View>
  );
}

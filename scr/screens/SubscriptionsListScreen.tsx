// src/screens/SubscriptionsListScreen.tsx
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { FlatList, RefreshControl, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { Card, Loader, Row, styles } from '../ui/components';
import { colors, radius } from '../ui/theme';
import { getAccountId } from '../ui/config';
import { subscriptionsApi } from '../api/client';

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

export default function SubscriptionsListScreen() {
  const [query, setQuery] = useState('');
  const [page, setPage] = useState<Page<Sub> | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [fetchingMore, setFetchingMore] = useState(false);

  const load = useCallback(async (reset = true) => {
    try {
      setErr(null);
      if (reset) setLoading(true);
      const accountId = await getAccountId();
      const p = reset ? 0 : (page?.number ?? 0) + 1;
      const res = await subscriptionsApi.search({
        accountId,
        nameContains: query || undefined,
        page: p,
        size: 10,
        sortBy: 'nextRenewalDate',
        direction: 'asc',
      });
      const data: Page<Sub> = res.data;
      setPage((prev) => (reset || !prev ? data : { ...data, content: [...(prev.content || []), ...data.content] }));
    } catch (e: any) {
      setErr(e?.message ?? 'Error cargando suscripciones');
      setPage({ content: [], number: 0, size: 10, totalPages: 0, totalElements: 0 });
    } finally {
      if (reset) setLoading(false);
    }
  }, [query, page?.number]);

  useEffect(() => {
    load(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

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

  if (loading) return <Loader text="Cargando suscripciones…" />;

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
                item.price != null
                  ? `${item.currency ?? ''} ${Number(item.price).toFixed(2)}`
                  : '';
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
              fetchingMore ? <Text style={{ color: colors.muted, textAlign: 'center', paddingVertical: 8 }}>Cargando…</Text> : null
            }
            showsVerticalScrollIndicator={false}
          />
        )}
      </Card>
    </View>
  );
}

// src/screens/CategoryDetailScreen.tsx
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { FlatList, RefreshControl, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { useRoute, RouteProp } from '@react-navigation/native';
import type { RootStackParamList } from '../navigation';
import { colors, radius } from '../ui/theme';
import { Card, Loader, Row, styles } from '../ui/components';
import { getAccountId } from '../ui/config';
import { subscriptionsApi } from '../api/client';
import { http } from '../api/http';
import { normalizePage, type PageUI } from '../api/models';

type RouteProps = RouteProp<RootStackParamList, 'CategoryDetail'>;

type Sub = {
  id: number;
  name?: string;
  provider?: string;
  price?: number;
  currency?: string;
  nextRenewalDate?: string;
  status?: string;
};

export default function CategoryDetailScreen() {
  const { params } = useRoute<RouteProps>();
  const categoryName = params?.category ?? '';
  const categoryMonthly = params?.amount ?? 0;

  const [categoryId, setCategoryId] = useState<number | null>(null);
  const [query, setQuery] = useState('');
  const [page, setPage] = useState<PageUI<Sub> | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [fetchingMore, setFetchingMore] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  // Resuelve el ID de la categoría por su nombre usando /api/v1/categories
  const resolveCategoryId = useCallback(async () => {
    try {
      const res = await http.get('/categories');
      const list: Array<{ id: number; name: string }> = res.data ?? [];
      const match = list.find(
        (c) => c.name?.trim().toLowerCase() === categoryName.trim().toLowerCase()
      );
      setCategoryId(match?.id ?? null);

      if (!match) {
        console.warn('CategoryDetail: categoría no encontrada, usando búsqueda por nombre.');
      }
    } catch (e: any) {
      console.warn('CategoryDetail: error listando categorías', e?.message);
      setCategoryId(null);
    }
  }, [categoryName]);

  const load = useCallback(
    async (reset = true) => {
      try {
        setErr(null);
        if (reset) setLoading(true);

        const accountId = await getAccountId();
        const p = reset ? 0 : (page?.number ?? 0) + 1;

        const params: Record<string, any> = {
          accountId,
          page: p,
          size: 10,
          sortBy: 'nextRenewalDate',
          direction: 'asc',
        };

        if (categoryId != null) {
          params.categoryId = categoryId;
        } else {
          if (!query) params.nameContains = categoryName;
        }

        if (query) params.nameContains = query;

        const res = await subscriptionsApi.search(params);
        const data = normalizePage<Sub>(res.data);
        setPage((prev) =>
          reset || !prev ? data : { ...data, content: [...(prev.content || []), ...data.content], number: data.number }
        );
      } catch (e: any) {
        setErr(e?.message ?? 'Error cargando suscripciones');
        setPage({ content: [], number: 0, size: 10, totalPages: 0, totalElements: 0, first: true, last: true });
      } finally {
        if (reset) setLoading(false);
      }
    },
    [categoryId, categoryName, page?.number, query]
  );

  useEffect(() => {
    (async () => {
      await resolveCategoryId();
      await load(true);
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [resolveCategoryId]);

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

  if (loading) return <Loader text="Cargando categoría…" />;

  return (
    <View style={[styles.screen, { padding: 12 }]}>
      <Card>
        <Text style={{ color: colors.text, fontSize: 18, fontWeight: '800' }}>
          {categoryName}
        </Text>
        <Text style={{ color: colors.muted, marginBottom: 10 }}>
          Gasto mensual estimado: ${Number(categoryMonthly ?? 0).toFixed(2)}
          {categoryId == null ? '  •  (filtro por nombre)' : ''}
        </Text>

        <TextInput
          placeholder="Buscar en esta categoría…"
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
              style={{
                backgroundColor: colors.accent,
                padding: 10,
                borderRadius: 8,
                alignSelf: 'flex-start',
              }}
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
              const next = item.nextRenewalDate
                ? new Date(item.nextRenewalDate).toLocaleDateString()
                : '—';
              return (
                <Row
                  left={
                    <View>
                      <Text style={{ color: colors.text, fontWeight: '700' }}>
                        {item.name ?? '—'}
                      </Text>
                      <Text style={{ color: colors.muted, fontSize: 12 }}>
                        {item.provider ?? ''}
                      </Text>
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
            refreshControl={
              <RefreshControl
                refreshing={refreshing}
                onRefresh={onRefresh}
                tintColor={colors.accent}
              />
            }
            onEndReachedThreshold={0.2}
            onEndReached={onEnd}
            ListFooterComponent={
              fetchingMore ? (
                <Text
                  style={{
                    color: colors.muted,
                    textAlign: 'center',
                    paddingVertical: 8,
                  }}
                >
                  Cargando…
                </Text>
              ) : null
            }
            showsVerticalScrollIndicator={false}
          />
        )}
      </Card>
    </View>
  );
}

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { FlatList, RefreshControl, Text, TextInput, TouchableOpacity, View, Modal } from 'react-native';
import { Card, Loader, Row, styles } from '../ui/components';
import { colors, radius } from '../ui/theme';
import { getAccountId } from '../ui/config';
import { subscriptionsApi, tagsApi } from '../api/client';
import { useRoute, RouteProp, useNavigation } from '@react-navigation/native';
import type { RootStackParamList } from '../navigation';
import { getSubscriptionsPreset, setSubscriptionsPreset } from '../ui/prefs';
import { normalizePage, type PageUI } from '../api/models';
import type { BottomTabNavigationProp } from '@react-navigation/bottom-tabs';

type Nav = BottomTabNavigationProp<RootStackParamList, 'Subscriptions'>;

type Sub = {
  id: number;
  name?: string;
  provider?: string;
  price?: number;
  currency?: string;
  nextRenewalDate?: string;
  status?: string;
};
type Tag = { id: number; name: string; color?: string };

const fmtDate = (d: Date) => {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${dd}`;
};

export default function SubscriptionsListScreen() {
  const route = useRoute<RouteProp<RootStackParamList, 'Subscriptions'>>();
  const nav = useNavigation<Nav>();
  const routePreset = route.params?.preset;
  const routeDays = route.params?.days ?? undefined;

  const [preset, setPreset] = useState<typeof routePreset>(undefined);
  const [days, setDays] = useState<number>(routeDays ?? 14);

  const [query, setQuery] = useState('');
  const [page, setPage] = useState<PageUI<Sub> | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [fetchingMore, setFetchingMore] = useState(false);

  // tags filter
  const [tags, setTags] = useState<Tag[]>([]);
  const [tagOpen, setTagOpen] = useState(false);
  const [selectedTagIds, setSelectedTagIds] = useState<number[]>([]);
  const [tagsMode, setTagsMode] = useState<'any' | 'all'>('any');

  // Header button
  useEffect(() => {
    nav.setOptions({
      headerRight: () => (
        <TouchableOpacity
          onPress={() => nav.navigate('SubscriptionForm', { mode: 'create' })}
          style={{
            marginRight: 12,
            backgroundColor: colors.accent,
            paddingHorizontal: 10,
            paddingVertical: 6,
            borderRadius: radius.sm,
          }}
        >
          <Text style={{ color: 'white', fontWeight: '800' }}>Nueva</Text>
        </TouchableOpacity>
      ),
    });
  }, [nav]);

  // refetch on focus
  useEffect(() => {
    const unsub = nav.addListener('focus', () => load(true));
    return unsub;
  }, [nav]);

  // initial
  useEffect(() => {
    (async () => {
      const tagRes = await tagsApi.list().catch(() => ({ data: [] }));
      setTags(Array.isArray(tagRes.data) ? tagRes.data : []);

      if (routePreset) {
        setPreset(routePreset);
        setDays(routeDays ?? 14);
        await setSubscriptionsPreset({ preset: routePreset, days: routeDays ?? 14 } as any);
        await load(true, { preset: routePreset, days: routeDays ?? 14 });
        return;
      }
      const saved = await getSubscriptionsPreset();
      if (saved?.preset === 'upcoming') {
        setPreset('upcoming');
        setDays(Number(saved.days ?? 14));
        await load(true, { preset: 'upcoming', days: Number(saved.days ?? 14) });
        return;
      }
      setPreset(undefined);
      await load(true, { preset: undefined });
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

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

        if (selectedTagIds.length) {
          params.tagIds = selectedTagIds; // axios → tagIds=1&tagIds=2
          params.tagsMode = tagsMode;
        }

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
    [query, page?.number, preset, days, selectedTagIds, tagsMode]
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

  // presets
  const activateAll = async () => {
    setPreset(undefined);
    await setSubscriptionsPreset(null as any);
    await load(true, { preset: undefined });
  };
  const activateUpcoming = async (d?: number) => {
    const newDays = Number(d ?? days ?? 14);
    setPreset('upcoming');
    setDays(newDays);
    await setSubscriptionsPreset({ preset: 'upcoming', days: newDays } as any);
    await load(true, { preset: 'upcoming', days: newDays });
  };

  const toggleTag = (id: number) =>
    setSelectedTagIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));

  const clearTagFilter = async () => {
    setSelectedTagIds([]);
    await load(true);
  };

  const items = useMemo(() => page?.content ?? [], [page]);

  if (loading && !page) return <Loader text="Cargando suscripciones…" />;

  return (
    <View style={[styles.screen, { padding: 12 }]}>
      <Card>
        {/* BUSCADOR */}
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

        {/* TOGGLE: Todos | Próximos */}
        <View style={{ flexDirection: 'row', gap: 8, marginBottom: 10 }}>
          <TouchableOpacity
            onPress={activateAll}
            style={{
              paddingHorizontal: 14,
              paddingVertical: 8,
              borderRadius: 999,
              borderWidth: 1,
              borderColor: preset ? colors.border : colors.accent,
              backgroundColor: preset ? 'transparent' : colors.accent,
            }}
          >
            <Text style={{ color: preset ? colors.text : 'white', fontWeight: '700' }}>Todos</Text>
          </TouchableOpacity>

          <TouchableOpacity
            onPress={() => activateUpcoming()}
            style={{
              paddingHorizontal: 14,
              paddingVertical: 8,
              borderRadius: 999,
              borderWidth: 1,
              borderColor: preset === 'upcoming' ? colors.accent : colors.border,
              backgroundColor: preset === 'upcoming' ? colors.accent : 'transparent',
            }}
          >
            <Text style={{ color: preset === 'upcoming' ? 'white' : colors.text, fontWeight: '700' }}>Próximos</Text>
          </TouchableOpacity>

          {/* Botón Filtro por Tags */}
          <TouchableOpacity
            onPress={() => setTagOpen(true)}
            style={{
              marginLeft: 'auto',
              paddingHorizontal: 14,
              paddingVertical: 8,
              borderRadius: 999,
              borderWidth: 1,
              borderColor: colors.border,
              backgroundColor: '#0b1220',
            }}
          >
            <Text style={{ color: colors.text, fontWeight: '700' }}>
              Tags {selectedTagIds.length ? `(${selectedTagIds.length})` : ''}
            </Text>
          </TouchableOpacity>
        </View>

        {/* Chips de días cuando preset=upcoming */}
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
            <Text style={{ color: colors.text, marginBottom: 8 }}>Mostrando renovaciones de los próximos {days} días.</Text>

            <View style={{ flexDirection: 'row', gap: 8, marginBottom: 8 }}>
              {[7, 14, 30].map((d) => {
                const active = days === d;
                return (
                  <TouchableOpacity
                    key={d}
                    onPress={() => activateUpcoming(d)}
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
          </View>
        )}

        {/* LISTA / ERRORES */}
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
              const price = item.price != null ? `${item.currency ?? ''} ${Number(item.price).toFixed(2)}` : '';
              const next = item.nextRenewalDate ? new Date(item.nextRenewalDate).toLocaleDateString() : '—';
              return (
                <TouchableOpacity onPress={() => nav.navigate('SubscriptionDetail', { id: item.id })}>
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
                </TouchableOpacity>
              );
            }}
            ItemSeparatorComponent={() => <View style={{ height: 8 }} />}
            refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.accent} />}
            onEndReachedThreshold={0.2}
            onEndReached={onEnd}
            ListFooterComponent={fetchingMore ? <Text style={{ color: colors.muted, textAlign: 'center', paddingVertical: 8 }}>Cargando…</Text> : null}
            showsVerticalScrollIndicator={false}
          />
        )}
      </Card>

      {/* FAB Nueva */}
      <TouchableOpacity
        onPress={() => nav.navigate('SubscriptionForm', { mode: 'create' })}
        style={{
          position: 'absolute',
          right: 18,
          bottom: 18,
          backgroundColor: colors.accent,
          width: 56,
          height: 56,
          borderRadius: 28,
          alignItems: 'center',
          justifyContent: 'center',
          shadowColor: '#000',
          shadowOpacity: 0.3,
          shadowRadius: 4,
          elevation: 4,
        }}
      >
        <Text style={{ color: 'white', fontSize: 28, lineHeight: 28, fontWeight: '800' }}>＋</Text>
      </TouchableOpacity>

      {/* Modal filtro de Tags */}
      <Modal visible={tagOpen} transparent animationType="fade" onRequestClose={() => setTagOpen(false)}>
        <View style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', alignItems: 'center', justifyContent: 'center', padding: 16 }}>
          <View style={{ backgroundColor: colors.card, borderRadius: radius.lg, borderWidth: 1, borderColor: colors.border, padding: 12, width: '100%', maxHeight: '70%' }}>
            <Text style={{ color: colors.text, fontWeight: '800', fontSize: 16, marginBottom: 8 }}>Filtrar por etiquetas</Text>

            {/* Modo */}
            <View style={{ flexDirection: 'row', gap: 8, marginBottom: 8 }}>
              {(['any', 'all'] as const).map((m) => {
                const active = tagsMode === m;
                return (
                  <TouchableOpacity
                    key={m}
                    onPress={() => setTagsMode(m)}
                    style={{
                      paddingHorizontal: 10,
                      paddingVertical: 6,
                      borderRadius: 999,
                      borderWidth: 1,
                      borderColor: active ? colors.accent : colors.border,
                      backgroundColor: active ? colors.accent : 'transparent',
                    }}
                  >
                    <Text style={{ color: active ? 'white' : colors.text, fontWeight: '800' }}>
                      {m === 'any' ? 'Cualquiera' : 'Todas'}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            {tags.length === 0 ? (
              <Text style={{ color: colors.muted, marginBottom: 8 }}>No hay etiquetas.</Text>
            ) : (
              <FlatList
                data={tags}
                keyExtractor={(t) => String(t.id)}
                renderItem={({ item }) => {
                  const active = selectedTagIds.includes(item.id);
                  return (
                    <TouchableOpacity
                      onPress={() => toggleTag(item.id)}
                      style={{
                        paddingVertical: 10,
                        borderBottomWidth: 1,
                        borderBottomColor: colors.border,
                        flexDirection: 'row',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                      }}
                    >
                      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                        <View
                          style={{
                            width: 14,
                            height: 14,
                            borderRadius: 7,
                            backgroundColor: item.color || '#374151',
                            borderWidth: 1,
                            borderColor: colors.border,
                          }}
                        />
                        <Text style={{ color: colors.text }}>{item.name}</Text>
                      </View>
                      <Text style={{ color: active ? colors.accent : colors.muted, fontWeight: '800' }}>{active ? '✓' : ' '}</Text>
                    </TouchableOpacity>
                  );
                }}
                style={{ maxHeight: 320 }}
              />
            )}

            <View style={{ flexDirection: 'row', gap: 10, justifyContent: 'flex-end', marginTop: 10 }}>
              {selectedTagIds.length > 0 && (
                <TouchableOpacity
                  onPress={clearTagFilter}
                  style={{ backgroundColor: colors.border, paddingVertical: 8, paddingHorizontal: 12, borderRadius: radius.md }}
                >
                  <Text style={{ color: colors.text, fontWeight: '800' }}>Quitar filtros</Text>
                </TouchableOpacity>
              )}
              <TouchableOpacity
                onPress={async () => {
                  setTagOpen(false);
                  await load(true);
                }}
                style={{ backgroundColor: colors.accent, paddingVertical: 8, paddingHorizontal: 12, borderRadius: radius.md }}
              >
                <Text style={{ color: 'white', fontWeight: '800' }}>Aplicar</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

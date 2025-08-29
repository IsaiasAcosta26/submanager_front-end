// src/screens/SubscriptionsListScreen.tsx
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { FlatList, RefreshControl, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { Card, Loader, Row, styles } from '../ui/components';
import { colors, radius } from '../ui/theme';
import { getAccountId } from '../ui/config';
import { subscriptionsApi } from '../api/client';
import { useRoute, RouteProp, useNavigation } from '@react-navigation/native';
import type { RootStackParamList } from '../navigation';
import { getSubscriptionsPreset, setSubscriptionsPreset } from '../ui/prefs';
import { normalizePage, type PageUI } from '../api/models';
import type { BottomTabNavigationProp } from '@react-navigation/bottom-tabs';
// === NUEVO ===
import { categoriesApi } from '../api/client';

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

type Category = { id: number; name: string };

type StatusFilter = 'ALL' | 'ACTIVE' | 'PAUSED' | 'CANCELED';
type CycleFilter = 'ALL' | 'MONTHLY' | 'YEARLY' | 'WEEKLY';

// util para YYYY-MM-DD sin problemas de zona horaria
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

  const [preset, setPreset] = useState<typeof routePreset>(undefined); // undefined | 'upcoming'
  const [days, setDays] = useState<number>(routeDays ?? 14);

  const [query, setQuery] = useState('');
  const [page, setPage] = useState<PageUI<Sub> | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [fetchingMore, setFetchingMore] = useState(false);

  // ====== NUEVO: estado de filtros y orden ======
  const [showFilters, setShowFilters] = useState(false);
  const [provider, setProvider] = useState('');
  const [status, setStatus] = useState<StatusFilter>('ALL');
  const [cycle, setCycle] = useState<CycleFilter>('ALL');
  const [minPrice, setMinPrice] = useState<string>('');
  const [maxPrice, setMaxPrice] = useState<string>('');
  const [categoryId, setCategoryId] = useState<number | null>(null);
  const [categories, setCategories] = useState<Category[]>([]);
  const [sortBy, setSortBy] = useState<'nextRenewalDate' | 'price' | 'name'>('nextRenewalDate');
  const [direction, setDirection] = useState<'asc' | 'desc'>('asc');

  const loadCategories = useCallback(async () => {
    try {
      const res = await categoriesApi.list();
      setCategories(Array.isArray(res.data) ? res.data : []);
    } catch {
      setCategories([]);
    }
  }, []);

  // Botón "Nueva" en header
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

  // Al volver a esta pantalla, refrescar
  useEffect(() => {
    const unsub = nav.addListener('focus', () => load(true));
    return unsub;
  }, [nav /* load está en deps del hook de más abajo */]);

  // === CARGA INICIAL ===
  useEffect(() => {
    (async () => {
      // Cargar categorías una vez (para el filtro)
      loadCategories();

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

  // === FETCH ===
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
          sortBy,
          direction,
        };

        if (effPreset === 'upcoming') {
          const from = new Date();
          const to = new Date();
          to.setDate(to.getDate() + (effDays ?? 14));
          params.renewalFrom = fmtDate(from);
          params.renewalTo = fmtDate(to);
        }

        // ====== NUEVO: aplicar filtros si hay ======
        if (provider.trim()) params.provider = provider.trim();
        if (status !== 'ALL') params.status = status;
        if (cycle !== 'ALL') params.billingCycle = cycle;
        const min = Number(minPrice.replace(',', '.'));
        const max = Number(maxPrice.replace(',', '.'));
        if (Number.isFinite(min)) params.minPrice = min;
        if (Number.isFinite(max)) params.maxPrice = max;
        if (categoryId != null) params.categoryId = categoryId;

        const res = await subscriptionsApi.search(params);
        const data = normalizePage<Sub>(res.data);
        setPage((prev) =>
          reset || !prev
            ? data
            : { ...data, content: [...(prev.content || []), ...data.content], number: data.number }
        );
      } catch (e: any) {
        setErr(e?.message ?? 'Error cargando suscripciones');
        setPage({
          content: [],
          number: 0,
          size: 10,
          totalPages: 0,
          totalElements: 0,
          first: true,
          last: true,
        });
      } finally {
        if (reset) setLoading(false);
      }
    },
    [
      query,
      page?.number,
      preset,
      days,
      // NUEVO:
      provider,
      status,
      cycle,
      minPrice,
      maxPrice,
      categoryId,
      sortBy,
      direction,
    ]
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

  // === CONTROLES DE PRESET ===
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
            <Text style={{ color: preset === 'upcoming' ? 'white' : colors.text, fontWeight: '700' }}>
              Próximos
            </Text>
          </TouchableOpacity>

          {/* ====== NUEVO: botón para mostrar/ocultar filtros ====== */}
          <TouchableOpacity
            onPress={() => setShowFilters((v) => !v)}
            style={{
              marginLeft: 'auto',
              paddingHorizontal: 12,
              paddingVertical: 8,
              borderRadius: 999,
              borderWidth: 1,
              borderColor: showFilters ? colors.accent : colors.border,
              backgroundColor: showFilters ? colors.accent : 'transparent',
            }}
          >
            <Text style={{ color: showFilters ? 'white' : colors.text, fontWeight: '700' }}>
              {showFilters ? 'Ocultar filtros' : 'Filtros'}
            </Text>
          </TouchableOpacity>
        </View>

        {/* ====== NUEVO: Panel de Filtros ====== */}
        {showFilters && (
          <View
            style={{
              backgroundColor: '#0b1220',
              borderColor: colors.border,
              borderWidth: 1,
              padding: 10,
              borderRadius: radius.md,
              marginBottom: 10,
              gap: 8,
            }}
          >
            {/* Proveedor */}
            <TextInput
              placeholder="Proveedor… (p.ej. Netflix)"
              placeholderTextColor={colors.muted}
              value={provider}
              onChangeText={setProvider}
              style={{
                backgroundColor: '#0b1220',
                color: colors.text,
                borderRadius: radius.md,
                padding: 10,
                borderWidth: 1,
                borderColor: colors.border,
              }}
            />

            {/* Estado */}
            <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
              {(['ALL', 'ACTIVE', 'PAUSED', 'CANCELED'] as StatusFilter[]).map((s) => {
                const active = status === s;
                const label =
                  s === 'ALL' ? 'Todos' : s === 'ACTIVE' ? 'Activos' : s === 'PAUSED' ? 'Pausados' : 'Cancelados';
                return (
                  <TouchableOpacity
                    key={s}
                    onPress={() => setStatus(s)}
                    style={{
                      paddingHorizontal: 12,
                      paddingVertical: 8,
                      borderRadius: 999,
                      borderWidth: 1,
                      borderColor: active ? colors.accent : colors.border,
                      backgroundColor: active ? colors.accent : 'transparent',
                    }}
                  >
                    <Text style={{ color: active ? 'white' : colors.text, fontWeight: '700' }}>{label}</Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            {/* Ciclo */}
            <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
              {(['ALL', 'MONTHLY', 'YEARLY', 'WEEKLY'] as CycleFilter[]).map((c) => {
                const active = cycle === c;
                const label = c === 'ALL' ? 'Todos' : c === 'MONTHLY' ? 'Mensual' : c === 'YEARLY' ? 'Anual' : 'Semanal';
                return (
                  <TouchableOpacity
                    key={c}
                    onPress={() => setCycle(c)}
                    style={{
                      paddingHorizontal: 12,
                      paddingVertical: 8,
                      borderRadius: 999,
                      borderWidth: 1,
                      borderColor: active ? colors.accent : colors.border,
                      backgroundColor: active ? colors.accent : 'transparent',
                    }}
                  >
                    <Text style={{ color: active ? 'white' : colors.text, fontWeight: '700' }}>{label}</Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            {/* Precio min / max */}
            <View style={{ flexDirection: 'row', gap: 8 }}>
              <TextInput
                placeholder="Precio min"
                placeholderTextColor={colors.muted}
                keyboardType="decimal-pad"
                value={minPrice}
                onChangeText={(t) => setMinPrice(t.replace(',', '.'))}
                style={{
                  flex: 1,
                  backgroundColor: '#0b1220',
                  color: colors.text,
                  borderRadius: radius.md,
                  padding: 10,
                  borderWidth: 1,
                  borderColor: colors.border,
                }}
              />
              <TextInput
                placeholder="Precio max"
                placeholderTextColor={colors.muted}
                keyboardType="decimal-pad"
                value={maxPrice}
                onChangeText={(t) => setMaxPrice(t.replace(',', '.'))}
                style={{
                  flex: 1,
                  backgroundColor: '#0b1220',
                  color: colors.text,
                  borderRadius: radius.md,
                  padding: 10,
                  borderWidth: 1,
                  borderColor: colors.border,
                }}
              />
            </View>

            {/* Categoría */}
            <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
              <TouchableOpacity
                onPress={() => setCategoryId(null)}
                style={{
                  paddingHorizontal: 12,
                  paddingVertical: 8,
                  borderRadius: 999,
                  borderWidth: 1,
                  borderColor: categoryId == null ? colors.accent : colors.border,
                  backgroundColor: categoryId == null ? colors.accent : 'transparent',
                }}
              >
                <Text style={{ color: categoryId == null ? 'white' : colors.text, fontWeight: '700' }}>Todas</Text>
              </TouchableOpacity>

              {categories.map((c) => {
                const active = categoryId === c.id;
                return (
                  <TouchableOpacity
                    key={c.id}
                    onPress={() => setCategoryId(c.id)}
                    style={{
                      paddingHorizontal: 12,
                      paddingVertical: 8,
                      borderRadius: 999,
                      borderWidth: 1,
                      borderColor: active ? colors.accent : colors.border,
                      backgroundColor: active ? colors.accent : 'transparent',
                    }}
                  >
                    <Text style={{ color: active ? 'white' : colors.text, fontWeight: '700' }}>{c.name}</Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            {/* Orden */}
            <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
              {(['nextRenewalDate', 'price', 'name'] as const).map((f) => {
                const active = sortBy === f;
                const label = f === 'nextRenewalDate' ? 'Fecha' : f === 'price' ? 'Precio' : 'Nombre';
                return (
                  <TouchableOpacity
                    key={f}
                    onPress={() => setSortBy(f)}
                    style={{
                      paddingHorizontal: 12,
                      paddingVertical: 8,
                      borderRadius: 999,
                      borderWidth: 1,
                      borderColor: active ? colors.accent : colors.border,
                      backgroundColor: active ? colors.accent : 'transparent',
                    }}
                  >
                    <Text style={{ color: active ? 'white' : colors.text, fontWeight: '700' }}>{label}</Text>
                  </TouchableOpacity>
                );
              })}

              {(['asc', 'desc'] as const).map((d) => {
                const active = direction === d;
                const label = d === 'asc' ? 'Asc' : 'Desc';
                return (
                  <TouchableOpacity
                    key={d}
                    onPress={() => setDirection(d)}
                    style={{
                      paddingHorizontal: 12,
                      paddingVertical: 8,
                      borderRadius: 999,
                      borderWidth: 1,
                      borderColor: active ? colors.accent : colors.border,
                      backgroundColor: active ? colors.accent : 'transparent',
                    }}
                  >
                    <Text style={{ color: active ? 'white' : colors.text, fontWeight: '700' }}>{label}</Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            {/* Acciones del panel */}
            <View style={{ flexDirection: 'row', gap: 8, marginTop: 4 }}>
              <TouchableOpacity
                onPress={() => load(true)}
                style={{
                  backgroundColor: colors.accent,
                  paddingVertical: 10,
                  paddingHorizontal: 12,
                  borderRadius: radius.md,
                }}
              >
                <Text style={{ color: 'white', fontWeight: '800' }}>Aplicar</Text>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={() => {
                  setProvider('');
                  setStatus('ALL');
                  setCycle('ALL');
                  setMinPrice('');
                  setMaxPrice('');
                  setCategoryId(null);
                  setSortBy('nextRenewalDate');
                  setDirection('asc');
                  load(true);
                }}
                style={{
                  backgroundColor: colors.border,
                  paddingVertical: 10,
                  paddingHorizontal: 12,
                  borderRadius: radius.md,
                }}
              >
                <Text style={{ color: colors.text, fontWeight: '800' }}>Limpiar</Text>
              </TouchableOpacity>
            </View>
          </View>
        )}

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
            ListFooterComponent={
              fetchingMore ? (
                <Text style={{ color: colors.muted, textAlign: 'center', paddingVertical: 8 }}>Cargando…</Text>
              ) : null
            }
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
    </View>
  );
}

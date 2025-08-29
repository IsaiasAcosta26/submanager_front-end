import React, { useCallback, useEffect, useLayoutEffect, useMemo, useState } from 'react';
import { Alert, FlatList, RefreshControl, Text, TouchableOpacity, View, BackHandler } from 'react-native'; // ← añadido BackHandler
import { useNavigation, useRoute, RouteProp, useFocusEffect } from '@react-navigation/native'; // ← añadido useFocusEffect
import type { RootStackParamList } from '../navigation';
import { Card, Loader, Row, styles } from '../ui/components';
import { colors, radius } from '../ui/theme';
import { subscriptionsApi, tagsApi, paymentsApi } from '../api/client';
import type { PaymentDto, PaymentResponseDTO } from '../api/models';

type RouteProps = RouteProp<RootStackParamList, 'SubscriptionDetail'>;

type SubDto = {
  id: number;
  accountId: number;
  name: string;
  provider: string;
  plan?: string | null;
  price: number | string;
  currency: string;
  billingCycle: 'MONTHLY' | 'YEARLY' | 'WEEKLY';
  nextRenewalDate?: string | null;
  status?: 'ACTIVE' | 'PAUSED' | 'CANCELED' | string | null;
  lastActivityDate?: string | null;
  notes?: string | null;
  categoryId?: number | null;
  tagIds?: number[] | null;
};

type Tag = { id: number; name: string; color?: string };

const money = (v?: number | string, cur?: string) => {
  const n = typeof v === 'string' ? Number(v) : v;
  return n != null && Number.isFinite(n) ? `${cur ?? ''} ${n.toFixed(2)}` : '—';
};
const fmt = (iso?: string | null) => (iso ? new Date(iso).toLocaleDateString() : '—');

export default function SubscriptionDetailScreen() {
  const nav = useNavigation<any>();
  const { params } = useRoute<RouteProps>();
  const id = params?.id;

  const [sub, setSub] = useState<SubDto | null>(null);
  const [tags, setTags] = useState<Tag[]>([]);
  const [payments, setPayments] = useState<PaymentDto[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [acting, setActing] = useState(false);

  // ← NUEVO: back seguro (si no hay stack, ir a Dashboard)
  const safeGoBack = useCallback(() => {
    if (nav.canGoBack()) nav.goBack();
    else nav.navigate('Dashboard');
  }, [nav]);

  useLayoutEffect(() => {
    nav.setOptions({
      title: 'Detalle',
      headerLeft: () => (
        <TouchableOpacity
          onPress={safeGoBack}  // ← antes: nav.goBack()
          style={{
            marginLeft: 8,
            paddingHorizontal: 10,
            paddingVertical: 6,
            borderRadius: radius.sm,
            backgroundColor: '#0b1220',
            borderWidth: 1,
            borderColor: colors.border,
          }}
        >
          <Text style={{ color: colors.text, fontWeight: '800' }}>← Atrás</Text>
        </TouchableOpacity>
      ),
      headerRight: () =>
        sub ? (
          <TouchableOpacity
            onPress={() => nav.navigate('SubscriptionForm', { mode: 'edit', id: sub.id })}
            style={{
              marginRight: 12,
              backgroundColor: colors.accent,
              paddingHorizontal: 10,
              paddingVertical: 6,
              borderRadius: radius.sm,
            }}
          >
            <Text style={{ color: 'white', fontWeight: '800' }}>Editar</Text>
          </TouchableOpacity>
        ) : null,
    });
  }, [nav, sub, safeGoBack]);

  // ← NUEVO: botón físico Android “atrás”
  useFocusEffect(
    useCallback(() => {
      const sub = BackHandler.addEventListener('hardwareBackPress', () => {
        safeGoBack();
        return true;
      });
      return () => sub.remove();
    }, [safeGoBack])
  );

  const load = useCallback(async () => {
    if (!id) return;
    try {
      setErr(null);
      setLoading(true);
      const [sRes, tRes, pRes] = await Promise.all([
        subscriptionsApi.get(id),
        tagsApi.list().catch(() => ({ data: [] })),
        paymentsApi.list(id).catch(() => ({ data: [] })),
      ]);
      setSub(sRes.data || null);
      setTags(Array.isArray(tRes.data) ? tRes.data : []);
      setPayments(Array.isArray(pRes.data) ? pRes.data : []);
    } catch (e: any) {
      setErr(e?.message ?? 'Error cargando detalle');
      setSub(null);
      setPayments([]);
    } finally {
      setLoading(false);
    }
  }, [id]);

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

  const tagNames = useMemo(() => {
    const ids = sub?.tagIds || [];
    const map = new Map(tags.map((t) => [t.id, t.name]));
    return ids.map((id) => map.get(id)).filter(Boolean) as string[];
  }, [sub, tags]);

  const changeStatus = async (next: 'ACTIVE' | 'PAUSED' | 'CANCELED') => {
    if (!sub) return;
    try {
      setActing(true);
      await subscriptionsApi.update(sub.id, {
        ...sub,
        price: Number(sub.price),
        status: next,
      });
      await load();
    } catch (e: any) {
      Alert.alert('Error', e?.message ?? 'No se pudo cambiar el estado');
    } finally {
      setActing(false);
    }
  };

  const onMockCharge = async () => {
    if (!sub) return;
    try {
      setActing(true);
      const res = await paymentsApi.mockCharge({
        accountId: sub.accountId,
        subscriptionId: sub.id,
        success: true,
      });
      const r: PaymentResponseDTO = res.data || {};
      await load();
      Alert.alert(
        r.status === 'PAID' ? 'Pago registrado' : 'Pago fallido',
        `Monto: ${money(r.amount, r.currency)}\nPróxima: ${fmt(r.newNextRenewalDate)}`
      );
    } catch (e: any) {
      Alert.alert('Error', e?.message ?? 'No se pudo simular el cobro');
    } finally {
      setActing(false);
    }
  };

  const onDelete = () => {
    if (!sub) return;
    Alert.alert('Eliminar', `¿Eliminar "${sub.name}"?`, [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Eliminar',
        style: 'destructive',
        onPress: async () => {
          try {
            await subscriptionsApi.remove(sub.id);
            safeGoBack();
          } catch (e: any) {
            Alert.alert('Error', e?.message ?? 'No se pudo eliminar');
          }
        },
      },
    ]);
  };

  if (loading) return <Loader text="Cargando detalle…" />;

  if (!sub)
    return (
      <View style={styles.center}>
        <Text style={{ color: colors.danger }}>{err ?? 'No encontrado'}</Text>
      </View>
    );

  const paused = sub.status === 'PAUSED';
  const canceled = sub.status === 'CANCELED';

  return (
    <View style={[styles.screen, { padding: 12 }]}>
      <Card>
        <Text style={{ color: colors.text, fontSize: 18, fontWeight: '800', marginBottom: 8 }}>{sub.name}</Text>
        <Row left={<Text>Proveedor</Text>} right={<Text>{sub.provider || '—'}</Text>} />
        <Row left={<Text>Plan</Text>} right={<Text>{sub.plan || '—'}</Text>} />
        <Row left={<Text>Precio</Text>} right={<Text>{money(sub.price, sub.currency)}</Text>} />
        <Row
          left={<Text>Ciclo</Text>}
          right={<Text>{sub.billingCycle === 'MONTHLY' ? 'Mensual' : sub.billingCycle === 'YEARLY' ? 'Anual' : 'Semanal'}</Text>}
        />
        <Row left={<Text>Próxima renovación</Text>} right={<Text>{fmt(sub.nextRenewalDate)}</Text>} />
        <Row left={<Text>Estado</Text>} right={<Text>{sub.status || '—'}</Text>} />
        <Row left={<Text>Última actividad</Text>} right={<Text>{fmt(sub.lastActivityDate)}</Text>} />
        <Row left={<Text>Categoría</Text>} right={<Text>{sub.categoryId ? `#${sub.categoryId}` : '—'}</Text>} />
        <Row
          left={<Text>Etiquetas</Text>}
          right={<Text>{tagNames.length ? tagNames.join(', ') : '—'}</Text>}
        />

        {!!sub.notes && (
          <View style={{ marginTop: 10 }}>
            <Text style={{ color: colors.muted, marginBottom: 4 }}>Notas</Text>
            <Text style={{ color: colors.text }}>{sub.notes}</Text>
          </View>
        )}

        {/* Acciones */}
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 12 }}>
          <TouchableOpacity
            onPress={() => nav.navigate('SubscriptionForm', { mode: 'edit', id: sub.id })}
            style={{ backgroundColor: colors.border, paddingVertical: 10, paddingHorizontal: 12, borderRadius: radius.md }}
          >
            <Text style={{ color: colors.text, fontWeight: '800' }}>Editar</Text>
          </TouchableOpacity>

          <TouchableOpacity
            onPress={onMockCharge}
            disabled={acting}
            style={{
              backgroundColor: colors.accent,
              paddingVertical: 10,
              paddingHorizontal: 12,
              borderRadius: radius.md,
              opacity: acting ? 0.7 : 1,
            }}
          >
            <Text style={{ color: 'white', fontWeight: '800' }}>Cobro de prueba</Text>
          </TouchableOpacity>

          {!canceled && (
            <TouchableOpacity
              onPress={() => changeStatus(paused ? 'ACTIVE' : 'PAUSED')}
              disabled={acting}
              style={{
                backgroundColor: '#374151',
                paddingVertical: 10,
                paddingHorizontal: 12,
                borderRadius: radius.md,
                opacity: acting ? 0.7 : 1,
              }}
            >
              <Text style={{ color: colors.text, fontWeight: '800' }}>{paused ? 'Reanudar' : 'Pausar'}</Text>
            </TouchableOpacity>
          )}

          {!canceled && (
            <TouchableOpacity
              onPress={() => changeStatus('CANCELED')}
              disabled={acting}
              style={{
                backgroundColor: '#6b7280',
                paddingVertical: 10,
                paddingHorizontal: 12,
                borderRadius: radius.md,
                opacity: acting ? 0.7 : 1,
              }}
            >
              <Text style={{ color: colors.text, fontWeight: '800' }}>Cancelar</Text>
            </TouchableOpacity>
          )}

          <TouchableOpacity
            onPress={onDelete}
            disabled={acting}
            style={{
              backgroundColor: '#EF4444',
              paddingVertical: 10,
              paddingHorizontal: 12,
              borderRadius: radius.md,
              opacity: acting ? 0.7 : 1,
            }}
          >
            <Text style={{ color: 'white', fontWeight: '800' }}>Eliminar</Text>
          </TouchableOpacity>
        </View>
      </Card>

      {/* Historial de pagos */}
      <View style={{ height: 12 }} />
      <Card>
        <Text style={{ color: colors.text, fontSize: 18, fontWeight: '800', marginBottom: 8 }}>
          Historial de pagos
        </Text>

        {err ? (
          <Text style={{ color: colors.danger }}>{err}</Text>
        ) : payments.length === 0 ? (
          <Text style={{ color: colors.muted }}>Sin pagos registrados.</Text>
        ) : (
          <FlatList
            data={payments}
            keyExtractor={(p) => String(p.id)}
            renderItem={({ item }) => (
              <Row
                left={
                  <View>
                    <Text style={{ color: colors.text, fontWeight: '700' }}>
                      {item.status === 'PAID' ? 'Pagado' : 'Fallido'} • {fmt(item.paidAt)}
                    </Text>
                    <Text style={{ color: colors.muted, fontSize: 12 }}>
                      {item.periodStart ? fmt(item.periodStart) : '—'} → {item.periodEnd ? fmt(item.periodEnd) : '—'}
                    </Text>
                  </View>
                }
                right={<Text style={{ color: colors.text }}>{money(item.amount, item.currency)}</Text>}
              />
            )}
            ItemSeparatorComponent={() => <View style={{ height: 8 }} />}
            refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.accent} />}
            showsVerticalScrollIndicator={false}
          />
        )}
      </Card>
    </View>
  );
}

// src/screens/SubscriptionDetailScreen.tsx
import React, { useEffect, useState } from 'react';
import { Alert, FlatList, Text, TouchableOpacity, View } from 'react-native';
import { useNavigation, useRoute, RouteProp } from '@react-navigation/native';
import { Card, Loader, SectionHeader, styles } from '../ui/components';
import { colors, radius } from '../ui/theme';
import type { RootStackParamList } from '../navigation';
import { subscriptionsApi, paymentsApi } from '../api/client';
import { getAccountId } from '../ui/config';
import type { PaymentDto, PaymentResponseDTO } from '../api/models';
import { useLayoutEffect } from 'react';

type RouteProps = RouteProp<RootStackParamList, 'SubscriptionDetail'>;

type Sub = {
  id: number;
  accountId: number;
  name: string;
  provider: string;
  plan?: string;
  price?: number;
  currency?: string;
  billingCycle?: string;
  nextRenewalDate?: string; // ISO LocalDate
  status?: string;
  lastActivityDate?: string; // ISO LocalDate
  notes?: string;
  categoryId?: number | null;
  tagIds?: number[] | null;
};

export default function SubscriptionDetailScreen() {
  const nav = useNavigation<any>();
  const { params } = useRoute<RouteProps>();
  const id = params?.id;

  const [loading, setLoading] = useState(true);
  const [item, setItem] = useState<Sub | null>(null);

  // PAGOS
  const [payments, setPayments] = useState<PaymentDto[]>([]);
  const [paying, setPaying] = useState(false);

  // helpers de formato
  const fmtDate = (iso?: string) => (iso ? new Date(iso).toLocaleDateString() : '—');
  const money = (v?: number | string, cur?: string) => {
    const n = typeof v === 'string' ? Number(v) : v;
    return n != null && Number.isFinite(n) ? `${cur ?? ''} ${n.toFixed(2)}` : '—';
  };

  const load = async () => {
    const [d, p] = await Promise.all([subscriptionsApi.get(id), paymentsApi.list(id)]);
    setItem(d.data);
    setPayments(Array.isArray(p.data) ? p.data : []);
  };

  useLayoutEffect(() => {
  nav.setOptions({
    headerLeft: () => (
      <TouchableOpacity
        onPress={() => nav.goBack()}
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
  });
}, [nav]);


  useEffect(() => {
    (async () => {
      try {
        await load();
      } catch (e: any) {
        Alert.alert('Error', e?.message ?? 'No se pudo cargar el detalle');
        nav.goBack();
      } finally {
        setLoading(false);
      }
    })();
  }, [id]);

  const onEdit = () => nav.navigate('SubscriptionForm', { mode: 'edit', id });

  const onDelete = () => {
    Alert.alert('Eliminar', '¿Eliminar esta suscripción?', [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Eliminar',
        style: 'destructive',
        onPress: async () => {
          try {
            await subscriptionsApi.delete(id);
            Alert.alert('Listo', 'Suscripción eliminada.');
            nav.goBack();
          } catch (e: any) {
            Alert.alert('Error', e?.message ?? 'No se pudo eliminar');
          }
        },
      },
    ]);
  };

  const onMockPay = async () => {
    try {
      setPaying(true);
      const accountId = await getAccountId();
      // el backend rellena amount / currency si no los mandas
      const res = await paymentsApi.mockCharge({ accountId, subscriptionId: id, success: true });
      const r: PaymentResponseDTO = res.data;
      await load();
      Alert.alert(
        'Pago registrado',
        `Estado: ${r.status}\nMonto: ${money(r.amount, r.currency)}\nPróxima renovación: ${fmtDate(
          r.newNextRenewalDate
        )}`
      );
    } catch (e: any) {
      Alert.alert('Error', e?.message ?? 'No se pudo registrar el pago');
    } finally {
      setPaying(false);
    }
  };

  if (loading || !item) return <Loader text="Cargando detalle…" />;

  const price = money(item.price, item.currency);

  return (
    <View style={[styles.screen, { padding: 12 }]}>
      <Card>
        <Text style={{ color: colors.text, fontSize: 18, fontWeight: '800', marginBottom: 6 }}>
          {item.name}
        </Text>
        <Text style={{ color: colors.muted, marginBottom: 10 }}>{item.provider}</Text>

        <RowLine label="Plan" value={item.plan || '—'} />
        <RowLine label="Precio" value={price} />
        <RowLine label="Moneda" value={item.currency || '—'} />
        <RowLine label="Ciclo" value={item.billingCycle || '—'} />
        <RowLine label="Próxima renovación" value={fmtDate(item.nextRenewalDate)} />
        <RowLine label="Estado" value={item.status || '—'} />
        <RowLine label="Última actividad" value={fmtDate(item.lastActivityDate)} />
        <RowLine label="Categoría ID" value={item.categoryId != null ? String(item.categoryId) : '—'} />
        <RowLine label="Notas" value={item.notes || '—'} last />

        <View style={{ flexDirection: 'row', gap: 10, marginTop: 12 }}>
          <TouchableOpacity
            onPress={onEdit}
            style={{
              backgroundColor: colors.accent,
              paddingVertical: 10,
              paddingHorizontal: 14,
              borderRadius: radius.md,
            }}
          >
            <Text style={{ color: 'white', fontWeight: '800' }}>Editar</Text>
          </TouchableOpacity>

          <TouchableOpacity
            onPress={onDelete}
            style={{
              backgroundColor: '#ef4444',
              paddingVertical: 10,
              paddingHorizontal: 14,
              borderRadius: radius.md,
            }}
          >
            <Text style={{ color: 'white', fontWeight: '800' }}>Eliminar</Text>
          </TouchableOpacity>
        </View>
      </Card>

      {/* Pagos */}
      <Card style={{ marginTop: 12 }}>
        <SectionHeader
          title="Pagos"
          actionLabel={paying ? 'Registrando…' : 'Registrar pago'}
          onActionPress={paying ? undefined : onMockPay}
        />

        {payments.length === 0 ? (
          <Text style={{ color: colors.muted }}>Aún no hay pagos para esta suscripción.</Text>
        ) : (
          <FlatList
            data={payments}
            keyExtractor={(p) => String(p.id)}
            ItemSeparatorComponent={() => <View style={{ height: 8 }} />}
            renderItem={({ item: p }) => (
              <View
                style={{
                  paddingVertical: 8,
                  borderBottomWidth: 1,
                  borderBottomColor: colors.border,
                }}
              >
                <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                  <Text style={{ color: colors.text, fontWeight: '700' }}>
                    {p.status ?? '—'} · {money(p.amount, p.currency)}
                  </Text>
                  <Text style={{ color: colors.muted }}>{fmtDate(p.paidAt)}</Text>
                </View>
                <Text style={{ color: colors.muted, marginTop: 2 }}>
                  Periodo: {fmtDate(p.periodStart)} — {fmtDate(p.periodEnd)} ({p.billingCycle ?? '—'})
                </Text>
                {!!p.message && (
                  <Text style={{ color: colors.muted, marginTop: 2 }} numberOfLines={2}>
                    {p.message}
                  </Text>
                )}
              </View>
            )}
            showsVerticalScrollIndicator={false}
          />
        )}
      </Card>
    </View>
  );
}

function RowLine({ label, value, last = false }: { label: string; value: string; last?: boolean }) {
  return (
    <View
      style={{
        flexDirection: 'row',
        justifyContent: 'space-between',
        paddingVertical: 10,
        borderBottomWidth: last ? 0 : 1,
        borderBottomColor: colors.border,
      }}
    >
      <Text style={{ color: colors.muted }}>{label}</Text>
      <Text style={{ color: colors.text, marginLeft: 8 }}>{value}</Text>
    </View>
  );
}

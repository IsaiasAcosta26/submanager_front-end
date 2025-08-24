import React, { useCallback, useEffect, useLayoutEffect, useMemo, useState } from 'react';
import { Alert, KeyboardAvoidingView, Platform, ScrollView, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { useNavigation, useRoute, RouteProp, useFocusEffect } from '@react-navigation/native';
import type { RootStackParamList } from '../navigation';
import { Card, Loader, styles } from '../ui/components';
import { colors, radius } from '../ui/theme';
import { subscriptionsApi, categoriesApi, tagsApi } from '../api/client';
import { getAccountId } from '../ui/config';
import { BackHandler } from 'react-native';

type RouteProps = RouteProp<RootStackParamList, 'SubscriptionForm'>;

type BillingCycle = 'MONTHLY' | 'YEARLY' | 'WEEKLY';

type Category = { id: number; name: string; color?: string };
type Tag = { id: number; name: string; color?: string };

type FormState = {
  name: string;
  provider: string;
  plan: string;
  price: string;      // string para input
  currency: string;
  billingCycle: BillingCycle;
  nextRenewalDate: string;  // YYYY-MM-DD
  status: string;     // 'ACTIVE' | 'PAUSED' | 'CANCELED'
  notes: string;
  categoryId?: number | null;
  tagIds: number[];
};

const today = () => {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${dd}`;
};

const initialForm: FormState = {
  name: '',
  provider: '',
  plan: '',
  price: '',
  currency: 'USD', // por defecto
  billingCycle: 'MONTHLY',
  nextRenewalDate: '',
  status: 'ACTIVE',
  notes: '',
  categoryId: null,
  tagIds: [],
};

export default function SubscriptionFormScreen() {
  const nav = useNavigation<any>();
  const { params } = useRoute<RouteProps>();
  const mode = params?.mode ?? 'create';
  const editId = (params as any)?.id as number | undefined;

  const [form, setForm] = useState<FormState>({ ...initialForm });
  const [loading, setLoading] = useState(mode === 'edit');
  const [saving, setSaving] = useState(false);
  const [cats, setCats] = useState<Category[]>([]);
  const [tags, setTags] = useState<Tag[]>([]);
  const [err, setErr] = useState<string | null>(null);

  const goHome = () => nav.navigate('Dashboard'); // Inicio (puedes cambiarlo a 'Subscriptions' si prefieres)
  const backAction = () => (mode === 'create' ? goHome() : nav.goBack());

  // Header con "Atrás" seguro y título acorde al modo
  useLayoutEffect(() => {
    nav.setOptions({
      headerLeft: () => (
        <TouchableOpacity
          onPress={backAction}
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
      title: mode === 'create' ? 'Nueva suscripción' : 'Editar suscripción',
    });
  }, [nav, mode, form]);

  // Botón físico Android → mismo comportamiento
  useFocusEffect(
    useCallback(() => {
      const sub = BackHandler.addEventListener('hardwareBackPress', () => {
        backAction();
        return true;
      });
      return () => sub.remove();
    }, [mode])
  );

  // Cargar categorías y tags
  const loadRefs = useCallback(async () => {
    try {
      const [cRes, tRes] = await Promise.all([
        categoriesApi.list().catch(() => ({ data: [] })),
        tagsApi.list().catch(() => ({ data: [] })),
      ]);
      setCats(Array.isArray(cRes.data) ? cRes.data : []);
      setTags(Array.isArray(tRes.data) ? tRes.data : []);
    } catch {
      // silencioso
    }
  }, []);

  // Si edit → precargar
  const loadEdit = useCallback(async () => {
    if (mode !== 'edit' || !editId) return;
    try {
      setLoading(true);
      setErr(null);
      const res = await subscriptionsApi.get(editId);
      const s = res.data;
      setForm({
        name: s?.name ?? '',
        provider: s?.provider ?? '',
        plan: s?.plan ?? '',
        price: s?.price != null ? String(Number(s.price)) : '',
        currency: s?.currency ?? 'USD',
        billingCycle: (s?.billingCycle ?? 'MONTHLY') as BillingCycle,
        nextRenewalDate: s?.nextRenewalDate ?? '',
        status: s?.status ?? 'ACTIVE',
        notes: s?.notes ?? '',
        categoryId: s?.categoryId ?? null,
        tagIds: Array.isArray(s?.tagIds) ? s.tagIds : [],
      });
    } catch (e: any) {
      setErr(e?.message ?? 'No se pudo cargar la suscripción');
    } finally {
      setLoading(false);
    }
  }, [mode, editId]);

  useEffect(() => {
    loadRefs();
    loadEdit();
  }, [loadRefs, loadEdit]);

  // Helpers de UI
  const setField = <K extends keyof FormState>(k: K, v: FormState[K]) => setForm((prev) => ({ ...prev, [k]: v }));
  const toggleTag = (id: number) =>
    setForm((prev) => {
      const set = new Set(prev.tagIds);
      set.has(id) ? set.delete(id) : set.add(id);
      return { ...prev, tagIds: Array.from(set) };
    });

  // Validación básica
  const validate = (): string | null => {
    if (!form.name.trim()) return 'El nombre es obligatorio.';
    if (!form.provider.trim()) return 'El proveedor es obligatorio.';
    const price = Number(form.price);
    if (!Number.isFinite(price) || price < 0) return 'Precio inválido.';
    if (!form.currency || form.currency.length < 3 || form.currency.length > 10) return 'Moneda inválida.';
    if (form.nextRenewalDate && !/^\d{4}-\d{2}-\d{2}$/.test(form.nextRenewalDate)) {
      return 'Fecha debe ser YYYY-MM-DD.';
    }
    return null;
  };

  const onSave = async () => {
    const v = validate();
    if (v) {
      Alert.alert('Validación', v);
      return;
    }
    try {
      setSaving(true);
      const accountId = await getAccountId();
      const payload: any = {
        accountId,
        name: form.name.trim(),
        provider: form.provider.trim(),
        plan: form.plan?.trim() || null,
        price: Number(form.price),
        currency: form.currency.trim().toUpperCase(),
        billingCycle: form.billingCycle,
        nextRenewalDate: form.nextRenewalDate || null,
        status: form.status || 'ACTIVE',
        notes: form.notes?.trim() || null,
        categoryId: form.categoryId ?? null,
        tagIds: form.tagIds ?? [],
      };

      if (mode === 'create') {
        await subscriptionsApi.create(payload);
        Alert.alert('Listo', 'Suscripción creada.');
        goHome(); // ← como pediste: tras crear, volvemos a Inicio
      } else {
        await subscriptionsApi.update(editId!, payload);
        Alert.alert('Listo', 'Suscripción actualizada.');
        nav.goBack();
      }
    } catch (e: any) {
      Alert.alert('Error', e?.message ?? 'No se pudo guardar');
    } finally {
      setSaving(false);
    }
  };

  if (loading && mode === 'edit') return <Loader text="Cargando suscripción…" />;

  return (
    <KeyboardAvoidingView style={styles.screen} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView contentContainerStyle={{ padding: 12 }}>
        <Card>
          {/* Nombre */}
          <Text style={{ color: colors.muted, marginBottom: 6 }}>Nombre</Text>
          <TextInput
            value={form.name}
            onChangeText={(t) => setField('name', t)}
            placeholder="Netflix, Spotify…"
            placeholderTextColor={colors.muted}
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

          {/* Proveedor */}
          <Text style={{ color: colors.muted, marginBottom: 6 }}>Proveedor</Text>
          <TextInput
            value={form.provider}
            onChangeText={(t) => setField('provider', t)}
            placeholder="Proveedor"
            placeholderTextColor={colors.muted}
            autoCapitalize="none"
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

          {/* Plan */}
          <Text style={{ color: colors.muted, marginBottom: 6 }}>Plan (opcional)</Text>
          <TextInput
            value={form.plan}
            onChangeText={(t) => setField('plan', t)}
            placeholder="Premium, Basic…"
            placeholderTextColor={colors.muted}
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

          {/* Precio y Moneda */}
          <View style={{ flexDirection: 'row', gap: 8 }}>
            <View style={{ flex: 1 }}>
              <Text style={{ color: colors.muted, marginBottom: 6 }}>Precio</Text>
              <TextInput
                value={form.price}
                onChangeText={(t) => setField('price', t.replace(',', '.'))}
                keyboardType="decimal-pad"
                placeholder="0.00"
                placeholderTextColor={colors.muted}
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
            </View>
            <View style={{ width: 110 }}>
              <Text style={{ color: colors.muted, marginBottom: 6 }}>Moneda</Text>
              <TextInput
                value={form.currency}
                onChangeText={(t) => setField('currency', t.toUpperCase())}
                autoCapitalize="characters"
                placeholder="USD"
                placeholderTextColor={colors.muted}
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
            </View>
          </View>

          {/* Ciclo de facturación */}
          <Text style={{ color: colors.muted, marginBottom: 6 }}>Ciclo</Text>
          <View style={{ flexDirection: 'row', gap: 8, marginBottom: 10 }}>
            {(['MONTHLY', 'YEARLY', 'WEEKLY'] as BillingCycle[]).map((bc) => {
              const active = form.billingCycle === bc;
              const label = bc === 'MONTHLY' ? 'Mensual' : bc === 'YEARLY' ? 'Anual' : 'Semanal';
              return (
                <TouchableOpacity
                  key={bc}
                  onPress={() => setField('billingCycle', bc)}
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

          {/* Próxima renovación */}
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <View style={{ flex: 1 }}>
              <Text style={{ color: colors.muted, marginBottom: 6 }}>Próxima renovación (YYYY-MM-DD)</Text>
              <TextInput
                value={form.nextRenewalDate}
                onChangeText={(t) => setField('nextRenewalDate', t)}
                placeholder="2025-09-01"
                placeholderTextColor={colors.muted}
                autoCapitalize="none"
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
            </View>
            <TouchableOpacity
              onPress={() => setField('nextRenewalDate', today())}
              style={{
                marginTop: 18,
                backgroundColor: colors.border,
                paddingHorizontal: 12,
                paddingVertical: 10,
                borderRadius: radius.md,
              }}
            >
              <Text style={{ color: colors.text, fontWeight: '800' }}>Hoy</Text>
            </TouchableOpacity>
          </View>

          {/* Estado */}
          <Text style={{ color: colors.muted, marginBottom: 6 }}>Estado</Text>
          <View style={{ flexDirection: 'row', gap: 8, marginBottom: 10 }}>
            {(['ACTIVE', 'PAUSED', 'CANCELED'] as const).map((st) => {
              const active = form.status === st;
              const label = st === 'ACTIVE' ? 'Activo' : st === 'PAUSED' ? 'Pausado' : 'Cancelado';
              return (
                <TouchableOpacity
                  key={st}
                  onPress={() => setField('status', st)}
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

          {/* Categoría */}
          <Text style={{ color: colors.muted, marginBottom: 6 }}>Categoría</Text>
          <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap', marginBottom: 10 }}>
            <TouchableOpacity
              onPress={() => setField('categoryId', null)}
              style={{
                paddingHorizontal: 12,
                paddingVertical: 8,
                borderRadius: 999,
                borderWidth: 1,
                borderColor: form.categoryId == null ? colors.accent : colors.border,
                backgroundColor: form.categoryId == null ? colors.accent : 'transparent',
              }}
            >
              <Text style={{ color: form.categoryId == null ? 'white' : colors.text, fontWeight: '700' }}>Sin categoría</Text>
            </TouchableOpacity>

            {cats.map((c) => {
              const active = form.categoryId === c.id;
              return (
                <TouchableOpacity
                  key={c.id}
                  onPress={() => setField('categoryId', c.id)}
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

          {/* Tags */}
          <Text style={{ color: colors.muted, marginBottom: 6 }}>Etiquetas</Text>
          <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap', marginBottom: 10 }}>
            {tags.length === 0 ? (
              <Text style={{ color: colors.muted }}>No hay tags.</Text>
            ) : (
              tags.map((t) => {
                const active = form.tagIds.includes(t.id);
                return (
                  <TouchableOpacity
                    key={t.id}
                    onPress={() => toggleTag(t.id)}
                    style={{
                      paddingHorizontal: 12,
                      paddingVertical: 8,
                      borderRadius: 999,
                      borderWidth: 1,
                      borderColor: active ? colors.accent : colors.border,
                      backgroundColor: active ? colors.accent : 'transparent',
                      marginBottom: 6,
                    }}
                  >
                    <Text style={{ color: active ? 'white' : colors.text, fontWeight: '700' }}>{t.name}</Text>
                  </TouchableOpacity>
                );
              })
            )}
          </View>

          {/* Notas */}
          <Text style={{ color: colors.muted, marginBottom: 6 }}>Notas</Text>
          <TextInput
            value={form.notes}
            onChangeText={(t) => setField('notes', t)}
            placeholder="Notas…"
            placeholderTextColor={colors.muted}
            multiline
            style={{
              minHeight: 80,
              backgroundColor: '#0b1220',
              color: colors.text,
              borderRadius: radius.md,
              padding: 12,
              borderWidth: 1,
              borderColor: colors.border,
              marginBottom: 10,
              textAlignVertical: 'top',
            }}
          />

          {/* Acciones */}
          <View style={{ flexDirection: 'row', gap: 10, flexWrap: 'wrap', marginTop: 8 }}>
            <TouchableOpacity
              onPress={onSave}
              disabled={saving}
              style={{
                backgroundColor: colors.accent,
                paddingVertical: 12,
                paddingHorizontal: 14,
                borderRadius: radius.md,
                opacity: saving ? 0.7 : 1,
              }}
            >
              <Text style={{ color: 'white', fontWeight: '800' }}>{mode === 'create' ? 'Crear' : 'Guardar'}</Text>
            </TouchableOpacity>

            <TouchableOpacity
              onPress={backAction}
              style={{
                backgroundColor: colors.border,
                paddingVertical: 12,
                paddingHorizontal: 14,
                borderRadius: radius.md,
              }}
            >
              <Text style={{ color: colors.text, fontWeight: '800' }}>Cancelar</Text>
            </TouchableOpacity>
          </View>

          {!!err && (
            <Text style={{ color: colors.danger, marginTop: 10 }}>{err}</Text>
          )}
        </Card>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

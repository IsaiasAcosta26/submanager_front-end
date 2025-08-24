import {
  ActivityIndicator,
  Alert,
  FlatList,
  Modal,
  Platform,
  ScrollView,
  Text,
  TextInput,
  TouchableOpacity,
  View,
  KeyboardAvoidingView,
} from 'react-native';
import type { RootStackParamList } from '../navigation';
import { Card, Loader, styles } from '../ui/components';
import { colors, radius } from '../ui/theme';
import { getAccountId } from '../ui/config';
import { subscriptionsApi, categoriesApi } from '../api/client';
import React, { useCallback, useEffect, useMemo, useState, useLayoutEffect } from 'react';
import { useNavigation, useRoute, RouteProp, useFocusEffect } from '@react-navigation/native';

type RouteProps = RouteProp<RootStackParamList, 'SubscriptionForm'>;
type Mode = 'create' | 'edit';

type SubDto = {
  id?: number;
  accountId: number;
  name: string;
  provider: string;
  plan?: string | null;
  price: number;
  currency: string;
  billingCycle: 'MONTHLY' | 'YEARLY' | 'WEEKLY';
  nextRenewalDate?: string | null;   // YYYY-MM-DD
  status?: 'ACTIVE' | 'PAUSED' | 'CANCELED' | string | null;
  lastActivityDate?: string | null;  // YYYY-MM-DD
  notes?: string | null;
  categoryId?: number | null;
  tagIds?: number[] | null;
};

type Category = { id: number; name: string; color?: string; description?: string };

const pill = (active: boolean) => ({
  paddingHorizontal: 12,
  paddingVertical: 8,
  borderRadius: 999,
  borderWidth: 1,
  borderColor: active ? colors.accent : colors.border,
  backgroundColor: active ? colors.accent : 'transparent',
  marginRight: 8,
});

export default function SubscriptionFormScreen() {
  const nav = useNavigation<any>();
  const { params } = useRoute<RouteProps>();
  const mode: Mode = params?.mode ?? 'create';
  const editId = (params as any)?.id as number | undefined;

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  // campos
  const [name, setName] = useState('');
  const [provider, setProvider] = useState('');
  const [plan, setPlan] = useState('');
  const [price, setPrice] = useState('0');
  const [currency, setCurrency] = useState('USD');
  const [billingCycle, setBillingCycle] =
    useState<'MONTHLY' | 'YEARLY' | 'WEEKLY'>('MONTHLY');
  const [nextRenewalDate, setNextRenewalDate] = useState(''); // YYYY-MM-DD
  const [status, setStatus] = useState<'ACTIVE' | 'PAUSED' | 'CANCELED'>('ACTIVE');
  const [lastActivityDate, setLastActivityDate] = useState(''); // YYYY-MM-DD
  const [notes, setNotes] = useState('');
  const [categoryId, setCategoryId] = useState<number | null>(null);

  // categorías
  const [cats, setCats] = useState<Category[]>([]);
  const [catOpen, setCatOpen] = useState(false);
  const selectedCategory = useMemo(
    () => cats.find((c) => c.id === categoryId) || null,
    [cats, categoryId]
  );

  // ---------- 1) Back en header ----------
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
      title: mode === 'create' ? 'Nueva suscripción' : 'Editar suscripción',
    });
  }, [nav, mode]);

  // ---------- helper para resetear TODOS los campos ----------
  const resetFields = useCallback(() => {
    setName('');
    setProvider('');
    setPlan('');
    setPrice('0');
    setCurrency('USD');
    setBillingCycle('MONTHLY');
    setNextRenewalDate('');
    setStatus('ACTIVE');
    setLastActivityDate('');
    setNotes('');
    setCategoryId(null);
  }, []);

  // ---------- 2) Reset automático al entrar en "create" ----------
  // Esto evita que el formulario se quede "pegado" con datos del último edit.
  useFocusEffect(
    useCallback(() => {
      if (mode === 'create') {
        resetFields();
      }
    }, [mode, resetFields])
  );

  // ---------- 3) Carga inicial (cats + si edit, cargar datos) ----------
  useEffect(() => {
    (async () => {
      try {
        const [accId, catRes] = await Promise.all([getAccountId(), categoriesApi.list()]);
        const list: Category[] = Array.isArray(catRes.data) ? catRes.data : [];
        setCats(list);

        if (mode === 'edit' && editId) {
          const res = await subscriptionsApi.get(editId);
          const s = res.data || {};
          // rellenamos con los datos actuales SOLO en modo edit
          setName(String(s.name ?? ''));
          setProvider(String(s.provider ?? ''));
          setPlan(String(s.plan ?? ''));
          setPrice(String(s.price ?? '0'));
          setCurrency(String(s.currency ?? 'USD'));
          setBillingCycle((s.billingCycle as any) || 'MONTHLY');
          setNextRenewalDate(s.nextRenewalDate ?? '');
          setStatus((s.status as any) || 'ACTIVE');
          setLastActivityDate(s.lastActivityDate ?? '');
          setNotes(String(s.notes ?? ''));
          setCategoryId(typeof s.categoryId === 'number' ? s.categoryId : null);
        } else {
          // aseguramos defaults en create
          resetFields();
        }
      } catch (e: any) {
        Alert.alert('Error', e?.message ?? 'No se pudo cargar el formulario');
        nav.goBack();
      } finally {
        setLoading(false);
      }
    })();
  }, [mode, editId, nav, resetFields]);

  const validate = () => {
    if (!name.trim()) return 'Nombre es requerido';
    if (!provider.trim()) return 'Proveedor es requerido';
    const num = Number(price);
    if (!Number.isFinite(num) || num < 0) return 'Precio inválido';
    if (!/^[A-Z]{3}$/.test((currency || '').toUpperCase())) return 'Moneda (3 letras, ej: USD)';
    if (nextRenewalDate && !/^\d{4}-\d{2}-\d{2}$/.test(nextRenewalDate)) return 'Fecha próxima renovación debe ser YYYY-MM-DD';
    if (lastActivityDate && !/^\d{4}-\d{2}-\d{2}$/.test(lastActivityDate)) return 'Última actividad debe ser YYYY-MM-DD';
    return null;
  };

  const onSave = async () => {
    const err = validate();
    if (err) {
      Alert.alert('Validación', err);
      return;
    }
    try {
      setSaving(true);
      const accountId = await getAccountId();
      const payload: SubDto = {
        accountId,
        name: name.trim(),
        provider: provider.trim(),
        plan: plan.trim() || undefined,
        price: Number(price),
        currency: currency.toUpperCase(),
        billingCycle,
        nextRenewalDate: nextRenewalDate || undefined,
        status,
        lastActivityDate: lastActivityDate || undefined,
        notes: notes.trim() || undefined,
        categoryId: categoryId ?? undefined,
        tagIds: undefined,
      };

      if (mode === 'create') {
        const res = await subscriptionsApi.create(payload);
        const created = res.data as { id: number };
        Alert.alert('Éxito', 'Suscripción creada.');
        if (created?.id) nav.replace('SubscriptionDetail', { id: created.id });
        else nav.goBack();
      } else {
        await subscriptionsApi.update(editId!, payload);
        Alert.alert('Éxito', 'Suscripción actualizada.');
        nav.goBack();
      }
    } catch (e: any) {
      Alert.alert('Error', e?.message ?? 'No se pudo guardar');
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <Loader text="Cargando formulario…" />;

  return (
    <KeyboardAvoidingView
      style={styles.screen}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      keyboardVerticalOffset={Platform.OS === 'ios' ? 80 : 0}
    >
      <ScrollView
        contentContainerStyle={{ padding: 12, paddingBottom: 32 }}
        keyboardShouldPersistTaps="handled"
      >
        <Card>
          <Text style={{ color: colors.text, fontSize: 18, fontWeight: '800', marginBottom: 10 }}>
            {mode === 'create' ? 'Nueva suscripción' : 'Editar suscripción'}
          </Text>

          {/* Nombre */}
          <Label>Nombre</Label>
          <Input value={name} onChangeText={setName} placeholder="Netflix" />

          {/* Proveedor */}
          <Label>Proveedor</Label>
          <Input value={provider} onChangeText={setProvider} placeholder="Netflix, Spotify…" />

          {/* Plan (opcional) */}
          <Label>Plan</Label>
          <Input value={plan} onChangeText={setPlan} placeholder="Premium, Basic…" />

          {/* Precio y Moneda */}
          <View style={{ flexDirection: 'row', gap: 8 }}>
            <View style={{ flex: 1 }}>
              <Label>Precio</Label>
              <Input value={price} onChangeText={setPrice} keyboardType="decimal-pad" placeholder="9.99" />
            </View>
            <View style={{ width: 110 }}>
              <Label>Moneda</Label>
              <Input value={currency} onChangeText={setCurrency} autoCapitalize="characters" placeholder="USD" />
            </View>
          </View>

          {/* Ciclo */}
          <Label style={{ marginTop: 6 }}>Ciclo de facturación</Label>
          <View style={{ flexDirection: 'row', marginBottom: 10, flexWrap: 'wrap' }}>
            {(['MONTHLY', 'YEARLY', 'WEEKLY'] as const).map((c) => (
              <TouchableOpacity key={c} onPress={() => setBillingCycle(c)} style={pill(billingCycle === c)}>
                <Text style={{ color: billingCycle === c ? 'white' : colors.text, fontWeight: '700' }}>
                  {c === 'MONTHLY' ? 'Mensual' : c === 'YEARLY' ? 'Anual' : 'Semanal'}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          {/* Próxima renovación */}
          <Label>Próxima renovación (YYYY-MM-DD)</Label>
          <Input value={nextRenewalDate} onChangeText={setNextRenewalDate} placeholder="2025-09-01" />

          {/* Estado */}
          <Label style={{ marginTop: 6 }}>Estado</Label>
          <View style={{ flexDirection: 'row', marginBottom: 10, flexWrap: 'wrap' }}>
            {(['ACTIVE', 'PAUSED', 'CANCELED'] as const).map((s) => (
              <TouchableOpacity key={s} onPress={() => setStatus(s)} style={pill(status === s)}>
                <Text style={{ color: status === s ? 'white' : colors.text, fontWeight: '700' }}>
                  {s === 'ACTIVE' ? 'Activa' : s === 'PAUSED' ? 'Pausada' : 'Cancelada'}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          {/* Última actividad */}
          <Label>Última actividad (YYYY-MM-DD)</Label>
          <Input value={lastActivityDate} onChangeText={setLastActivityDate} placeholder="2025-08-01" />

          {/* Categoría */}
          <Label>Categoría</Label>
          <TouchableOpacity
            onPress={() => setCatOpen(true)}
            style={{
              backgroundColor: '#0b1220',
              borderColor: colors.border,
              borderWidth: 1,
              borderRadius: radius.md,
              padding: 12,
              marginBottom: 10,
            }}
          >
            <Text style={{ color: selectedCategory ? colors.text : colors.muted }}>
              {selectedCategory ? selectedCategory.name : 'Seleccionar categoría'}
            </Text>
          </TouchableOpacity>

          {/* Notas */}
          <Label>Notas</Label>
          <Input value={notes} onChangeText={setNotes} placeholder="Comentarios…" multiline />

          {/* Acciones */}
          <View style={{ flexDirection: 'row', gap: 10, marginTop: 8 }}>
            <TouchableOpacity
              onPress={() => nav.goBack()}
              style={{
                backgroundColor: colors.border,
                paddingVertical: 12,
                paddingHorizontal: 14,
                borderRadius: radius.md,
              }}
            >
              <Text style={{ color: colors.text, fontWeight: '800' }}>Cancelar</Text>
            </TouchableOpacity>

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
              {saving ? (
                <ActivityIndicator color="white" />
              ) : (
                <Text style={{ color: 'white', fontWeight: '800' }}>
                  {mode === 'create' ? 'Crear' : 'Guardar'}
                </Text>
              )}
            </TouchableOpacity>
          </View>
        </Card>

        {/* espacio extra para que no se tape el botón con el teclado */}
        <View style={{ height: 24 }} />

        {/* Modal simple de categorías */}
        <Modal visible={catOpen} transparent animationType="fade" onRequestClose={() => setCatOpen(false)}>
          <View
            style={{
              flex: 1,
              backgroundColor: 'rgba(0,0,0,0.5)',
              alignItems: 'center',
              justifyContent: 'center',
              padding: 16,
            }}
          >
            <View
              style={{
                backgroundColor: colors.card,
                borderRadius: radius.lg,
                borderWidth: 1,
                borderColor: colors.border,
                padding: 12,
                width: '100%',
                maxHeight: '70%',
              }}
            >
              <Text style={{ color: colors.text, fontWeight: '800', fontSize: 16, marginBottom: 8 }}>
                Seleccionar categoría
              </Text>
              {cats.length === 0 ? (
                <Text style={{ color: colors.muted, marginBottom: 8 }}>No hay categorías.</Text>
              ) : (
                <FlatList
                  data={cats}
                  keyExtractor={(c) => String(c.id)}
                  renderItem={({ item }) => (
                    <TouchableOpacity
                      onPress={() => {
                        setCategoryId(item.id);
                        setCatOpen(false);
                      }}
                      style={{
                        paddingVertical: 10,
                        borderBottomWidth: 1,
                        borderBottomColor: colors.border,
                      }}
                    >
                      <Text style={{ color: colors.text }}>{item.name}</Text>
                    </TouchableOpacity>
                  )}
                  style={{ maxHeight: 320 }}
                />
              )}

              <TouchableOpacity
                onPress={() => setCatOpen(false)}
                style={{
                  alignSelf: 'flex-end',
                  marginTop: 10,
                  backgroundColor: colors.border,
                  paddingVertical: 8,
                  paddingHorizontal: 12,
                  borderRadius: radius.md,
                }}
              >
                <Text style={{ color: colors.text, fontWeight: '800' }}>Cerrar</Text>
              </TouchableOpacity>
            </View>
          </View>
        </Modal>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

/* ---------- inputs reutilizables ---------- */

function Label({ children, style }: { children: React.ReactNode; style?: any }) {
  return (
    <Text style={[{ color: colors.muted, marginBottom: 6, marginTop: 6 }, style]}>{children}</Text>
  );
}

function Input({
  value,
  onChangeText,
  placeholder,
  keyboardType,
  autoCapitalize,
  multiline,
}: {
  value: string;
  onChangeText: (t: string) => void;
  placeholder?: string;
  keyboardType?: 'default' | 'decimal-pad' | 'number-pad' | 'email-address';
  autoCapitalize?: 'none' | 'sentences' | 'words' | 'characters';
  multiline?: boolean;
}) {
  return (
    <TextInput
      value={value}
      onChangeText={onChangeText}
      placeholder={placeholder}
      placeholderTextColor={colors.muted}
      keyboardType={keyboardType}
      autoCapitalize={autoCapitalize ?? 'none'}
      multiline={!!multiline}
      style={{
        backgroundColor: '#0b1220',
        color: colors.text,
        borderRadius: radius.md,
        padding: 12,
        borderWidth: 1,
        borderColor: colors.border,
        marginBottom: 10,
        minHeight: multiline ? 80 : undefined,
        textAlignVertical: multiline ? 'top' : 'auto',
      }}
    />
  );
}

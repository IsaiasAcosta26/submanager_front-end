import React, { useCallback, useEffect, useLayoutEffect, useState } from 'react';
import {
  Alert,
  FlatList,
  KeyboardAvoidingView,
  Modal,
  Platform,
  RefreshControl,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { tagsApi } from '../api/client';
import { Card, Loader, SectionHeader, styles } from '../ui/components';
import { colors, radius } from '../ui/theme';

type Tag = { id: number; name: string; color?: string | null };

const SUGGESTED = ['#3B82F6', '#EF4444', '#10B981', '#F59E0B', '#8B5CF6', '#F472B6', '#6366F1', '#EC4899'];

export default function TagsScreen() {
  const nav = useNavigation<any>();

  const [items, setItems] = useState<Tag[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Tag | null>(null);
  const [name, setName] = useState('');
  const [color, setColor] = useState('');
  const [saving, setSaving] = useState(false);

  useLayoutEffect(() => {
    nav.setOptions({ title: 'Etiquetas' });
  }, [nav]);

  const load = useCallback(async () => {
    try {
      setErr(null);
      setLoading(true);
      const res = await tagsApi.list();
      setItems(Array.isArray(res.data) ? res.data : []);
    } catch (e: any) {
      setErr(e?.message ?? 'Error cargando etiquetas');
      setItems([]);
    } finally {
      setLoading(false);
    }
  }, []);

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

  const resetForm = () => {
    setEditing(null);
    setName('');
    setColor('');
  };

  const openCreate = () => {
    resetForm();
    setOpen(true);
  };

  const openEdit = (t: Tag) => {
    setEditing(t);
    setName(t.name ?? '');
    setColor(t.color ?? '');
    setOpen(true);
  };

  const validate = () => {
    if (!name.trim()) return 'Nombre obligatorio';
    if (color && !/^#?[0-9a-fA-F]{6}$/.test(color.trim())) return 'Color debe ser HEX (ej: #3B82F6)';
    return null;
  };

  const onSave = async () => {
    const v = validate();
    if (v) return Alert.alert('Validación', v);
    try {
      setSaving(true);
      const payload = {
        name: name.trim(),
        color: color ? (color.startsWith('#') ? color : `#${color}`) : undefined,
      };
      if (editing) {
        await tagsApi.update(editing.id, payload);
        Alert.alert('Listo', 'Etiqueta actualizada');
      } else {
        await tagsApi.create(payload);
        Alert.alert('Listo', 'Etiqueta creada');
      }
      setOpen(false);
      await load();
    } catch (e: any) {
      Alert.alert('Error', e?.message ?? 'No se pudo guardar');
    } finally {
      setSaving(false);
    }
  };

  const onDelete = (t: Tag) => {
    Alert.alert('Eliminar', `¿Eliminar la etiqueta "${t.name}"?`, [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Eliminar',
        style: 'destructive',
        onPress: async () => {
          try {
            await tagsApi.remove(t.id);
            await load();
          } catch (e: any) {
            Alert.alert('Error', e?.message ?? 'No se pudo eliminar');
          }
        },
      },
    ]);
  };

  if (loading) return <Loader text="Cargando etiquetas…" />;

  return (
    <View style={[styles.screen, { padding: 12 }]}>
      <Card>
        <SectionHeader title="Etiquetas" actionLabel="Nueva" onActionPress={openCreate} />

        {err ? (
          <View>
            <Text style={{ color: colors.danger, marginBottom: 8 }}>{err}</Text>
            <TouchableOpacity
              onPress={load}
              style={{ backgroundColor: colors.accent, padding: 10, borderRadius: radius.md, alignSelf: 'flex-start' }}
            >
              <Text style={{ color: 'white', fontWeight: '800' }}>Reintentar</Text>
            </TouchableOpacity>
          </View>
        ) : items.length === 0 ? (
          <Text style={{ color: colors.muted }}>No hay etiquetas.</Text>
        ) : (
          <FlatList
            data={items}
            keyExtractor={(t) => String(t.id)}
            refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.accent} />}
            ItemSeparatorComponent={() => <View style={{ height: 8 }} />}
            renderItem={({ item }) => (
              <TouchableOpacity
                onPress={() => openEdit(item)}
                style={{
                  backgroundColor: colors.card,
                  borderColor: colors.border,
                  borderWidth: 1,
                  borderRadius: radius.md,
                  padding: 12,
                }}
              >
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                  <View style={{ flexDirection: 'row', gap: 10, alignItems: 'center' }}>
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
                    <Text style={{ color: colors.text, fontWeight: '800' }}>{item.name}</Text>
                  </View>
                  <TouchableOpacity onPress={() => onDelete(item)} style={{ paddingHorizontal: 8, paddingVertical: 4 }}>
                    <Text style={{ color: '#EF4444', fontWeight: '800' }}>Eliminar</Text>
                  </TouchableOpacity>
                </View>
              </TouchableOpacity>
            )}
            showsVerticalScrollIndicator={false}
          />
        )}
      </Card>

      {/* Modal crear/editar */}
      <Modal visible={open} transparent animationType="fade" onRequestClose={() => setOpen(false)}>
        <KeyboardAvoidingView
          style={{ flex: 1 }}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          keyboardVerticalOffset={Platform.OS === 'ios' ? 80 : 0}
        >
          <View style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'center', padding: 16 }}>
            <View
              style={{
                backgroundColor: colors.card,
                borderRadius: radius.lg,
                borderWidth: 1,
                borderColor: colors.border,
                padding: 12,
              }}
            >
              <Text style={{ color: colors.text, fontWeight: '800', fontSize: 16, marginBottom: 8 }}>
                {editing ? 'Editar etiqueta' : 'Nueva etiqueta'}
              </Text>

              <Text style={{ color: colors.muted, marginBottom: 6 }}>Nombre</Text>
              <TextInput
                value={name}
                onChangeText={setName}
                placeholder="Streaming"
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

              <Text style={{ color: colors.muted, marginBottom: 6 }}>Color (HEX)</Text>
              <View style={{ flexDirection: 'row', gap: 8, marginBottom: 8, flexWrap: 'wrap' }}>
                {SUGGESTED.map((c) => {
                  const active = color?.toLowerCase() === c.toLowerCase();
                  return (
                    <TouchableOpacity
                      key={c}
                      onPress={() => setColor(c)}
                      style={{
                        paddingHorizontal: 10,
                        paddingVertical: 6,
                        borderRadius: 999,
                        borderWidth: 1,
                        borderColor: active ? colors.accent : colors.border,
                        backgroundColor: c,
                      }}
                    >
                      <Text style={{ color: 'white', fontWeight: '800' }}>{c}</Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
              <TextInput
                value={color}
                onChangeText={setColor}
                placeholder="#3B82F6"
                placeholderTextColor={colors.muted}
                autoCapitalize="characters"
                style={{
                  backgroundColor: '#0b1220',
                  color: colors.text,
                  borderRadius: radius.md,
                  padding: 12,
                  borderWidth: 1,
                  borderColor: colors.border,
                  marginBottom: 12,
                }}
              />

              <View style={{ flexDirection: 'row', gap: 10, justifyContent: 'flex-end' }}>
                <TouchableOpacity
                  onPress={() => setOpen(false)}
                  style={{ backgroundColor: colors.border, paddingVertical: 10, paddingHorizontal: 14, borderRadius: radius.md }}
                >
                  <Text style={{ color: colors.text, fontWeight: '800' }}>Cancelar</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  onPress={onSave}
                  disabled={saving}
                  style={{
                    backgroundColor: colors.accent,
                    paddingVertical: 10,
                    paddingHorizontal: 14,
                    borderRadius: radius.md,
                    opacity: saving ? 0.7 : 1,
                  }}
                >
                  <Text style={{ color: 'white', fontWeight: '800' }}>{editing ? 'Guardar' : 'Crear'}</Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </View>
  );
}

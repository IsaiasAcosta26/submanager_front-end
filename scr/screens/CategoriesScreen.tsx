import React, { useCallback, useEffect, useLayoutEffect, useMemo, useState } from 'react';
import {
  Alert,
  FlatList,
  Modal,
  Text,
  TextInput,
  TouchableOpacity,
  View,
  RefreshControl,
  ScrollView,
  Platform,
  KeyboardAvoidingView,
} from 'react-native';
import { categoriesApi } from '../api/client';
import { Card, Loader, SectionHeader, styles } from '../ui/components';
import { colors, radius } from '../ui/theme';
import { useNavigation } from '@react-navigation/native';

type Category = { id: number; name: string; color?: string | null; description?: string | null };

const SUGGESTED_COLORS = ['#3B82F6', '#EF4444', '#10B981', '#F59E0B', '#8B5CF6', '#F472B6'];

export default function CategoriesScreen() {
  const nav = useNavigation<any>();

  const [items, setItems] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  // modal / form
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Category | null>(null);
  const [name, setName] = useState('');
  const [color, setColor] = useState('');
  const [description, setDescription] = useState('');
  const [saving, setSaving] = useState(false);

  useLayoutEffect(() => {
    nav.setOptions({ title: 'Categorías' });
  }, [nav]);

  const resetForm = () => {
    setEditing(null);
    setName('');
    setColor('');
    setDescription('');
  };

  const openCreate = () => {
    resetForm();
    setOpen(true);
  };

  const openEdit = (c: Category) => {
    setEditing(c);
    setName(c.name ?? '');
    setColor(c.color ?? '');
    setDescription(c.description ?? '');
    setOpen(true);
  };

  const load = useCallback(async () => {
    try {
      setErr(null);
      setLoading(true);
      const res = await categoriesApi.list();
      setItems(Array.isArray(res.data) ? res.data : []);
    } catch (e: any) {
      setErr(e?.message ?? 'Error cargando categorías');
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

  const validate = () => {
    if (!name.trim()) return 'El nombre es obligatorio';
    if (color && !/^#?[0-9a-fA-F]{6}$/.test(color.trim()))
      return 'Color debe ser HEX (ej: #3B82F6)';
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
      const payload = {
        name: name.trim(),
        color: color ? (color.startsWith('#') ? color : `#${color}`) : undefined,
        description: description.trim() || undefined,
      };
      if (editing) {
        await categoriesApi.update(editing.id, payload);
        Alert.alert('Listo', 'Categoría actualizada');
      } else {
        await categoriesApi.create(payload);
        Alert.alert('Listo', 'Categoría creada');
      }
      setOpen(false);
      await load();
    } catch (e: any) {
      Alert.alert('Error', e?.message ?? 'No se pudo guardar');
    } finally {
      setSaving(false);
    }
  };

  const onDelete = async (c: Category) => {
    Alert.alert('Eliminar', `¿Eliminar la categoría "${c.name}"?`, [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Eliminar',
        style: 'destructive',
        onPress: async () => {
          try {
            await categoriesApi.remove(c.id);
            Alert.alert('Listo', 'Categoría eliminada');
            await load();
          } catch (e: any) {
            Alert.alert('Error', e?.message ?? 'No se pudo eliminar');
          }
        },
      },
    ]);
  };

  if (loading) return <Loader text="Cargando categorías…" />;

  return (
    <View style={[styles.screen, { padding: 12 }]}>
      <Card>
        <SectionHeader title="Categorías" actionLabel="Nueva" onActionPress={openCreate} />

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
          <Text style={{ color: colors.muted }}>No hay categorías.</Text>
        ) : (
          <FlatList
            data={items}
            keyExtractor={(c) => String(c.id)}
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
                <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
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
                    <View>
                      <Text style={{ color: colors.text, fontWeight: '800' }}>{item.name}</Text>
                      {!!item.description && (
                        <Text style={{ color: colors.muted }} numberOfLines={1}>
                          {item.description}
                        </Text>
                      )}
                    </View>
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
                {editing ? 'Editar categoría' : 'Nueva categoría'}
              </Text>

              <Text style={{ color: colors.muted, marginBottom: 6 }}>Nombre</Text>
              <TextInput
                value={name}
                onChangeText={setName}
                placeholder="Entretenimiento"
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
                {SUGGESTED_COLORS.map((c) => {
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
                  marginBottom: 10,
                }}
              />

              <Text style={{ color: colors.muted, marginBottom: 6 }}>Descripción (opcional)</Text>
              <TextInput
                value={description}
                onChangeText={setDescription}
                placeholder="Streaming, música, etc."
                placeholderTextColor={colors.muted}
                multiline
                style={{
                  backgroundColor: '#0b1220',
                  color: colors.text,
                  borderRadius: radius.md,
                  padding: 12,
                  borderWidth: 1,
                  borderColor: colors.border,
                  marginBottom: 12,
                  minHeight: 70,
                  textAlignVertical: 'top',
                }}
              />

              <View style={{ flexDirection: 'row', gap: 10, justifyContent: 'flex-end' }}>
                <TouchableOpacity
                  onPress={() => setOpen(false)}
                  style={{
                    backgroundColor: colors.border,
                    paddingVertical: 10,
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
                    paddingVertical: 10,
                    paddingHorizontal: 14,
                    borderRadius: radius.md,
                    opacity: saving ? 0.7 : 1,
                  }}
                >
                  <Text style={{ color: 'white', fontWeight: '800' }}>
                    {editing ? 'Guardar' : 'Crear'}
                  </Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </View>
  );
}

import React, { useEffect, useState } from 'react';
import { Modal, View, Text, TextInput, TouchableOpacity } from 'react-native';
import { colors, radius, space } from './theme';
import type { DashboardFilters } from './config';

type Props = {
  visible: boolean;
  initial: DashboardFilters;
  onClose: () => void;
  onSave: (filters: DashboardFilters) => void;
};

export default function FiltersModal({ visible, initial, onClose, onSave }: Props) {
  const [days, setDays] = useState(String(initial.days));
  const [notif, setNotif] = useState(String(initial.notificationsLimit));
  const [top, setTop] = useState(String(initial.topCategories));

  useEffect(() => {
    setDays(String(initial.days));
    setNotif(String(initial.notificationsLimit));
    setTop(String(initial.topCategories));
  }, [initial]);

  const save = () => {
    const d = Math.max(1, Number(days));
    const n = Math.max(1, Number(notif));
    const t = Math.max(1, Number(top));
    onSave({ days: d, notificationsLimit: n, topCategories: t });
  };

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={{
        flex: 1, backgroundColor: 'rgba(0,0,0,0.6)', alignItems: 'center', justifyContent: 'center', padding: 16
      }}>
        <View style={{
          backgroundColor: colors.card, borderRadius: radius.lg, borderWidth: 1, borderColor: colors.border,
          width: '100%', maxWidth: 480, padding: space.md, gap: space.sm
        }}>
          <Text style={{ color: colors.text, fontSize: 18, fontWeight: '700', marginBottom: 4 }}>Filtros del Dashboard</Text>

          <Text style={{ color: colors.muted }}>Días (rango para el resumen)</Text>
          <TextInput
            value={days} onChangeText={setDays} keyboardType="number-pad" placeholder="30"
            placeholderTextColor={colors.muted}
            style={{
              backgroundColor: '#0b1220', color: colors.text, borderRadius: radius.md, padding: 12,
              borderWidth: 1, borderColor: colors.border
            }}
          />

          <Text style={{ color: colors.muted, marginTop: 6 }}>Límite de notificaciones</Text>
          <TextInput
            value={notif} onChangeText={setNotif} keyboardType="number-pad" placeholder="10"
            placeholderTextColor={colors.muted}
            style={{
              backgroundColor: '#0b1220', color: colors.text, borderRadius: radius.md, padding: 12,
              borderWidth: 1, borderColor: colors.border
            }}
          />

          <Text style={{ color: colors.muted, marginTop: 6 }}>Top de categorías</Text>
          <TextInput
            value={top} onChangeText={setTop} keyboardType="number-pad" placeholder="5"
            placeholderTextColor={colors.muted}
            style={{
              backgroundColor: '#0b1220', color: colors.text, borderRadius: radius.md, padding: 12,
              borderWidth: 1, borderColor: colors.border
            }}
          />

          <View style={{ flexDirection: 'row', gap: 10, marginTop: 10, justifyContent: 'flex-end' }}>
            <TouchableOpacity onPress={onClose} style={{
              backgroundColor: colors.border, padding: 12, borderRadius: radius.md
            }}>
              <Text style={{ color: colors.text, fontWeight: '700' }}>Cancelar</Text>
            </TouchableOpacity>
            <TouchableOpacity onPress={save} style={{
              backgroundColor: colors.accent, padding: 12, borderRadius: radius.md
            }}>
              <Text style={{ color: 'white', fontWeight: '700' }}>Guardar</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
}

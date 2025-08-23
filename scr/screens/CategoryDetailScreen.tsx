import React from 'react';
import { Text, View, TouchableOpacity } from 'react-native';
import { useRoute, useNavigation, RouteProp } from '@react-navigation/native';
import { Card, styles } from '../ui/components';
import { colors } from '../ui/theme';
import type { RootStackParamList } from '../navigation';

type RouteT = RouteProp<RootStackParamList, 'CategoryDetail'>;

export default function CategoryDetailScreen() {
  const { params } = useRoute<RouteT>();
  const navigation = useNavigation();

  const category = params?.category ?? 'Categoría';
  const amount = params?.amount ?? 0;

  return (
    <View style={[styles.screen, { padding: 12 }]}>
      <TouchableOpacity
        onPress={() => navigation.goBack()}
        style={{
          alignSelf: 'flex-start',
          backgroundColor: colors.border,
          paddingHorizontal: 12,
          paddingVertical: 8,
          borderRadius: 8,
          marginBottom: 12,
        }}
      >
        <Text style={{ color: colors.text, fontWeight: '700' }}>← Volver</Text>
      </TouchableOpacity>

      <Card>
        <Text style={{ color: colors.muted, marginBottom: 6 }}>Categoría</Text>
        <Text style={{ color: colors.text, fontSize: 20, fontWeight: '700', marginBottom: 10 }}>{category}</Text>

        <Text style={{ color: colors.muted, marginBottom: 6 }}>Gasto total (periodo actual)</Text>
        <Text style={{ color: colors.text, fontSize: 28, fontWeight: '800' }}>${amount.toFixed(2)}</Text>
      </Card>

      <Card>
        <Text style={{ color: colors.muted }}>
          Aquí podrás ver el detalle (transacciones por categoría) cuando lo expongamos desde el backend.
        </Text>
      </Card>
    </View>
  );
}

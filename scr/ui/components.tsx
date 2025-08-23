import React from 'react';
import {
  ActivityIndicator,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  ViewStyle,
} from 'react-native';
import { colors, radius, space } from './theme';

export function Loader({ text = 'Cargando…' }: { text?: string }) {
  return (
    <View style={styles.center}>
      <ActivityIndicator color={colors.accent} />
      <Text style={styles.muted}>{text}</Text>
    </View>
  );
}

export function SectionHeader(props: { title: string; actionLabel?: string; onActionPress?: () => void }) {
  return (
    <View style={styles.sectionHeader}>
      <Text style={styles.sectionTitle}>{props.title}</Text>
      {props.actionLabel ? (
        <TouchableOpacity onPress={props.onActionPress} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
          <Text style={styles.actionLink}>{props.actionLabel}</Text>
        </TouchableOpacity>
      ) : null}
    </View>
  );
}

export function Card(props: { children: React.ReactNode; style?: ViewStyle }) {
  return <View style={[styles.card, props.style]}>{props.children}</View>;
}

export function Row(props: { left: string; right?: string }) {
  return (
    <View style={styles.row}>
      <Text style={styles.rowLeft}>{props.left}</Text>
      {props.right ? <Text style={styles.rowRight}>{props.right}</Text> : null}
    </View>
  );
}

/** ============ estilos ============ */
export const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
  content: { padding: space.md, paddingBottom: space.lg },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: space.lg, backgroundColor: colors.bg },
  muted: { color: colors.muted, marginTop: 8 },
  sectionHeader: {
    paddingHorizontal: space.md,
    marginTop: space.sm,
    marginBottom: space.xs,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  sectionTitle: { fontSize: 18, fontWeight: '700', color: colors.text },
  actionLink: { color: colors.accentAlt, fontWeight: '600' },
  card: {
    backgroundColor: colors.card,
    borderRadius: radius.lg,
    padding: space.md,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
    gap: 8,
  },
  kpiLabel: { color: colors.muted },
  kpiValue: { color: colors.text, fontSize: 20, fontWeight: '800' },

  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 10,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
  },
  rowLeft: { fontSize: 15, color: colors.text },
  rowRight: { fontSize: 15, fontWeight: '700', color: colors.text },
});

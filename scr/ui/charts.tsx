import React, { useMemo } from 'react';
import { Dimensions, View, Text } from 'react-native';
import { LineChart, BarChart } from 'react-native-chart-kit';
import { colors, radius } from './theme';

type Point = { label: string; amount: number };
type Cat = { category: string; amount: number };

// Helper: #rrggbb -> rgba(r,g,b,a)
function toRGBA(hex: string, opacity: number) {
  const m = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
  if (!m) return `rgba(255,255,255,${opacity})`;
  const r = parseInt(m[1], 16);
  const g = parseInt(m[2], 16);
  const b = parseInt(m[3], 16);
  return `rgba(${r}, ${g}, ${b}, ${opacity})`;
}

/** ==================== Línea: Gasto mensual ==================== */
export function MonthlySpendChart({ series }: { series: Point[] }) {
  const last = useMemo(() => (series ?? []).slice(-6), [series]);

  if (!last.length) return <Text style={{ color: colors.muted }}>Sin series de gasto.</Text>;

  const labels = last.map((p) => (p.label.length > 6 ? p.label.slice(0, 6) : p.label));
  const data = last.map((p) => Number(p.amount || 0));

  const width = Math.max(Dimensions.get('window').width - 32, 280); // padding lateral del layout
  const height = 200;

  const chartConfig = {
    backgroundColor: colors.card,
    backgroundGradientFrom: colors.card,
    backgroundGradientTo: colors.card,
    decimalPlaces: 0,
    color: (opacity = 1) => toRGBA(colors.accent, opacity),
    labelColor: (opacity = 1) => toRGBA(colors.muted, opacity),
    propsForDots: { r: '3', strokeWidth: '2', stroke: colors.accentAlt },
    propsForBackgroundLines: { stroke: '#1f2937' },
  } as const;

  return (
    <View style={{ borderRadius: radius.lg, overflow: 'hidden' }}>
      <LineChart
        data={{ labels, datasets: [{ data }] }}
        width={width}
        height={height}
        chartConfig={chartConfig}
        bezier
        withShadow={false}
        withInnerLines
        withOuterLines={false}
        style={{ borderRadius: radius.lg }}
        formatYLabel={(v: string) => `$${Number(v).toFixed(0)}`}
      />
    </View>
  );
}

/** ==================== Barras: Top categorías ==================== */
/* Algunos tipos de la lib no incluyen onDataPointClick para BarChart.
   Creamos un alias tipeado para habilitarlo sin @ts-ignore. */
type OnBarPointArgs = { index: number; value: number; dataset: { data: number[] } };
type BarChartWithClickProps = React.ComponentProps<typeof BarChart> & {
  onDataPointClick?: (args: OnBarPointArgs) => void;
};
const ClickableBarChart =
  BarChart as unknown as React.ComponentType<BarChartWithClickProps>;

export function TopCategoriesBar({
  items,
  limit = 6,
  onSelect,
}: {
  items: Cat[];
  limit?: number;
  onSelect?: (item: Cat, index: number) => void;
}) {
  const top = useMemo(() => {
    const src = Array.isArray(items) ? [...items] : [];
    src.sort((a, b) => (b?.amount ?? 0) - (a?.amount ?? 0));
    return src.slice(0, limit);
  }, [items, limit]);

  if (!top.length) return <Text style={{ color: colors.muted }}>No hay categorías.</Text>;

  const labels = top.map((c) => (c.category?.length > 8 ? c.category.slice(0, 8) : c.category));
  const values = top.map((c) => Number(c.amount || 0));

  const width = Math.max(Dimensions.get('window').width - 32, 280);
  const height = 220;

  const chartConfig = {
    backgroundColor: colors.card,
    backgroundGradientFrom: colors.card,
    backgroundGradientTo: colors.card,
    decimalPlaces: 0,
    color: (opacity = 1) => toRGBA(colors.accent, opacity),
    labelColor: (opacity = 1) => toRGBA(colors.muted, opacity),
    propsForBackgroundLines: { stroke: '#1f2937' },
    barPercentage: 0.6,
  } as const;

  return (
    <View style={{ borderRadius: radius.lg, overflow: 'hidden' }}>
      <ClickableBarChart
        data={{ labels, datasets: [{ data: values }] }}
        width={width}
        height={height}
        chartConfig={chartConfig}
        showValuesOnTopOfBars
        withInnerLines
        withHorizontalLabels
        fromZero
        yAxisLabel="$"
        yAxisSuffix=""
        style={{ borderRadius: radius.lg }}
        onDataPointClick={({ index }) => {
          if (typeof index === 'number' && onSelect) {
            const item = top[index];
            if (item) onSelect(item, index);
          }
        }}
      />
    </View>
  );
}

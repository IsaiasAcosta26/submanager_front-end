import React, { useEffect, useRef } from 'react';
import { Animated, View, ViewStyle } from 'react-native';
import { colors, radius } from './theme';

// Aceptamos porcentajes de forma tipada (por ej. '60%')
type Percent = `${number}%`;

type SkeletonLineProps = {
  width?: number | Percent;
  height?: number;
  mb?: number;
};

export function SkeletonLine({
  width = '60%' as Percent,
  height = 12,
  mb = 8,
}: SkeletonLineProps) {
  const opacity = useRef(new Animated.Value(0.3)).current;

  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(opacity, { toValue: 1, duration: 800, useNativeDriver: true }),
        Animated.timing(opacity, { toValue: 0.3, duration: 800, useNativeDriver: true }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [opacity]);

  const baseStyle: ViewStyle = {
    width,               // ahora es number | `${number}%` (TS feliz)
    height,
    marginBottom: mb,
    borderRadius: radius.md,
    backgroundColor: '#1f2937',
  };

  return <Animated.View style={[baseStyle, { opacity }]} />;
}

export function SkeletonCard() {
  return (
    <View
      style={{
        backgroundColor: colors.card,
        borderRadius: radius.lg,
        borderWidth: 1,
        borderColor: colors.border,
        padding: 16,
        marginBottom: 12,
      }}
    >
      <SkeletonLine width={'40%' as Percent} height={10} mb={14} />
      <SkeletonLine width={'80%' as Percent} />
      <SkeletonLine width={'60%' as Percent} />
      <SkeletonLine width={'70%' as Percent} />
    </View>
  );
}

export function SkeletonDashboard() {
  return (
    <View style={{ padding: 12 }}>
      <SkeletonCard />
      <SkeletonCard />
      <SkeletonCard />
      <SkeletonCard />
    </View>
  );
}

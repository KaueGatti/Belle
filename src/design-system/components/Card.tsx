import React, { type ReactNode } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useTheme } from '../ThemeProvider';

interface CardProps {
  children?: ReactNode;
  /** `highlight` usa o gradiente da marca (uso restrito: card de resumo). */
  variant?: 'default' | 'highlight';
  padding?: number;
  style?: StyleProp<ViewStyle>;
}

export default function Card({ children, variant = 'default', padding, style }: CardProps) {
  const { colors, radius, spacing, shadows, isDark, gradientBrand } = useTheme();

  const inner = (
    <View style={[styles.inner, { padding: padding ?? spacing.lg }]}>{children}</View>
  );

  if (variant === 'highlight') {
    return (
      <LinearGradient
        colors={[...gradientBrand]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={[styles.base, { borderRadius: radius.xl }, shadows.elevated, style]}
      >
        {inner}
      </LinearGradient>
    );
  }

  return (
    <View
      style={[
        styles.base,
        {
          borderRadius: radius.lg,
          backgroundColor: colors.card,
          borderColor: colors.border,
        },
        isDark ? styles.darkBorder : shadows.card,
        style,
      ]}
    >
      {inner}
    </View>
  );
}

const styles = StyleSheet.create({
  base: {
    overflow: 'hidden',
    borderWidth: 1,
  },
  darkBorder: { borderWidth: 1 },
  inner: {
    width: '100%',
  },
});

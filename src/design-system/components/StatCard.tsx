import React, { type ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useTheme } from '../ThemeProvider';

interface StatCardProps {
  label: string;
  value: string | number;
  /** Sinal/indicador opcional (nunca informar só por cor). */
  hint?: string;
  icon?: ReactNode;
  tone?: 'default' | 'success' | 'destructive' | 'accent';
  style?: object;
}

export default function StatCard({ label, value, hint, icon, tone = 'default', style }: StatCardProps) {
  const { colors, radius, spacing, typography } = useTheme();

  const toneColors = {
    default: { fg: colors.foreground, bg: colors.primarySoft },
    success: { fg: colors.success, bg: colors.successSoft },
    destructive: { fg: colors.destructive, bg: colors.destructiveSoft },
    accent: { fg: colors.accent, bg: colors.accentSoft },
  }[tone];

  return (
    <View
      style={[
        styles.wrapper,
        {
          backgroundColor: colors.card,
          borderColor: colors.border,
          borderRadius: radius.lg,
          padding: spacing.lg,
        },
        style,
      ]}
    >
      {icon ? (
        <View style={[styles.icon, { backgroundColor: toneColors.bg }]}>{icon}</View>
      ) : null}
      <Text
        style={[
          styles.label,
          { color: colors.mutedForeground, fontFamily: typography.caption.fontFamily },
        ]}
      >
        {label}
      </Text>
      <Text
        style={[
          styles.value,
          {
            color: toneColors.fg,
            fontFamily: typography.numberLg.fontFamily,
            fontSize: typography.numberLg.fontSize,
          },
        ]}
        numberOfLines={1}
        adjustsFontSizeToFit
        minimumFontScale={0.7}
      >
        {value}
      </Text>
      {hint ? (
        <Text
          style={[
            styles.hint,
            { color: colors.mutedForeground, fontFamily: typography.caption.fontFamily },
          ]}
        >
          {hint}
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    borderWidth: 1,
    flex: 1,
  },
  icon: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
  },
  label: {
    fontSize: 14,
    fontWeight: '600',
  },
  value: {
    fontWeight: '800',
    marginTop: 2,
    fontVariant: ['tabular-nums'],
  },
  hint: {
    fontSize: 13,
    fontWeight: '600',
    marginTop: 2,
  },
});

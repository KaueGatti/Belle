import React, { type ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../ThemeProvider';
import Button from './Button';

interface EmptyStateProps {
  icon?: keyof typeof Ionicons.glyphMap;
  title: string;
  subtitle?: string;
  actionLabel?: string;
  onAction?: () => void;
  action?: ReactNode;
}

export default function EmptyState({
  icon = 'sparkles-outline',
  title,
  subtitle,
  actionLabel,
  onAction,
  action,
}: EmptyStateProps) {
  const { colors, radius, spacing, typography } = useTheme();

  return (
    <View style={[styles.wrapper, { padding: spacing.xl }]}>
      <View
        style={[
          styles.iconWrap,
          { backgroundColor: colors.primarySoft, borderRadius: radius.full },
        ]}
      >
        <Ionicons name={icon} size={32} color={colors.primary} />
      </View>
      <Text
        style={[
          styles.title,
          { color: colors.foreground, fontFamily: typography.bodyStrong.fontFamily },
        ]}
      >
        {title}
      </Text>
      {subtitle ? (
        <Text
          style={[
            styles.subtitle,
            { color: colors.mutedForeground, fontFamily: typography.body.fontFamily },
          ]}
        >
          {subtitle}
        </Text>
      ) : null}
      {action ??
        (actionLabel && onAction ? (
          <Button
            title={actionLabel}
            onPress={onAction}
            size="md"
            fullWidth={false}
            style={{ marginTop: spacing.lg, paddingHorizontal: spacing.xl }}
          />
        ) : null)}
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconWrap: {
    width: 64,
    height: 64,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  title: {
    fontSize: 16,
    fontWeight: '700',
    textAlign: 'center',
  },
  subtitle: {
    fontSize: 15,
    fontWeight: '400',
    textAlign: 'center',
    marginTop: 6,
  },
});

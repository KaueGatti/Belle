import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../ThemeProvider';
import Button from './Button';

interface ErrorStateProps {
  title?: string;
  subtitle?: string;
  onRetry?: () => void;
}

export default function ErrorState({
  title = 'Algo deu errado',
  subtitle = 'Tente de novo em instantes.',
  onRetry,
}: ErrorStateProps) {
  const { colors, spacing, typography } = useTheme();

  return (
    <View style={styles.wrapper}>
      <View style={[styles.iconWrap, { backgroundColor: colors.destructiveSoft }]}>
        <Ionicons name="alert-circle-outline" size={36} color={colors.destructive} />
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
      {onRetry ? (
        <Button
          title="Tentar de novo"
          onPress={onRetry}
          size="md"
          fullWidth={false}
          style={{ marginTop: spacing.lg, paddingHorizontal: spacing.xl }}
        />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 32 },
  iconWrap: {
    width: 64,
    height: 64,
    borderRadius: 32,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: { fontSize: 16, fontWeight: '700', marginTop: 12, textAlign: 'center' },
  subtitle: { fontSize: 15, fontWeight: '400', marginTop: 6, textAlign: 'center' },
});
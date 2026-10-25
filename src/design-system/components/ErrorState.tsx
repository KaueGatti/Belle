import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, spacing } from '../tokens';
import Button from '../../components/Button';

interface ErrorStateProps {
  title?: string;
  subtitle?: string;
  onRetry?: () => void;
}

export default function ErrorState({ title = 'Algo deu errado', subtitle, onRetry }: ErrorStateProps) {
  return (
    <View style={styles.wrapper}>
      <Ionicons name="alert-circle-outline" size={40} color={colors.danger} />
      <Text style={styles.title}>{title}</Text>
      {subtitle ? <Text style={styles.subtitle}>{subtitle}</Text> : null}
      {onRetry ? <Button title="Tentar novamente" onPress={onRetry} style={{ marginTop: spacing.md }} /> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: spacing.xl },
  title: { fontSize: 17, fontWeight: '600', color: colors.textPrimary, marginTop: spacing.md, textAlign: 'center' },
  subtitle: { fontSize: 13, fontWeight: '400', color: colors.textSecondary, marginTop: spacing.sm, textAlign: 'center' },
});
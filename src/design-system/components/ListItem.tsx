import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, spacing, radius } from '../tokens';

interface ListItemProps {
  title: string;
  subtitle?: string;
  leading?: React.ReactNode;
  trailing?: React.ReactNode;
  onPress?: () => void;
  chevron?: boolean;
}

export default function ListItem({ title, subtitle, leading, trailing, onPress, chevron = true }: ListItemProps) {
  const content = (
    <View style={styles.row}>
      {leading ? <View style={styles.leading}>{leading}</View> : null}
      <View style={styles.body}>
        <Text style={styles.title} numberOfLines={1}>{title}</Text>
        {subtitle ? <Text style={styles.subtitle} numberOfLines={2}>{subtitle}</Text> : null}
      </View>
      {trailing ? <View style={styles.trailing}>{trailing}</View> : null}
      {chevron && onPress ? <Ionicons name="chevron-forward" size={18} color={colors.textSecondary} /> : null}
    </View>
  );

  if (onPress) {
    return (
      <TouchableOpacity style={styles.container} activeOpacity={0.7} onPress={onPress}>
        {content}
      </TouchableOpacity>
    );
  }
  return <View style={styles.container}>{content}</View>;
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
    marginBottom: spacing.sm,
    minHeight: 44,
  },
  row: { flexDirection: 'row', alignItems: 'center' },
  leading: { marginRight: spacing.sm },
  body: { flex: 1 },
  title: { fontSize: 15, fontWeight: '700', color: colors.textPrimary },
  subtitle: { fontSize: 13, fontWeight: '400', color: colors.textSecondary, marginTop: 2 },
  trailing: { marginLeft: spacing.sm, alignItems: 'flex-end' },
});
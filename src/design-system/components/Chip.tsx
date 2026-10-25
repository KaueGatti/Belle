import React, { type ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../ThemeProvider';

interface ChipProps {
  label: string;
  selected?: boolean;
  onPress?: () => void;
  icon?: ReactNode;
  accessibilityLabel?: string;
}

export default function Chip({ label, selected = false, onPress, icon, accessibilityLabel }: ChipProps) {
  const { colors, radius, spacing, typography } = useTheme();

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
      accessibilityState={{ selected }}
      onPress={onPress}
      style={({ pressed }) => [
        styles.chip,
        {
          minHeight: 40,
          borderRadius: radius.full,
          paddingHorizontal: spacing.lg,
          backgroundColor: selected ? colors.primarySoft : colors.muted,
          borderColor: selected ? colors.primary : colors.border,
          opacity: pressed ? 0.8 : 1,
        },
      ]}
    >
      <View style={styles.content}>
        {icon ? <View style={styles.icon}>{icon}</View> : null}
        {selected ? (
          <Ionicons name="checkmark" size={16} color={colors.primaryText} style={styles.icon} />
        ) : null}
        <Text
          style={[
            styles.text,
            {
              color: selected ? colors.primaryText : colors.mutedForeground,
              fontFamily: typography.caption.fontFamily,
              fontWeight: selected ? '700' : '600',
            },
          ]}
        >
          {label}
        </Text>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  chip: {
    borderWidth: 1,
    justifyContent: 'center',
  },
  content: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  icon: { marginRight: 6 },
  text: {
    fontSize: 14,
  },
});

import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useTheme } from '../ThemeProvider';

interface SectionHeaderProps {
  title: string;
  actionLabel?: string;
  onAction?: () => void;
}

export default function SectionHeader({ title, actionLabel, onAction }: SectionHeaderProps) {
  const { colors, spacing, typography } = useTheme();

  return (
    <View style={[styles.wrapper, { marginBottom: spacing.md }]}>
      <Text
        style={[
          styles.title,
          { color: colors.foreground, fontFamily: typography.subtitle.fontFamily },
        ]}
      >
        {title}
      </Text>
      {actionLabel && onAction ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={actionLabel}
          onPress={onAction}
          style={({ pressed }) => [styles.action, { opacity: pressed ? 0.6 : 1 }]}
        >
          <Text
            style={[
              styles.actionText,
              { color: colors.primaryText, fontFamily: typography.caption.fontFamily },
            ]}
          >
            {actionLabel}
          </Text>
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  title: {
    fontSize: 18,
    fontWeight: '700',
    flexShrink: 1,
  },
  action: {
    minHeight: 48,
    justifyContent: 'center',
    paddingLeft: 12,
  },
  actionText: {
    fontSize: 14,
    fontWeight: '700',
  },
});

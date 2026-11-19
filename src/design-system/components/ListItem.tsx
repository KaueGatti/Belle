import React, { type ReactNode } from 'react';
import { View, Text, Pressable, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../ThemeProvider';

interface ListItemProps {
  title: string;
  subtitle?: string;
  leading?: ReactNode;
  trailing?: ReactNode;
  onPress?: () => void;
  chevron?: boolean;
}

export default function ListItem({
  title,
  subtitle,
  leading,
  trailing,
  onPress,
  chevron = true,
}: ListItemProps) {
  const { colors, spacing, radius, typography } = useTheme();

  const content = (
    <View style={styles.row}>
      {leading ? <View style={styles.leading}>{leading}</View> : null}
      <View style={styles.body}>
        <Text
          numberOfLines={1}
          style={[
            styles.title,
            { color: colors.foreground, fontFamily: typography.bodyStrong.fontFamily },
          ]}
        >
          {title}
        </Text>
        {subtitle ? (
          <Text
            numberOfLines={2}
            style={[
              styles.subtitle,
              { color: colors.mutedForeground, fontFamily: typography.caption.fontFamily },
            ]}
          >
            {subtitle}
          </Text>
        ) : null}
      </View>
      {trailing ? <View style={styles.trailing}>{trailing}</View> : null}
      {chevron && onPress ? (
        <Ionicons name="chevron-forward" size={18} color={colors.mutedForeground} />
      ) : null}
    </View>
  );

  const containerStyle = {
    backgroundColor: colors.card,
    borderRadius: radius.lg,
    borderColor: colors.border,
  };

  if (onPress) {
    return (
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={title}
        onPress={onPress}
        style={({ pressed }) => [
          styles.container,
          containerStyle,
          pressed && { backgroundColor: colors.muted },
        ]}
      >
        {content}
      </Pressable>
    );
  }
  return <View style={[styles.container, containerStyle]}>{content}</View>;
}

const styles = StyleSheet.create({
  container: {
    borderWidth: 1,
    padding: 16,
    marginBottom: 12,
    minHeight: 56,
    justifyContent: 'center',
  },
  row: { flexDirection: 'row', alignItems: 'center' },
  leading: { marginRight: 8 },
  body: { flex: 1 },
  title: { fontSize: 16, fontWeight: '700' },
  subtitle: { fontSize: 14, fontWeight: '600', marginTop: 2 },
  trailing: { marginLeft: 8, alignItems: 'flex-end' },
});
import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../design-system/ThemeProvider';

export default function EmptyState({ icon = 'sparkles-outline', title, subtitle }) {
  const { colors, radius, spacing, typography } = useTheme();
  return (
    <View style={[styles.wrapper, { padding: spacing.xl, marginTop: spacing.xl }]}>
      <LinearGradient
        colors={[colors.primarySoft, colors.muted]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={[styles.iconWrap, { borderColor: colors.border, borderRadius: radius.full }]}
      >
        <Ionicons name={icon} size={32} color={colors.primaryText} />
      </LinearGradient>
      <Text style={[styles.title, { color: colors.foreground, fontFamily: typography.bodyStrong.fontFamily }]}>{title}</Text>
      {subtitle ? <Text style={[styles.subtitle, { color: colors.mutedForeground, fontFamily: typography.body.fontFamily }]}>{subtitle}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: { alignItems: 'center', justifyContent: 'center' },
  iconWrap: { width: 64, height: 64, borderWidth: 1, alignItems: 'center', justifyContent: 'center', marginBottom: 12 },
  title: { fontSize: 16, fontWeight: '700', textAlign: 'center' },
  subtitle: { fontSize: 15, textAlign: 'center', marginTop: 6, paddingHorizontal: 16 },
});

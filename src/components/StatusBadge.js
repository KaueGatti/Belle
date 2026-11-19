import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { useTheme } from '../design-system/ThemeProvider';

export default function StatusBadge({ status, label }) {
  const { colors, radius, typography } = useTheme();
  const map = {
    pendente: { bg: colors.warningSoft, fg: colors.warning, label: 'Pendente' },
    quitado: { bg: colors.successSoft, fg: colors.success, label: 'Quitado' },
    atrasado: { bg: colors.destructiveSoft, fg: colors.destructive, label: 'Atrasado' },
    agendado: { bg: colors.infoSoft, fg: colors.info, label: 'Agendado' },
    concluido: { bg: colors.successSoft, fg: colors.success, label: 'Concluído' },
    cancelado: { bg: colors.destructiveSoft, fg: colors.destructive, label: 'Cancelado' },
  };
  const cfg = map[status] || { bg: colors.muted, fg: colors.mutedForeground, label: status };
  return (
    <View style={[styles.badge, { backgroundColor: cfg.bg, borderRadius: radius.full }]}>
      <Text style={[styles.text, { color: cfg.fg, fontFamily: typography.micro.fontFamily }]}>{label || cfg.label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    alignSelf: 'flex-start',
  },
  text: { fontSize: 12, fontWeight: '700' },
});

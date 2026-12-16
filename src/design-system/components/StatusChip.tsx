import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../ThemeProvider';

type Tone = 'warning' | 'success' | 'destructive' | 'info' | 'neutral';

const MAP: Record<string, { tone: Tone; label: string; icon: keyof typeof Ionicons.glyphMap }> = {
  pendente: { tone: 'warning', label: 'Pendente', icon: 'time-outline' },
  quitado: { tone: 'success', label: 'Quitado', icon: 'checkmark-circle-outline' },
  atrasado: { tone: 'destructive', label: 'Atrasado', icon: 'alert-circle-outline' },
  agendado: { tone: 'info', label: 'Agendado', icon: 'calendar-outline' },
  concluido: { tone: 'success', label: 'Concluído', icon: 'checkmark-circle-outline' },
  cancelado: { tone: 'destructive', label: 'Cancelado', icon: 'close-circle-outline' },
  faltou: { tone: 'destructive', label: 'Faltou', icon: 'person-remove-outline' },
};

interface StatusChipProps {
  status: string;
  label?: string;
}

export default function StatusChip({ status, label }: StatusChipProps) {
  const { colors, radius, typography } = useTheme();
  const cfg = MAP[status] ?? {
    tone: 'neutral' as Tone,
    label: status,
    icon: 'ellipse-outline' as keyof typeof Ionicons.glyphMap,
  };

  const tone = {
    warning: { bg: colors.warningSoft, fg: colors.warning },
    success: { bg: colors.successSoft, fg: colors.success },
    destructive: { bg: colors.destructiveSoft, fg: colors.destructive },
    info: { bg: colors.infoSoft, fg: colors.info },
    neutral: { bg: colors.muted, fg: colors.mutedForeground },
  }[cfg.tone];

  return (
    <View style={[styles.badge, { backgroundColor: tone.bg, borderRadius: radius.full }]}>
      <Ionicons name={cfg.icon} size={12} color={tone.fg} style={styles.icon} />
      <Text
        style={[
          styles.text,
          { color: tone.fg, fontFamily: typography.micro.fontFamily },
        ]}
      >
        {label || cfg.label}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    alignSelf: 'flex-start',
    minHeight: 24,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  icon: { marginRight: 4 },
  text: { fontSize: 12, fontWeight: '700' },
});
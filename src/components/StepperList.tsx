import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import QtyStepper from './QtyStepper';
import { useTheme } from '../design-system/ThemeProvider';
import { formatCurrency } from '../utils/format';

export interface StepperListOption {
  value: string;
  label: string;
  subtitle?: string;
  price?: number;
  qtd: number;
  maxQtd?: number;
  disabled?: boolean;
  disabledReason?: string;
  icon?: keyof typeof Ionicons.glyphMap;
}

interface StepperListProps {
  options: StepperListOption[];
  onIncrement: (value: string) => void;
  onDecrement: (value: string) => void;
  emptyMessage?: string;
}

// Lista de itens com stepper de quantidade (serviços, produtos, pacotes).
export default function StepperList({ options, onIncrement, onDecrement, emptyMessage = 'Nenhum item disponível' }: StepperListProps) {
  const { colors, radius, spacing, typography } = useTheme();
  if (options.length === 0) {
    return <Text style={[styles.empty, { color: colors.mutedForeground }]}>{emptyMessage}</Text>;
  }
  return (
    <View style={styles.list}>
      {options.map((opt) => {
        const disabled = Boolean(opt.disabled);
        const atMax = !disabled && opt.qtd >= (opt.maxQtd ?? 99);
        return (
          <View key={opt.value} style={[styles.row, { backgroundColor: colors.card, borderColor: colors.border, borderRadius: radius.md, padding: spacing.sm }, opt.qtd > 0 && { backgroundColor: colors.primarySoft, borderColor: colors.primary }, disabled && styles.rowDisabled]}>
            <View style={styles.iconWrap}>
              <Ionicons name={opt.icon || 'checkmark-circle-outline'} size={18} color={opt.qtd > 0 ? colors.primaryText : colors.mutedForeground} />
            </View>
            <View style={styles.info}>
              <Text style={[styles.label, { color: colors.foreground, fontFamily: typography.bodyStrong.fontFamily }]}>{opt.label}</Text>
              {opt.subtitle ? <Text style={[styles.subtitle, { color: colors.mutedForeground }]}>{opt.subtitle}</Text> : null}
              {disabled && opt.disabledReason ? <Text style={[styles.disabledText, { color: colors.destructive }]}>{opt.disabledReason}</Text> : null}
            </View>
            <View style={styles.right}>
              {opt.price ? <Text style={[styles.price, { color: colors.primaryText }]}>{formatCurrency(opt.price)}</Text> : null}
              <QtyStepper
                value={opt.qtd}
                onChange={(v) => {
                  if (v > opt.qtd) onIncrement(opt.value);
                  else onDecrement(opt.value);
                }}
                min={0}
                max={opt.maxQtd ?? 99}
              />
            </View>
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  list: { gap: 8 },
  empty: { fontSize: 13, textAlign: 'center', paddingVertical: 12 },
  row: { flexDirection: 'row', alignItems: 'center', borderWidth: 1 },
  rowDisabled: { opacity: 0.55 },
  iconWrap: { width: 30, alignItems: 'center' },
  info: { flex: 1, marginHorizontal: 8 },
  label: { fontSize: 14, fontWeight: '600' },
  subtitle: { fontSize: 12, marginTop: 1 },
  disabledText: { fontSize: 11, marginTop: 1 },
  right: { alignItems: 'flex-end' },
  price: { fontSize: 13, fontWeight: '700', marginBottom: 2 },
});
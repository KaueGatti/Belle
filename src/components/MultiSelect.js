import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../design-system/ThemeProvider';
import { formatCurrency } from '../utils/format';

/**
 * @typedef {{ label: string; value: string; price?: number; subtitle?: string; disabled?: boolean }} MultiSelectOption
 *
 * @param {{
 *   options: MultiSelectOption[];
 *   selected?: string[];
 *   onToggle: (value: string) => void;
 *   emptyMessage?: string;
 * }} props
 */
// options: [{ label, value, price?, subtitle?, disabled? }] - seleção múltipla via checkboxes
export default function MultiSelect({ options, selected = [], onToggle, emptyMessage }) {
  const { colors, radius, spacing, typography } = useTheme();
  if (options.length === 0) {
    return emptyMessage ? <Text style={[styles.empty, { color: colors.mutedForeground }]}>{emptyMessage}</Text> : null;
  }

  return (
    <View>
      {options.map((opt) => {
        const ativo = selected.includes(opt.value);
        const desabilitado = opt.disabled;
        return (
          <TouchableOpacity
            key={String(opt.value)}
            accessibilityRole="checkbox"
            accessibilityState={{ checked: ativo, disabled: Boolean(desabilitado) }}
            style={[styles.option, { backgroundColor: colors.card, borderColor: colors.border, borderRadius: radius.md, padding: spacing.md }, ativo && { backgroundColor: colors.primarySoft, borderColor: colors.primary }, desabilitado && styles.optionDesabilitada]}
            onPress={() => {
              if (!desabilitado) onToggle(opt.value);
            }}
            activeOpacity={0.7}
          >
            <View style={[styles.check, { borderColor: colors.border, backgroundColor: colors.card }, ativo && { backgroundColor: colors.primary, borderColor: colors.primary }]}>
              {ativo ? <Ionicons name="checkmark" size={16} color={colors.primaryForeground} /> : null}
            </View>
            <View style={{ flex: 1, marginLeft: spacing.sm }}>
              <Text style={[styles.label, { color: colors.foreground, fontFamily: typography.bodyStrong.fontFamily }]}>{opt.label}</Text>
              {opt.subtitle ? <Text style={[styles.subtitle, { color: colors.mutedForeground }]}>{opt.subtitle}</Text> : null}
            </View>
            {opt.price != null ? <Text style={[styles.price, { color: colors.primaryText }]}>{formatCurrency(opt.price)}</Text> : null}
          </TouchableOpacity>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  empty: { fontSize: 13, paddingVertical: 8 },
  option: { flexDirection: 'row', alignItems: 'center', borderWidth: 1, marginBottom: 8 },
  optionDesabilitada: { opacity: 0.45 },
  check: { width: 24, height: 24, borderRadius: 12, borderWidth: 1.5, alignItems: 'center', justifyContent: 'center' },
  label: { fontSize: 15, fontWeight: '700' },
  subtitle: { fontSize: 12, marginTop: 2 },
  price: { fontSize: 14, fontWeight: '700' },
});

import React, { useState } from 'react';
import { View, Text, TouchableOpacity, Modal, StyleSheet, Pressable, ScrollView } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import MultiSelect from './MultiSelect';
import { useTheme } from '../design-system/ThemeProvider';

// Select que abre um modal com checkboxes para seleção múltipla.
// options: [{ label, value, price? }] | selected: [] | onToggle(id)
/**
 * @typedef {{ label: string; value: string; price?: number; subtitle?: string; disabled?: boolean }} MultiSelectOpt
 *
 * @param {{
 *   label?: string;
 *   options: MultiSelectOpt[];
 *   selected?: string[];
 *   onToggle: (value: string) => void;
 *   placeholder?: string;
 *   required?: boolean;
 *   emptyMessage?: string;
 * }} props
 */
export default function MultiSelectField({
  label,
  options,
  selected = [],
  onToggle,
  placeholder = 'Selecionar',
  required = false,
  emptyMessage = 'Nenhuma opção disponível',
}) {
  const { colors, radius, spacing, typography } = useTheme();
  const [open, setOpen] = useState(false);
  const selecionados = options.filter((o) => selected.includes(o.value));
  const resumo = selecionados.map((o) => o.label).join(', ');

  return (
    <View style={{ marginBottom: spacing.md }}>
      {label ? (
        <Text style={[styles.label, { color: colors.mutedForeground, fontFamily: typography.caption.fontFamily }]}>
          {label}
          {required ? <Text style={{ color: colors.destructive }}> *</Text> : null}
        </Text>
      ) : null}
      <TouchableOpacity
        accessibilityRole="button"
        style={[styles.field, { backgroundColor: colors.card, borderColor: colors.border, borderRadius: radius.md, paddingHorizontal: spacing.lg }]}
        onPress={() => setOpen(true)}
        activeOpacity={0.75}
      >
        <Text
          style={[styles.fieldText, { color: selecionados.length === 0 ? colors.mutedForeground : colors.foreground, fontFamily: typography.body.fontFamily }]}
          numberOfLines={2}
        >
          {resumo || placeholder}
        </Text>
        <Ionicons name="chevron-down" size={18} color={colors.mutedForeground} />
      </TouchableOpacity>

      <Modal visible={open} transparent animationType="fade" onRequestClose={() => setOpen(false)}>
        <Pressable style={[styles.backdrop, { backgroundColor: 'rgba(15,11,26,0.55)' }]} onPress={() => setOpen(false)}>
          <Pressable style={[styles.sheet, { backgroundColor: colors.card, borderTopLeftRadius: radius.lg, borderTopRightRadius: radius.lg, padding: spacing.lg, paddingBottom: spacing.xl }]} onPress={() => {}}>
            <Text style={[styles.sheetTitle, { color: colors.foreground, fontFamily: typography.bodyStrong.fontFamily }]}>{label || 'Selecione'}</Text>
            <ScrollView style={{ maxHeight: 340 }}>
              <MultiSelect options={options} selected={selected} onToggle={onToggle} emptyMessage={emptyMessage} />
            </ScrollView>
            <TouchableOpacity style={styles.cancelBtn} onPress={() => setOpen(false)}>
              <Text style={[styles.cancelText, { color: colors.mutedForeground, fontFamily: typography.caption.fontFamily }]}>Concluir</Text>
            </TouchableOpacity>
          </Pressable>
        </Pressable>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  label: { fontSize: 14, fontWeight: '600', marginBottom: 6 },
  field: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', borderWidth: 1, paddingVertical: 13 },
  fieldText: { fontSize: 16, flex: 1, marginRight: 8 },
  backdrop: { flex: 1, justifyContent: 'flex-end' },
  sheet: {},
  sheetTitle: { fontSize: 16, fontWeight: '700', marginBottom: 8 },
  cancelBtn: { alignItems: 'center', paddingTop: 12 },
  cancelText: { fontWeight: '600' },
});

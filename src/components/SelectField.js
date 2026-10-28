import React, { useState } from 'react';
import { View, Text, TouchableOpacity, Modal, FlatList, StyleSheet, Pressable } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../design-system/ThemeProvider';

// options: [{ label, value }]
export default function SelectField({
  label,
  value,
  options,
  onSelect,
  placeholder = 'Selecionar',
  required = false,
  emptyMessage = 'Nenhuma opção disponível',
}) {
  const { colors, radius, spacing, typography } = useTheme();
  const [open, setOpen] = useState(false);
  const selected = options.find((o) => o.value === value);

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
        <Text style={[styles.fieldText, { color: selected ? colors.foreground : colors.mutedForeground, fontFamily: typography.body.fontFamily }]} numberOfLines={1}>
          {selected ? selected.label : placeholder}
        </Text>
        <Ionicons name="chevron-down" size={18} color={colors.mutedForeground} />
      </TouchableOpacity>

      <Modal visible={open} transparent animationType="fade" onRequestClose={() => setOpen(false)}>
        <Pressable style={[styles.backdrop, { backgroundColor: 'rgba(15,11,26,0.55)' }]} onPress={() => setOpen(false)}>
          <Pressable style={[styles.sheet, { backgroundColor: colors.card, borderTopLeftRadius: radius.lg, borderTopRightRadius: radius.lg, padding: spacing.lg, paddingBottom: spacing.xl }]} onPress={() => {}}>
            <Text style={[styles.sheetTitle, { color: colors.foreground, fontFamily: typography.bodyStrong.fontFamily }]}>{label || 'Selecione'}</Text>
            {options.length === 0 ? (
              <Text style={[styles.emptyText, { color: colors.mutedForeground }]}>{emptyMessage}</Text>
            ) : (
              <FlatList
                data={options}
                keyExtractor={(item) => String(item.value)}
                style={{ maxHeight: 340 }}
                renderItem={({ item }) => (
                  <TouchableOpacity
                    style={[styles.option, { borderBottomColor: colors.border }]}
                    onPress={() => {
                      onSelect(item.value);
                      setOpen(false);
                    }}
                  >
                    <Text
                      style={[
                        styles.optionText,
                        { color: item.value === value ? colors.primaryText : colors.foreground, fontFamily: typography.body.fontFamily },
                        item.value === value && { fontWeight: '700' },
                      ]}
                    >
                      {item.label}
                    </Text>
                    {item.value === value ? (
                      <Ionicons name="checkmark" size={18} color={colors.primaryText} />
                    ) : null}
                  </TouchableOpacity>
                )}
              />
            )}
            <TouchableOpacity style={styles.cancelBtn} onPress={() => setOpen(false)}>
              <Text style={[styles.cancelText, { color: colors.mutedForeground, fontFamily: typography.caption.fontFamily }]}>Cancelar</Text>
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
  option: { paddingVertical: 14, borderBottomWidth: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  optionText: { fontSize: 15 },
  emptyText: { paddingVertical: 12 },
  cancelBtn: { alignItems: 'center', paddingTop: 12 },
  cancelText: { fontWeight: '600' },
});

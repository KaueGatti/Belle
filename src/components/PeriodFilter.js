import React, { useState, useEffect } from 'react';
import { View, Text, ScrollView, TouchableOpacity, StyleSheet } from 'react-native';
import DateField from './DateField';
import { useTheme } from '../design-system/ThemeProvider';
import { periodRange, todayISO } from '../utils/format';

// value: null (todos) ou { key, start, end }. onChange recebe o mesmo formato.
const OPTIONS = [
  { key: null, label: 'Todos' },
  { key: 'hoje', label: 'Hoje' },
  { key: 'ontem', label: 'Ontem' },
  { key: 'amanha', label: 'Amanhã' },
  { key: 'semana', label: 'Essa Semana' },
  { key: 'mes', label: 'Esse Mês' },
  { key: 'custom', label: 'Período' },
];

export default function PeriodFilter({ value, onChange }) {
  const { colors, spacing, radius, typography } = useTheme();
  const key = value?.key ?? null;
  const [customStart, setCustomStart] = useState(value?.start || todayISO());
  const [customEnd, setCustomEnd] = useState(value?.end || todayISO());

  useEffect(() => {
    if (value?.key === 'custom') {
      if (value.start) setCustomStart(value.start);
      if (value.end) setCustomEnd(value.end);
    }
  }, [value]);

  function select(optKey) {
    if (optKey === null) {
      onChange(null);
      return;
    }
    const range = periodRange(optKey, customStart, customEnd);
    onChange({ key: optKey, start: range.start, end: range.end });
  }

  function touchCustom(s, e) {
    setCustomStart(s);
    setCustomEnd(e);
    onChange({ key: 'custom', start: s, end: e });
  }

  return (
    <View>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={[styles.chips, { gap: spacing.sm, paddingRight: spacing.lg }]}
      >
        {OPTIONS.map((opt) => {
          const active = opt.key === key;
          return (
            <TouchableOpacity
              key={String(opt.key)}
              onPress={() => select(opt.key)}
              activeOpacity={0.8}
              accessibilityRole="button"
              accessibilityState={{ selected: active }}
              style={[styles.chip, { backgroundColor: colors.muted, borderRadius: radius.full }, active && { backgroundColor: colors.primary }]}
            >
              <Text style={[styles.chipText, { color: active ? colors.primaryForeground : colors.mutedForeground, fontFamily: typography.micro.fontFamily }]}>{opt.label}</Text>
            </TouchableOpacity>
          );
        })}
      </ScrollView>
      {key === 'custom' ? (
        <View style={styles.dateRow}>
          <View style={{ flex: 1, marginRight: spacing.sm }}>
            <DateField label="De" value={customStart} onChange={(d) => touchCustom(d, customEnd)} />
          </View>
          <View style={{ flex: 1 }}>
            <DateField label="Até" value={customEnd} onChange={(d) => touchCustom(customStart, d)} />
          </View>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  chips: { alignItems: 'center' },
  chip: { paddingHorizontal: 12, paddingVertical: 7 },
  chipText: { fontSize: 12, fontWeight: '600' },
  dateRow: { flexDirection: 'row', marginTop: 8 },
});
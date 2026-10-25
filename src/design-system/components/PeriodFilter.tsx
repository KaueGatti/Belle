import React, { useEffect, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useTheme } from '../ThemeProvider';
import { periodRange, todayISO } from '../../utils/format';
import Chip from './Chip';
import DateField from './DateField';

/**
 * Seletor de período em chips.
 * value: null (todos) ou { key, start, end }. onChange recebe o mesmo formato.
 */
const OPTIONS: { key: string | null; label: string }[] = [
  { key: null, label: 'Todos' },
  { key: 'hoje', label: 'Hoje' },
  { key: 'ontem', label: 'Ontem' },
  { key: 'amanha', label: 'Amanhã' },
  { key: 'semana', label: 'Essa semana' },
  { key: 'mes', label: 'Esse mês' },
  { key: 'custom', label: 'Período' },
];

interface PeriodFilterProps {
  value: { key: string; start: string; end: string } | null;
  onChange: (value: { key: string; start: string; end: string } | null) => void;
}

export default function PeriodFilter({ value, onChange }: PeriodFilterProps) {
  const { spacing } = useTheme();
  const key = value?.key ?? null;
  const [customStart, setCustomStart] = useState(value?.start || todayISO());
  const [customEnd, setCustomEnd] = useState(value?.end || todayISO());

  useEffect(() => {
    if (value?.key === 'custom') {
      if (value.start) setCustomStart(value.start);
      if (value.end) setCustomEnd(value.end);
    }
  }, [value]);

  function select(optKey: string | null) {
    if (optKey === null) {
      onChange(null);
      return;
    }
    const range = periodRange(optKey as Parameters<typeof periodRange>[0], customStart, customEnd);
    if (range) onChange({ key: optKey, start: range.start, end: range.end });
  }

  function touchCustom(s: string, e: string) {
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
        {OPTIONS.map((opt) => (
          <Chip
            key={String(opt.key)}
            label={opt.label}
            selected={opt.key === key}
            onPress={() => select(opt.key)}
          />
        ))}
      </ScrollView>
      {key === 'custom' ? (
        <View style={styles.dateRow}>
          <View style={styles.dateCol}>
            <DateField label="De" value={customStart} onChange={(d) => touchCustom(d, customEnd)} />
          </View>
          <View style={styles.dateCol}>
            <DateField label="Até" value={customEnd} onChange={(d) => touchCustom(customStart, d)} />
          </View>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  chips: { alignItems: 'center' },
  dateRow: { flexDirection: 'row' },
  dateCol: { flex: 1, marginRight: 8 },
});

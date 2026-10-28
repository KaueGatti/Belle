import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { useTheme } from '../design-system/ThemeProvider';

interface SegmentedControlProps<T extends string> {
  options: { label: string; value: T }[];
  value: T;
  onChange: (value: T) => void;
}

export default function SegmentedControl<T extends string>({
  options,
  value,
  onChange,
}: SegmentedControlProps<T>) {
  const { colors, radius, typography } = useTheme();
  return (
    <View style={[styles.wrapper, { backgroundColor: colors.muted, borderRadius: radius.md }]}>
      {options.map((opt) => {
        const active = opt.value === value;
        return (
          <TouchableOpacity
            key={String(opt.value)}
            accessibilityRole="tab"
            accessibilityState={{ selected: active }}
            style={[styles.segment, active && { backgroundColor: colors.card, borderRadius: radius.sm }]}
            onPress={() => onChange(opt.value)}
            activeOpacity={0.8}
          >
            <Text style={[styles.text, { color: active ? colors.primaryText : colors.mutedForeground, fontFamily: typography.caption.fontFamily }, active && { fontWeight: '700' }]}>{opt.label}</Text>
          </TouchableOpacity>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: { flexDirection: 'row', padding: 4 },
  segment: { flex: 1, paddingVertical: 9, alignItems: 'center' },
  text: { fontSize: 14, fontWeight: '600' },
});
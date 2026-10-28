import React, { useState } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Platform } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import DateTimePicker, { type DateTimePickerEvent } from '@react-native-community/datetimepicker';
import { useTheme } from '../design-system/ThemeProvider';
import { timeToString } from '../utils/format';

interface TimeFieldProps {
  label?: string;
  value?: string;
  onChange: (hora: string) => void;
  required?: boolean;
}

// value: string 'HH:mm'
export default function TimeField({ label, value, onChange, required = false }: TimeFieldProps) {
  const { colors, radius, spacing, typography } = useTheme();
  const [show, setShow] = useState(false);

  function toDate() {
    const d = new Date();
    if (value) {
      const [h, m] = value.split(':').map(Number);
      d.setHours(h || 0, m || 0, 0, 0);
    }
    return d;
  }

  function handleChange(event: DateTimePickerEvent, selectedDate?: Date) {
    setShow(Platform.OS === 'ios');
    if (event.type === 'dismissed') {
      setShow(false);
      return;
    }
    if (selectedDate) {
      onChange(timeToString(selectedDate));
    }
    if (Platform.OS === 'android') setShow(false);
  }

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
        onPress={() => setShow(true)}
        activeOpacity={0.75}
      >
        <Text style={[styles.fieldText, { color: colors.foreground, fontFamily: typography.body.fontFamily }]}>{value || 'Selecionar horário'}</Text>
        <Ionicons name="time-outline" size={18} color={colors.mutedForeground} />
      </TouchableOpacity>
      {show && (
        <DateTimePicker value={toDate()} mode="time" is24Hour display="default" onChange={handleChange} />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  label: { fontSize: 14, fontWeight: '600', marginBottom: 6 },
  field: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderWidth: 1,
    paddingVertical: 13,
  },
  fieldText: { fontSize: 16 },
});
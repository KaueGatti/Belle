import React, { useState } from 'react';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import DateTimePicker, { type DateTimePickerEvent } from '@react-native-community/datetimepicker';
import { useTheme } from '../ThemeProvider';
import { formatDateBR, dateToISO, isoToDate } from '../../utils/format';

interface DateFieldProps {
  label?: string;
  /** Data no formato ISO 'YYYY-MM-DD'. */
  value?: string;
  onChange: (iso: string) => void;
  required?: boolean;
}

export default function DateField({ label, value, onChange, required = false }: DateFieldProps) {
  const { colors, radius, spacing, typography } = useTheme();
  const [show, setShow] = useState(false);

  function handleChange(event: DateTimePickerEvent, selectedDate?: Date) {
    setShow(Platform.OS === 'ios');
    if (event.type === 'dismissed') {
      setShow(false);
      return;
    }
    if (selectedDate) {
      onChange(dateToISO(selectedDate));
    }
    if (Platform.OS === 'android') setShow(false);
  }

  return (
    <View style={{ marginBottom: spacing.md }}>
      {label ? (
        <Text
          style={[
            styles.label,
            { color: colors.mutedForeground, fontFamily: typography.caption.fontFamily },
          ]}
        >
          {label}
          {required ? <Text style={{ color: colors.destructive }}> *</Text> : null}
        </Text>
      ) : null}
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={label ? `${label}: ${value ? formatDateBR(value) : 'não definida'}` : 'Selecionar data'}
        onPress={() => setShow(true)}
        style={({ pressed }) => [
          styles.field,
          {
            backgroundColor: pressed ? colors.muted : colors.muted,
            borderColor: colors.border,
            borderRadius: radius.md,
          },
        ]}
      >
        <Text
          style={[
            styles.fieldText,
            { color: colors.foreground, fontFamily: typography.body.fontFamily },
          ]}
        >
          {value ? formatDateBR(value) : 'Selecionar data'}
        </Text>
        <Ionicons name="calendar-outline" size={20} color={colors.mutedForeground} />
      </Pressable>
      {show ? (
        <DateTimePicker
          value={value ? isoToDate(value) : new Date()}
          mode="date"
          display={Platform.OS === 'ios' ? 'inline' : 'default'}
          onChange={handleChange}
        />
      ) : null}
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
    paddingHorizontal: 16,
    minHeight: 56,
  },
  fieldText: { fontSize: 16, fontWeight: '400' },
});

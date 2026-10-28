import React from 'react';
import { View, Text, TextInput, StyleSheet, type KeyboardTypeOptions, type StyleProp, type ViewStyle } from 'react-native';
import { useTheme } from '../design-system/ThemeProvider';

interface InputProps {
  label?: string;
  value: string;
  onChangeText: (text: string) => void;
  placeholder?: string;
  error?: string;
  multiline?: boolean;
  keyboardType?: KeyboardTypeOptions;
  required?: boolean;
  editable?: boolean;
  style?: StyleProp<ViewStyle>;
}

export default function Input({
  label,
  value,
  onChangeText,
  placeholder,
  error,
  multiline = false,
  keyboardType = 'default',
  required = false,
  editable = true,
  style,
}: InputProps) {
  const { colors, radius, spacing, typography } = useTheme();

  return (
    <View style={[styles.wrapper, style]}>
      {label ? (
        <Text style={[styles.label, { color: colors.mutedForeground, fontFamily: typography.caption.fontFamily }]}>
          {label}
          {required ? <Text style={{ color: colors.destructive }}> *</Text> : null}
        </Text>
      ) : null}
      <TextInput
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={colors.mutedForeground}
        multiline={multiline}
        keyboardType={keyboardType}
        editable={editable}
        style={[
          styles.input,
          {
            backgroundColor: editable ? colors.card : colors.muted,
            borderColor: error ? colors.destructive : colors.border,
            borderRadius: radius.md,
            paddingHorizontal: spacing.lg,
            color: colors.foreground,
            fontFamily: typography.body.fontFamily,
          },
          multiline && { height: 90, textAlignVertical: 'top', paddingTop: spacing.md },
          error && { borderColor: colors.destructive },
          !editable && { backgroundColor: colors.muted },
        ]}
      />
      {error ? <Text style={[styles.error, { color: colors.destructive }]}>{error}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: { marginBottom: 12 },
  label: { fontSize: 14, fontWeight: '600', marginBottom: 6 },
  input: {
    borderWidth: 1,
    paddingVertical: 12,
    fontSize: 16,
  },
  error: { fontSize: 12, marginTop: 4 },
});
import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import MultiSelectField from './MultiSelectField';
import StepperList, { type StepperListOption } from './StepperList';
import { useTheme } from '../design-system/ThemeProvider';

interface CheckboxStepperProps {
  label?: string;
  placeholder?: string;
  options: StepperListOption[];
  onToggle: (value: string) => void;
  onIncrement: (value: string) => void;
  onDecrement: (value: string) => void;
  emptyMessage?: string;
  selectHint?: string;
}

// Select multivalor (combobox) para escolher itens + stepper de quantidade nos selecionados.
// Evita listar todos os itens com qtd 0 de uma vez.
export default function CheckboxStepper({
  label,
  placeholder = 'Selecionar',
  options,
  onToggle,
  onIncrement,
  onDecrement,
  emptyMessage = 'Nenhum item disponível',
  selectHint = 'Selecione os itens e defina a quantidade abaixo',
}: CheckboxStepperProps) {
  const { colors, spacing, typography } = useTheme();
  if (options.length === 0) {
    return <Text style={[styles.empty, { color: colors.mutedForeground }]}>{emptyMessage}</Text>;
  }
  const selecionados = options.filter((o) => Number(o.qtd) > 0);
  return (
    <View>
      <MultiSelectField
        label={label}
        options={options}
        selected={selecionados.map((o) => o.value)}
        onToggle={onToggle}
        placeholder={placeholder}
        emptyMessage={emptyMessage}
      />
      {selecionados.length > 0 ? (
        <View style={styles.stepWrap}>
          <Text style={[styles.stepTitle, { color: colors.mutedForeground, fontFamily: typography.caption.fontFamily }]}>Quantidade</Text>
          <StepperList
            options={selecionados}
            onIncrement={onIncrement}
            onDecrement={onDecrement}
            emptyMessage={emptyMessage}
          />
        </View>
      ) : (
        <Text style={[styles.hint, { color: colors.mutedForeground }]}>{selectHint}</Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  empty: { fontSize: 13, textAlign: 'center', paddingVertical: 12 },
  stepWrap: { marginTop: 8 },
  stepTitle: { fontSize: 14, fontWeight: '600', marginBottom: 6 },
  hint: { fontSize: 12, textAlign: 'center', paddingVertical: 8 },
});
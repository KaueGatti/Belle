import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import AppModal from './AppModal';
import { Button } from '../design-system';
import { useTheme } from '../design-system/ThemeProvider';
import { formatCurrency } from '../utils/format';

interface ContaPagaDialogProps {
  visible: boolean;
  valor: number;
  title: string;
  subtitle?: string;
  labelPago?: string;
  labelPendente?: string;
  onDismiss: () => void;
  onResponder: (pago: boolean) => void;
}

// Pergunta se a conta do atendimento foi paga. "Fechar" Mantém o que já foi
// concluído sem responder (a conta segue pendente no Financeiro).
export default function ContaPagaDialog({
  visible,
  valor,
  title,
  subtitle,
  labelPago = 'Pago',
  labelPendente = 'Ainda não pago',
  onDismiss,
  onResponder,
}: ContaPagaDialogProps) {
  const { colors, radius, spacing, typography } = useTheme();

  return (
    <AppModal visible={visible} onClose={onDismiss} title={title} icon="wallet-outline" iconColor={colors.primary}>
      <View style={[styles.valorPill, { backgroundColor: colors.primarySoft, borderRadius: radius.full }]}>
        <Text style={[styles.valorTexto, typography.subtitle, { color: colors.primaryText }]}>
          {formatCurrency(valor)}
        </Text>
      </View>
      {subtitle ? (
        <Text style={[styles.subtitle, typography.caption, { color: colors.mutedForeground }]}>{subtitle}</Text>
      ) : null}
      <Button title={labelPago} onPress={() => onResponder(true)} style={{ marginTop: spacing.md }} />
      <Button title={labelPendente} variant="outline" onPress={() => onResponder(false)} style={{ marginTop: spacing.sm }} />
      <TouchableOpacity onPress={onDismiss} style={[styles.fecharBtn, { paddingTop: spacing.md }]} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
        <Text style={[styles.fecharTexto, typography.caption, { color: colors.mutedForeground }]}>Fechar</Text>
      </TouchableOpacity>
    </AppModal>
  );
}

const styles = StyleSheet.create({
  valorPill: { alignSelf: 'flex-start', paddingHorizontal: 16, paddingVertical: 6, marginTop: 8 },
  valorTexto: {},
  subtitle: { marginTop: 12, marginBottom: 4 },
  fecharBtn: { alignItems: 'center' },
  fecharTexto: { fontWeight: '600' },
});

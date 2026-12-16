import React, { useMemo, useState } from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';

import { Card, EmptyState, Screen, useTheme } from '../design-system';
import { useData } from '../context/DataContext';
import { formatCurrency, formatDateBR } from '../utils/format';
import type { AcaoResolucao } from '../types/entities';
import type { StackParamList } from '../types/navigation';

type Props = NativeStackScreenProps<StackParamList, 'HistoricoFechamentos'>;

const ROTULOS: Record<AcaoResolucao, string> = {
  concluiu: 'Concluído',
  remarcou: 'Remarcado',
  cancelou: 'Cancelado',
  faltou: 'Faltou',
  corrigiu: 'Corrigido',
};

export default function HistoricoFechamentosScreen(_props: Props) {
  const { fechamentos } = useData();
  const { colors, spacing, typography } = useTheme();
  const [aberto, setAberto] = useState<string | null>(null);

  const lista = useMemo(
    () =>
      fechamentos
        .filter((registro) => registro.geradoEm)
        .slice()
        .sort((a, b) => b.dia.localeCompare(a.dia)),
    [fechamentos]
  );

  return (
    <Screen>
      <ScrollView
        contentContainerStyle={{ padding: spacing.lg, paddingBottom: spacing.giant }}
        showsVerticalScrollIndicator={false}
      >
        {lista.length === 0 ? (
          <EmptyState
            icon="documents-outline"
            title="Nenhum fechamento ainda"
            subtitle="Depois do primeiro fechamento do dia, o relatório aparece aqui."
          />
        ) : (
          lista.map((registro) => {
            const expandido = aberto === registro.dia;
            const { relatorio } = registro;
            return (
              <TouchableOpacity
                key={registro.id}
                activeOpacity={0.8}
                accessibilityRole="button"
                accessibilityLabel={`Fechamento de ${formatDateBR(registro.dia)}`}
                onPress={() => setAberto(expandido ? null : registro.dia)}
                style={{ marginBottom: spacing.md }}
              >
                <Card>
                  <View style={[styles.linha, { justifyContent: 'space-between' }]}>
                    <Text style={[typography.bodyStrong, { color: colors.foreground }]}>
                      {formatDateBR(registro.dia)}
                    </Text>
                    <Ionicons
                      name={expandido ? 'chevron-up' : 'chevron-down'}
                      size={18}
                      color={colors.mutedForeground}
                    />
                  </View>
                  <Text style={[typography.caption, { color: colors.mutedForeground, marginTop: 2 }]}>
                    Ganhos {formatCurrency(relatorio.ganhos)} · Gastos{' '}
                    {formatCurrency(relatorio.gastos)} · {relatorio.vendas}{' '}
                    {relatorio.vendas === 1 ? 'venda' : 'vendas'}
                  </Text>

                  {expandido ? (
                    <View style={{ marginTop: spacing.md, gap: spacing.sm }}>
                      <View style={styles.grid}>
                        <Resumo label="Concluídos" valor={relatorio.concluidos} cor={colors.success} />
                        <Resumo
                          label="Cancelados"
                          valor={relatorio.cancelados}
                          cor={colors.destructive}
                        />
                        <Resumo label="Remarcados" valor={relatorio.remarcados} cor={colors.info} />
                        <Resumo label="Faltas" valor={relatorio.faltas} cor={colors.warning} />
                      </View>

                      <Text style={[typography.caption, { color: colors.mutedForeground }]}>
                        Resoluções registradas
                      </Text>
                      {registro.resolucoes.length === 0 ? (
                        <Text style={[typography.micro, { color: colors.mutedForeground }]}>
                          Nenhuma pendência precisou de resolução.
                        </Text>
                      ) : (
                        registro.resolucoes.map((resolucao) => (
                          <View
                            key={resolucao.id}
                            style={{
                              borderLeftWidth: 2,
                              borderLeftColor: colors.border,
                              paddingLeft: spacing.sm,
                            }}
                          >
                            <Text style={[typography.micro, { color: colors.foreground }]}>
                              {ROTULOS[resolucao.acao]} · {resolucao.clienteNome} ·{' '}
                              {new Date(resolucao.feitoEm).toLocaleString('pt-BR', {
                                day: '2-digit',
                                month: '2-digit',
                                hour: '2-digit',
                                minute: '2-digit',
                              })}
                            </Text>
                            {resolucao.detalhe ? (
                              <Text style={[typography.micro, { color: colors.mutedForeground }]}>
                                {resolucao.detalhe}
                              </Text>
                            ) : null}
                          </View>
                        ))
                      )}

                      <Text
                        style={[typography.micro, { color: colors.mutedForeground, marginTop: 4 }]}
                      >
                        Fechado em{' '}
                        {registro.geradoEm
                          ? new Date(registro.geradoEm).toLocaleString('pt-BR', {
                              day: '2-digit',
                              month: '2-digit',
                              year: 'numeric',
                              hour: '2-digit',
                              minute: '2-digit',
                            })
                          : '—'}
                      </Text>
                    </View>
                  ) : null}
                </Card>
              </TouchableOpacity>
            );
          })
        )}
      </ScrollView>
    </Screen>
  );
}

function Resumo({ label, valor, cor }: { label: string; valor: number; cor: string }) {
  const { colors, radius, spacing, typography } = useTheme();
  return (
    <View
      style={[
        styles.resumo,
        { backgroundColor: colors.muted, borderRadius: radius.sm, padding: spacing.sm },
      ]}
    >
      <Text style={[typography.micro, { color: colors.mutedForeground }]}>{label}</Text>
      <Text style={[typography.bodyStrong, { color: cor }]}>{valor}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  linha: { flexDirection: 'row', alignItems: 'center' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  resumo: { flexBasis: '47%', flexGrow: 1 },
});

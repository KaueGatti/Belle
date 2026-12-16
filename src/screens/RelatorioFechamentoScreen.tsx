import React, { useMemo } from 'react';
import { Alert, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import type { BottomTabNavigationProp } from '@react-navigation/bottom-tabs';

import { Button, Card, EmptyState, Screen, StatusChip, useTheme } from '../design-system';
import { useToast } from '../components/Toast';
import { useData } from '../context/DataContext';
import { formatCurrency, formatDateBR, formatDateShortWeekday } from '../utils/format';
import { addDiasISO, relatorioDoDia } from '../utils/fechamento';
import { abrirWhatsApp, numeroWhatsApp } from '../utils/whatsapp';
import type { StackParamList, TabParamList } from '../types/navigation';

type Props = NativeStackScreenProps<StackParamList, 'RelatorioFechamento'>;

export default function RelatorioFechamentoScreen({ navigation, route }: Props) {
  const {
    agendamentos,
    contas,
    pacotesVendidos,
    getCliente,
    formatAgendamentoServicos,
    relatoriosEmAberto,
    fechamento,
    fechamentos,
    gerarFechamento,
    registrarResolucao,
    updateAgendamento,
  } = useData();
  const { showToast } = useToast();
  const { colors, radius, spacing, typography } = useTheme();

  const dia = route.params?.dia ?? relatoriosEmAberto[0] ?? fechamento.fechadoAte;
  const registro = fechamentos.find((f) => f.dia === dia) ?? null;

  const relatorio = useMemo(
    () => relatorioDoDia(dia, agendamentos, contas, pacotesVendidos, registro?.resolucoes ?? []),
    [dia, agendamentos, contas, pacotesVendidos, registro]
  );

  const amanha = addDiasISO(dia, 1);
  const agendamentosAmanha = useMemo(
    () =>
      agendamentos
        .filter((a) => a.data === amanha && a.status !== 'cancelado')
        .sort((a, b) => a.hora.localeCompare(b.hora)),
    [agendamentos, amanha]
  );

  function concluirFechamento() {
    gerarFechamento(dia);
    const proximos = relatoriosEmAberto.filter((d) => d > dia);
    showToast('Dia fechado');
    if (proximos.length > 0) {
      navigation.replace('RelatorioFechamento', { dia: proximos[0] });
    } else {
      navigation
        .getParent<BottomTabNavigationProp<TabParamList>>()
        ?.navigate('DashboardTab', { screen: 'Dashboard', initial: false });
    }
  }

  function confirmarPresenca(clienteNome: string, agendamentoId: string) {
    registrarResolucao({
      agendamentoId,
      clienteNome,
      data: amanha,
      acao: 'corrigiu',
      detalhe: 'presença confirmada na revisão de amanhã',
    });
    showToast('Presença registrada');
  }

  async function enviarWhatsApp(agendamentoId: string) {
    const agendamento = agendamentos.find((a) => a.id === agendamentoId);
    const cliente = getCliente(agendamento?.clienteId ?? '');
    if (!agendamento || !cliente) return;
    if (!numeroWhatsApp(cliente.telefone)) {
      showToast('Cliente sem telefone para WhatsApp', 'error');
      return;
    }
    await abrirWhatsApp(
      cliente.telefone,
      `Olá, ${cliente.nome}! Passando para confirmar seu horário amanhã, ${formatDateBR(
        agendamento.data
      )} às ${agendamento.hora}. Você confirma?`
    );
  }

  function cancelar(agendamentoId: string) {
    const agendamento = agendamentos.find((a) => a.id === agendamentoId);
    const cliente = getCliente(agendamento?.clienteId ?? '');
    if (!agendamento) return;
    Alert.alert('Cancelar agendamento?', `${cliente?.nome || 'Cliente'} · ${agendamento.hora}`, [
      { text: 'Voltar', style: 'cancel' },
      {
        text: 'Cancelar',
        style: 'destructive',
        onPress: () => {
          updateAgendamento(agendamento.id, { status: 'cancelado' });
          registrarResolucao({
            agendamentoId: agendamento.id,
            clienteNome: cliente?.nome || 'Cliente',
            data: amanha,
            acao: 'cancelou',
            detalhe: 'cancelado na revisão de amanhã',
          });
          showToast('Agendamento cancelado', 'info');
        },
      },
    ]);
  }

  const simples = relatorio.agendamentos === 0;

  return (
    <Screen>
      <ScrollView
        contentContainerStyle={{ padding: spacing.lg, paddingBottom: spacing.giant }}
        showsVerticalScrollIndicator={false}
      >
        <View style={{ marginBottom: spacing.lg }}>
          <Text style={[typography.title, { color: colors.foreground }]}>
            Fechamento de {formatDateBR(dia)}
          </Text>
          <Text style={[typography.caption, { color: colors.mutedForeground }]}>
            {simples
              ? 'Dia sem agendamentos — resumo rápido.'
              : 'Resumo do dia e revisão da agenda de amanhã.'}
          </Text>
        </View>

        <View style={[styles.grid, { gap: spacing.sm }]}>
          <Card style={styles.metric}>
            <Text style={[typography.micro, { color: colors.mutedForeground }]}>Ganhos</Text>
            <Text style={[typography.numberLg, { color: colors.success }]}>
              {formatCurrency(relatorio.ganhos)}
            </Text>
          </Card>
          <Card style={styles.metric}>
            <Text style={[typography.micro, { color: colors.mutedForeground }]}>Gastos</Text>
            <Text style={[typography.numberLg, { color: colors.destructive }]}>
              {formatCurrency(relatorio.gastos)}
            </Text>
          </Card>
        </View>

        <Card style={{ marginTop: spacing.sm }}>
          <Text style={[typography.micro, { color: colors.mutedForeground }]}>Vendas</Text>
          <Text style={[typography.subtitle, { color: colors.foreground }]}>
            {relatorio.vendas} {relatorio.vendas === 1 ? 'venda' : 'vendas'}
          </Text>
        </Card>

        {!simples ? (
          <Card style={{ marginTop: spacing.md }}>
            <Text style={[typography.caption, { color: colors.mutedForeground }]}>
              Agendamentos
            </Text>
            <View style={[styles.linhas, { marginTop: spacing.sm }]}>
              <Linha label="Concluídos" valor={relatorio.concluidos} cor={colors.success} />
              <Linha label="Cancelados" valor={relatorio.cancelados} cor={colors.destructive} />
              <Linha label="Remarcados" valor={relatorio.remarcados} cor={colors.info} />
              <Linha label="Faltas" valor={relatorio.faltas} cor={colors.warning} />
            </View>
          </Card>
        ) : null}

        <View style={{ marginTop: spacing.xl }}>
          <Text style={[typography.subtitle, { color: colors.foreground }]}>
            Amanhã · {formatDateShortWeekday(amanha)}
          </Text>
          <Text style={[typography.caption, { color: colors.mutedForeground }]}>
            Revise e confirme os horários de amanhã.
          </Text>

          {agendamentosAmanha.length === 0 ? (
            <View style={{ marginTop: spacing.md }}>
              <EmptyState
                icon="calendar-clear-outline"
                title="Amanhã está livre"
                subtitle="Nenhum agendamento marcado."
              />
            </View>
          ) : (
            agendamentosAmanha.map((agendamento) => {
              const cliente = getCliente(agendamento.clienteId);
              return (
                <Card key={agendamento.id} style={{ marginTop: spacing.md }}>
                  <View style={[styles.linha, { justifyContent: 'space-between' }]}>
                    <Text style={[typography.bodyStrong, { color: colors.foreground, flex: 1 }]}>
                      {agendamento.hora} · {cliente?.nome || 'Cliente removida'}
                    </Text>
                    <StatusChip status={agendamento.status} />
                  </View>
                  <Text style={[typography.caption, { color: colors.mutedForeground, marginTop: 2 }]}>
                    {formatAgendamentoServicos(agendamento)}
                  </Text>
                  <View style={[styles.acoes, { gap: spacing.sm, marginTop: spacing.md }]}>
                    <TouchableOpacity
                      accessibilityRole="button"
                      accessibilityLabel="Confirmar presença"
                      onPress={() =>
                        confirmarPresenca(cliente?.nome || 'Cliente', agendamento.id)
                      }
                      style={[
                        styles.acao,
                        {
                          borderColor: colors.border,
                          borderRadius: radius.sm,
                          backgroundColor: colors.card,
                          paddingHorizontal: spacing.sm,
                          paddingVertical: spacing.xs,
                        },
                      ]}
                    >
                      <Ionicons name="checkmark-circle-outline" size={16} color={colors.success} />
                      <Text style={[typography.micro, { color: colors.foreground }]}>Confirmar</Text>
                    </TouchableOpacity>

                    <TouchableOpacity
                      accessibilityRole="button"
                      accessibilityLabel="Confirmar pelo WhatsApp"
                      onPress={() => enviarWhatsApp(agendamento.id)}
                      style={[
                        styles.acao,
                        {
                          borderColor: colors.border,
                          borderRadius: radius.sm,
                          backgroundColor: colors.card,
                          paddingHorizontal: spacing.sm,
                          paddingVertical: spacing.xs,
                        },
                      ]}
                    >
                      <Ionicons name="logo-whatsapp" size={16} color={colors.success} />
                      <Text style={[typography.micro, { color: colors.foreground }]}>WhatsApp</Text>
                    </TouchableOpacity>

                    <TouchableOpacity
                      accessibilityRole="button"
                      accessibilityLabel="Abrir agendamento para remarcar"
                      onPress={() =>
                        navigation
                          .getParent<BottomTabNavigationProp<TabParamList>>()
                          ?.navigate('AgendaTab', {
                            screen: 'AgendamentoForm',
                            params: { agendamentoId: agendamento.id },
                            initial: false,
                          })
                      }
                      style={[
                        styles.acao,
                        {
                          borderColor: colors.border,
                          borderRadius: radius.sm,
                          backgroundColor: colors.card,
                          paddingHorizontal: spacing.sm,
                          paddingVertical: spacing.xs,
                        },
                      ]}
                    >
                      <Ionicons name="calendar-outline" size={16} color={colors.info} />
                      <Text style={[typography.micro, { color: colors.foreground }]}>Remarcar</Text>
                    </TouchableOpacity>

                    <TouchableOpacity
                      accessibilityRole="button"
                      accessibilityLabel="Cancelar agendamento"
                      onPress={() => cancelar(agendamento.id)}
                      style={[
                        styles.acao,
                        {
                          borderColor: colors.border,
                          borderRadius: radius.sm,
                          backgroundColor: colors.card,
                          paddingHorizontal: spacing.sm,
                          paddingVertical: spacing.xs,
                        },
                      ]}
                    >
                      <Ionicons name="close-circle-outline" size={16} color={colors.destructive} />
                      <Text style={[typography.micro, { color: colors.foreground }]}>Cancelar</Text>
                    </TouchableOpacity>
                  </View>
                </Card>
              );
            })
          )}
        </View>

        <Button
          title="Concluir fechamento"
          icon={<Ionicons name="lock-open-outline" size={18} color={colors.primaryForeground} />}
          onPress={concluirFechamento}
          style={{ marginTop: spacing.xl }}
        />
        <Button
          title="Ver histórico"
          variant="ghost"
          onPress={() => navigation.navigate('HistoricoFechamentos')}
          style={{ marginTop: spacing.sm }}
        />
      </ScrollView>
    </Screen>
  );
}

function Linha({ label, valor, cor }: { label: string; valor: number; cor: string }) {
  const { colors, spacing, typography } = useTheme();
  return (
    <View style={[styles.linhaItem, { marginBottom: spacing.xs }]}>
      <Text style={[typography.caption, { color: colors.mutedForeground, flex: 1 }]}>{label}</Text>
      <Text style={[typography.bodyStrong, { color: cor }]}>{valor}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  grid: { flexDirection: 'row' },
  metric: { flex: 1 },
  linhas: {},
  linha: { flexDirection: 'row', alignItems: 'center' },
  linhaItem: { flexDirection: 'row', alignItems: 'center' },
  acoes: { flexDirection: 'row', flexWrap: 'wrap' },
  acao: { flexDirection: 'row', alignItems: 'center', gap: 4, borderWidth: 1 },
});

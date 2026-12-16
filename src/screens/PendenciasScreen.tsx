import React, { useMemo, useState } from 'react';
import { Alert, ScrollView, StyleSheet, Switch, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Swipeable } from 'react-native-gesture-handler';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import type { BottomTabNavigationProp } from '@react-navigation/bottom-tabs';

import { Button, Card, DateField, EmptyState, Screen, StatusChip, useTheme } from '../design-system';
import Input from '../components/Input';
import TimeField from '../components/TimeField';
import SelectField from '../components/SelectField';
import AppModal from '../components/AppModal';
import { useToast } from '../components/Toast';
import { useData } from '../context/DataContext';
import {
  formatCurrency,
  formatDateBR,
  formatDateShortWeekday,
  maskCurrencyInput,
  parseCurrencyInput,
  todayISO,
} from '../utils/format';
import { agruparPendenciasPorDia } from '../utils/fechamento';
import type { AcaoResolucao, Agendamento, FormaPagamento } from '../types/entities';
import type { StackParamList, TabParamList } from '../types/navigation';

type Props = NativeStackScreenProps<StackParamList, 'Pendencias'>;

const FORMAS: { label: string; value: FormaPagamento }[] = [
  { label: 'Dinheiro', value: 'dinheiro' },
  { label: 'Pix', value: 'pix' },
  { label: 'Cartão', value: 'cartao' },
  { label: 'Transferência', value: 'transferencia' },
  { label: 'Outro', value: 'outro' },
];

function rotuloForma(forma: FormaPagamento) {
  return FORMAS.find((f) => f.value === forma)?.label ?? 'Outro';
}

function rotuloAcao(acao: AcaoResolucao) {
  const rotulos: Record<AcaoResolucao, string> = {
    concluiu: 'Concluído',
    remarcou: 'Remarcado',
    cancelou: 'Cancelado',
    faltou: 'Faltou',
    corrigiu: 'Corrigido',
  };
  return rotulos[acao];
}

export default function PendenciasScreen({ navigation }: Props) {
  const {
    fechamento,
    contas,
    getCliente,
    formatAgendamentoServicos,
    updateAgendamento,
    updateConta,
    addConta,
    centroReceitaPadrao,
    registrarResolucao,
    fechamentos,
    relatoriosEmAberto,
  } = useData();
  const { showToast } = useToast();
  const { colors, radius, spacing, typography } = useTheme();

  const [alvo, setAlvo] = useState<Agendamento | null>(null);
  const [modal, setModal] = useState<'concluir' | 'remarcar' | null>(null);
  const [valorTexto, setValorTexto] = useState('');
  const [forma, setForma] = useState<FormaPagamento>('pix');
  const [recebido, setRecebido] = useState(true);
  const [novaData, setNovaData] = useState(todayISO());
  const [novaHora, setNovaHora] = useState('09:00');
  const [erro, setErro] = useState('');

  const grupos = useMemo(() => agruparPendenciasPorDia(fechamento.pendencias), [fechamento.pendencias]);

  const pagos = useMemo(
    () =>
      fechamento.bloqueantes.filter((agendamento) =>
        contas.some(
          (c) =>
            c.agendamentoId === agendamento.id &&
            c.tipo === 'receber' &&
            c.status === 'quitado' &&
            Number(c.valorPago || 0) > 0
        )
      ),
    [fechamento.bloqueantes, contas]
  );

  const resolvidas = useMemo(() => {
    const abertos = new Set(relatoriosEmAberto);
    return fechamentos
      .filter((registro) => abertos.has(registro.dia))
      .flatMap((registro) => registro.resolucoes)
      .sort((a, b) => b.feitoEm - a.feitoEm)
      .slice(0, 12);
  }, [fechamentos, relatoriosEmAberto]);

  function contaDoAgendamento(agendamento: Agendamento) {
    return (
      contas.find((c) => c.agendamentoId === agendamento.id && c.tipo === 'receber') || null
    );
  }

  function abrirConcluir(agendamento: Agendamento) {
    const conta = contaDoAgendamento(agendamento);
    setAlvo(agendamento);
    setModal('concluir');
    const valorInicial = Number(agendamento.valor || conta?.valor || 0);
    setValorTexto(maskCurrencyInput(valorInicial.toFixed(2).replace('.', ',')));
    setForma(agendamento.formaPagamento ?? 'pix');
    setRecebido(conta ? conta.status === 'quitado' : true);
    setErro('');
  }

  function abrirRemarcar(agendamento: Agendamento) {
    setAlvo(agendamento);
    setModal('remarcar');
    setNovaData(agendamento.data);
    setNovaHora(agendamento.hora);
    setErro('');
  }

  function fecharModal() {
    setModal(null);
    setAlvo(null);
    setErro('');
  }

  function concluir() {
    if (!alvo) return;
    const valorNum = parseCurrencyInput(valorTexto);
    if (!valorNum || valorNum <= 0) {
      setErro('Informe o valor do atendimento');
      return;
    }

    const cliente = getCliente(alvo.clienteId);
    const hoje = todayISO();
    const conta = contaDoAgendamento(alvo);

    updateAgendamento(alvo.id, {
      status: 'concluido',
      valor: valorNum,
      formaPagamento: forma,
    });

    if (conta) {
      updateConta(conta.id, {
        valor: valorNum,
        status: recebido ? 'quitado' : 'pendente',
        valorPago: recebido ? valorNum : 0,
        dataPagamento: recebido ? hoje : null,
      });
    } else if (valorNum > 0) {
      addConta({
        tipo: 'receber',
        descricao: `Atendimento · ${cliente?.nome || 'Cliente'}`,
        valor: valorNum,
        vencimento: alvo.data,
        centroCustoId: centroReceitaPadrao()?.id ?? null,
        clienteId: alvo.clienteId,
        agendamentoId: alvo.id,
        status: recebido ? 'quitado' : 'pendente',
        valorPago: recebido ? valorNum : 0,
        dataPagamento: recebido ? hoje : null,
      });
    }

    registrarResolucao({
      agendamentoId: alvo.id,
      clienteNome: cliente?.nome || 'Cliente',
      data: alvo.data,
      acao: 'concluiu',
      detalhe: `${formatCurrency(valorNum)} · ${rotuloForma(forma)}${recebido ? ' · recebido' : ' · a receber'}`,
    });

    showToast('Atendimento concluído');
    fecharModal();
  }

  function remarcar() {
    if (!alvo) return;
    if (!novaData || !novaHora) {
      setErro('Escolha a nova data e o novo horário');
      return;
    }
    const cliente = getCliente(alvo.clienteId);
    const anterior = `${formatDateBR(alvo.data)} ${alvo.hora}`;
    const novo = `${formatDateBR(novaData)} ${novaHora}`;

    updateAgendamento(alvo.id, { data: novaData, hora: novaHora });
    registrarResolucao({
      agendamentoId: alvo.id,
      clienteNome: cliente?.nome || 'Cliente',
      data: alvo.data,
      acao: 'remarcou',
      detalhe: `${anterior} → ${novo}`,
    });
    showToast('Agendamento remarcado');
    fecharModal();
  }

  function cancelar(agendamento: Agendamento) {
    const cliente = getCliente(agendamento.clienteId);
    Alert.alert(
      'Cancelar agendamento?',
      `${cliente?.nome || 'Cliente'} · ${formatDateBR(agendamento.data)} às ${agendamento.hora}`,
      [
        { text: 'Voltar', style: 'cancel' },
        {
          text: 'Cancelar agendamento',
          style: 'destructive',
          onPress: () => {
            updateAgendamento(agendamento.id, { status: 'cancelado' });
            registrarResolucao({
              agendamentoId: agendamento.id,
              clienteNome: cliente?.nome || 'Cliente',
              data: agendamento.data,
              acao: 'cancelou',
            });
            showToast('Agendamento cancelado', 'info');
          },
        },
      ]
    );
  }

  function faltou(agendamento: Agendamento) {
    const cliente = getCliente(agendamento.clienteId);
    Alert.alert(
      'Marcar falta?',
      `${cliente?.nome || 'Cliente'} não compareceu em ${formatDateBR(agendamento.data)} às ${agendamento.hora}.`,
      [
        { text: 'Voltar', style: 'cancel' },
        {
          text: 'Marcar falta',
          style: 'destructive',
          onPress: () => {
            updateAgendamento(agendamento.id, { status: 'faltou' });
            registrarResolucao({
              agendamentoId: agendamento.id,
              clienteNome: cliente?.nome || 'Cliente',
              data: agendamento.data,
              acao: 'faltou',
            });
            showToast('Falta registrada', 'info');
          },
        },
      ]
    );
  }

  function corrigir(agendamento: Agendamento) {
    const cliente = getCliente(agendamento.clienteId);
    registrarResolucao({
      agendamentoId: agendamento.id,
      clienteNome: cliente?.nome || 'Cliente',
      data: agendamento.data,
      acao: 'corrigiu',
      detalhe: 'abriu o agendamento para correção',
    });
    navigation
      .getParent<BottomTabNavigationProp<TabParamList>>()
      ?.navigate('AgendaTab', {
        screen: 'AgendamentoForm',
        params: { agendamentoId: agendamento.id },
        initial: false,
      });
  }

  function concluirTodosPagos() {
    if (pagos.length === 0) return;
    Alert.alert(
      'Concluir todos os pagos?',
      `${pagos.length} ${pagos.length === 1 ? 'agendamento já pago' : 'agendamentos já pagos'} será marcado como concluído.`,
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Concluir todos',
          onPress: () => {
            pagos.forEach((agendamento) => {
              const cliente = getCliente(agendamento.clienteId);
              updateAgendamento(agendamento.id, { status: 'concluido' });
              registrarResolucao({
                agendamentoId: agendamento.id,
                clienteNome: cliente?.nome || 'Cliente',
                data: agendamento.data,
                acao: 'concluiu',
                detalhe: 'já estava pago',
              });
            });
            showToast(`${pagos.length} atendimento(s) concluído(s)`);
          },
        },
      ]
    );
  }

  function irParaRelatorio() {
    const dia = relatoriosEmAberto[0] ?? fechamento.fechadoAte;
    navigation.navigate('RelatorioFechamento', { dia });
  }

  const semPendencias = fechamento.pendencias.length === 0;

  return (
    <Screen>
      <ScrollView
        contentContainerStyle={{ padding: spacing.lg, paddingBottom: spacing.giant }}
        showsVerticalScrollIndicator={false}
      >
        <Card style={{ marginBottom: spacing.lg }}>
          <View style={[styles.row, { gap: spacing.sm }]}>
            <Ionicons
              name={fechamento.bloqueado ? 'lock-closed' : 'checkmark-circle'}
              size={20}
              color={fechamento.bloqueado ? colors.destructive : colors.success}
            />
            <Text style={[typography.subtitle, { color: colors.foreground, flex: 1 }]}>
              {fechamento.bloqueado ? 'Fechamento em aberto' : 'Pendências do dia'}
            </Text>
          </View>
          <Text style={[typography.caption, { color: colors.mutedForeground, marginTop: spacing.sm }]}>
            {fechamento.bloqueado
              ? 'Criação e edição estão bloqueadas até resolver as pendências. Consultar é livre; concluir, remarcar, cancelar ou marcar falta está liberado.'
              : 'Nada bloqueando agora. Resolva os atendimentos que já passaram para fechar o dia com o relatório certo.'}
          </Text>
          <Text style={[typography.micro, { color: colors.mutedForeground, marginTop: spacing.sm }]}>
            O bloqueio começa no horário de fechamento definido em Configurações e continua até a
            última pendência ser resolvida.
          </Text>
          <View style={[styles.row, { gap: spacing.sm, marginTop: spacing.md, flexWrap: 'wrap' }]}>
            <Button
              title="Configurar horário"
              variant="outline"
              size="sm"
              onPress={() => navigation.navigate('Configuracoes')}
            />
            {pagos.length > 0 ? (
              <Button
                title={`Concluir já pagos (${pagos.length})`}
                size="sm"
                onPress={concluirTodosPagos}
              />
            ) : null}
          </View>
        </Card>

        {resolvidas.length > 0 ? (
          <Card style={{ marginBottom: spacing.lg }}>
            <Text style={[typography.caption, { color: colors.mutedForeground }]}>
              Como foram resolvidas
            </Text>
            {resolvidas.map((resolucao) => (
              <View key={resolucao.id} style={{ marginTop: spacing.sm }}>
                <Text style={[typography.caption, { color: colors.foreground }]}>
                  {formatDateBR(resolucao.data)} · {resolucao.clienteNome}
                </Text>
                <Text style={[typography.micro, { color: colors.mutedForeground }]}>
                  {rotuloAcao(resolucao.acao)}
                  {resolucao.detalhe ? ` — ${resolucao.detalhe}` : ''} ·{' '}
                  {new Date(resolucao.feitoEm).toLocaleTimeString('pt-BR', {
                    hour: '2-digit',
                    minute: '2-digit',
                  })}
                </Text>
              </View>
            ))}
          </Card>
        ) : null}

        {semPendencias ? (
          <View style={{ paddingTop: spacing.lg }}>
            <EmptyState
              icon="checkmark-done-outline"
              title="Tudo resolvido"
              subtitle={
                relatoriosEmAberto.length > 0
                  ? 'Você já pode ver o relatório de fechamento do dia.'
                  : 'Não há agendamentos passados em aberto.'
              }
              actionLabel={relatoriosEmAberto.length > 0 ? 'Ver relatório do dia' : undefined}
              onAction={relatoriosEmAberto.length > 0 ? irParaRelatorio : undefined}
            />
          </View>
        ) : (
          grupos.map((grupo) => (
            <View key={grupo.dia} style={{ marginBottom: spacing.lg }}>
              <View style={[styles.row, { justifyContent: 'space-between', marginBottom: spacing.sm }]}>
                <Text style={[typography.subtitle, { color: colors.foreground }]}>
                  {formatDateShortWeekday(grupo.dia)}
                </Text>
                <Text style={[typography.micro, { color: colors.mutedForeground }]}>
                  {grupo.itens.length} {grupo.itens.length === 1 ? 'pendência' : 'pendências'}
                </Text>
              </View>

              {grupo.itens.map((agendamento) => {
                const cliente = getCliente(agendamento.clienteId);
                const conta = contaDoAgendamento(agendamento);
                const pago = conta?.status === 'quitado';
                return (
                  <Swipeable
                    key={agendamento.id}
                    renderRightActions={() => (
                      <View style={{ flexDirection: 'row' }}>
                        <TouchableOpacity
                          accessibilityRole="button"
                          accessibilityLabel="Concluir pelo deslize"
                          onPress={() => abrirConcluir(agendamento)}
                          style={[
                            styles.swipeAction,
                            { backgroundColor: colors.success, borderRadius: radius.md },
                          ]}
                        >
                          <Ionicons name="checkmark" size={20} color={colors.primaryForeground} />
                        </TouchableOpacity>
                        <TouchableOpacity
                          accessibilityRole="button"
                          accessibilityLabel="Cancelar pelo deslize"
                          onPress={() => cancelar(agendamento)}
                          style={[
                            styles.swipeAction,
                            {
                              backgroundColor: colors.destructive,
                              borderRadius: radius.md,
                              marginLeft: spacing.sm,
                            },
                          ]}
                        >
                          <Ionicons name="close" size={20} color={colors.primaryForeground} />
                        </TouchableOpacity>
                      </View>
                    )}
                  >
                    <View
                      style={[
                        styles.item,
                        {
                          backgroundColor: colors.card,
                          borderColor: colors.border,
                          borderRadius: radius.lg,
                          padding: spacing.lg,
                          marginBottom: spacing.sm,
                        },
                      ]}
                    >
                      <View style={[styles.row, { justifyContent: 'space-between' }]}>
                        <Text style={[typography.bodyStrong, { color: colors.foreground, flex: 1 }]}>
                          {agendamento.hora} · {cliente?.nome || 'Cliente removida'}
                        </Text>
                        <Text style={[typography.bodyStrong, { color: colors.foreground }]}>
                          {formatCurrency(agendamento.valor)}
                        </Text>
                      </View>
                      <Text
                        style={[
                          typography.caption,
                          { color: colors.mutedForeground, marginTop: spacing.xs },
                        ]}
                      >
                        {formatAgendamentoServicos(agendamento)}
                        {agendamento.duracao ? ` · ${agendamento.duracao} min` : ''}
                      </Text>
                      <View style={[styles.row, { gap: spacing.sm, marginTop: spacing.sm }]}>
                        <StatusChip status={pago ? 'quitado' : 'pendente'} label={pago ? 'Já pago' : 'A receber'} />
                        {agendamento.formaPagamento ? (
                          <Text style={[typography.micro, { color: colors.mutedForeground }]}>
                            {rotuloForma(agendamento.formaPagamento)}
                          </Text>
                        ) : null}
                      </View>

                      <View style={[styles.acoes, { gap: spacing.sm, marginTop: spacing.md }]}>
                        <Button title="Concluir" size="sm" onPress={() => abrirConcluir(agendamento)} />
                        <Button
                          title="Remarcar"
                          size="sm"
                          variant="outline"
                          onPress={() => abrirRemarcar(agendamento)}
                        />
                        <Button
                          title="Faltou"
                          size="sm"
                          variant="outline"
                          onPress={() => faltou(agendamento)}
                        />
                        <Button
                          title="Cancelar"
                          size="sm"
                          variant="destructive"
                          onPress={() => cancelar(agendamento)}
                        />
                        <Button
                          title="Corrigir"
                          size="sm"
                          variant="ghost"
                          onPress={() => corrigir(agendamento)}
                        />
                      </View>
                    </View>
                  </Swipeable>
                );
              })}
            </View>
          ))
        )}
      </ScrollView>

      <AppModal
        visible={modal === 'concluir'}
        onClose={fecharModal}
        title="Concluir atendimento"
        icon="checkmark-circle-outline"
      >
        <Text style={[typography.caption, { color: colors.mutedForeground, marginBottom: spacing.sm }]}>
          {alvo ? `${getCliente(alvo.clienteId)?.nome || 'Cliente'} · ${formatDateBR(alvo.data)} às ${alvo.hora}` : ''}
        </Text>
        <Input
          label="Valor do atendimento"
          value={valorTexto}
          onChangeText={(t: string) => {
            setValorTexto(maskCurrencyInput(t));
            setErro('');
          }}
          keyboardType="decimal-pad"
          required
          error={erro}
        />
        <SelectField
          label="Forma de pagamento"
          value={forma}
          options={FORMAS}
          onSelect={(valor: string) => setForma(valor as FormaPagamento)}
          required
        />
        <View style={[styles.row, { justifyContent: 'space-between', marginBottom: spacing.md }]}>
          <Text style={[typography.caption, { color: colors.foreground, flex: 1 }]}>
            Pagamento recebido agora
          </Text>
          <Switch
            value={recebido}
            onValueChange={setRecebido}
            trackColor={{ true: colors.primary, false: colors.border }}
            thumbColor={colors.card}
          />
        </View>
        <Button title="Concluir atendimento" onPress={concluir} />
        <Button title="Voltar" variant="ghost" onPress={fecharModal} style={{ marginTop: spacing.sm }} />
      </AppModal>

      <AppModal
        visible={modal === 'remarcar'}
        onClose={fecharModal}
        title="Remarcar atendimento"
        icon="calendar-outline"
      >
        <DateField
          label="Nova data"
          value={novaData}
          onChange={(iso: string) => {
            setNovaData(iso);
            setErro('');
          }}
          required
        />
        <TimeField
          label="Novo horário"
          value={novaHora}
          onChange={(hora: string) => {
            setNovaHora(hora);
            setErro('');
          }}
          required
        />
        {erro ? (
          <Text style={[typography.micro, { color: colors.destructive, marginBottom: spacing.sm }]}>
            {erro}
          </Text>
        ) : null}
        <Button title="Salvar novo horário" onPress={remarcar} />
        <Button title="Voltar" variant="ghost" onPress={fecharModal} style={{ marginTop: spacing.sm }} />
      </AppModal>
    </Screen>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center' },
  item: { borderWidth: 1 },
  acoes: { flexDirection: 'row', flexWrap: 'wrap' },
  swipeAction: { width: 56, alignItems: 'center', justifyContent: 'center' },
});

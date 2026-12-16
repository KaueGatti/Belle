import React, { useMemo, useState } from 'react';
import {
  Alert,
  Linking,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';

import {
  Button,
  Card,
  EmptyState,
  PeriodFilter,
  Screen,
  Skeleton,
  StatusChip,
  useTheme,
} from '../design-system';
import { useData } from '../context/DataContext';
import {
  contaInPeriodo,
  dateToISO,
  formatCurrency,
  formatDateBR,
  formatDateShortWeekday,
  todayISO,
} from '../utils/format';

function dataDeHoje() {
  const texto = new Date().toLocaleDateString('pt-BR', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  });
  return texto.charAt(0).toUpperCase() + texto.slice(1);
}

function momentoDoAgendamento(agendamento) {
  const hoje = todayISO();
  if (agendamento.data === hoje) return `Hoje · ${agendamento.hora}`;
  const amanha = new Date();
  amanha.setDate(amanha.getDate() + 1);
  if (agendamento.data === dateToISO(amanha)) {
    return `Amanhã · ${agendamento.hora}`;
  }
  return `${formatDateShortWeekday(agendamento.data)} · ${agendamento.hora}`;
}

function numeroWhatsApp(telefone) {
  const digitos = String(telefone || '').replace(/\D/g, '');
  if (digitos.length === 10 || digitos.length === 11) return `55${digitos}`;
  if (digitos.startsWith('55') && (digitos.length === 12 || digitos.length === 13)) {
    return digitos;
  }
  return null;
}

function descricaoServico(agendamento, formatAgendamentoServicos) {
  const servicos = formatAgendamentoServicos(agendamento);
  if (agendamento.duracao) return `${servicos} · ${agendamento.duracao} min`;
  return servicos;
}

export default function DashboardScreen({ navigation }) {
  const {
    contas,
    agendamentos,
    clientes,
    getCliente,
    formatAgendamentoServicos,
    loading,
    fechamento,
  } = useData();
  const { colors, radius, spacing, typography } = useTheme();
  const [periodo, setPeriodo] = useState(null);
  const pendenciasFechamento = fechamento.pendencias.length;

  const resumo = useMemo(() => {
    const noPeriodo = contas.filter((conta) => contaInPeriodo(conta, periodo));
    const aReceber = noPeriodo
      .filter((conta) => conta.tipo === 'receber' && conta.status === 'pendente')
      .reduce((soma, conta) => soma + Number(conta.valor || 0), 0);
    const aPagar = noPeriodo
      .filter((conta) => conta.tipo === 'pagar' && conta.status === 'pendente')
      .reduce((soma, conta) => soma + Number(conta.valor || 0), 0);
    return { aReceber, aPagar, saldo: aReceber - aPagar };
  }, [contas, periodo]);

  const proximos = useMemo(() => {
    const hoje = todayISO();
    return agendamentos
      .filter((agendamento) => agendamento.status === 'agendado' && agendamento.data >= hoje)
      .sort((a, b) => (a.data + a.hora).localeCompare(b.data + b.hora))
      .slice(0, 5);
  }, [agendamentos]);

  const agendamentosHoje = useMemo(
    () => agendamentos.filter((agendamento) => agendamento.data === todayISO() && agendamento.status !== 'cancelado').length,
    [agendamentos]
  );

  const pendencias = useMemo(
    () => contas.filter((conta) => conta.status === 'pendente').length,
    [contas]
  );

  function abrirAgenda() {
    navigation.navigate('AgendaTab');
  }

  function abrirAgendamento(agendamento) {
    navigation.navigate('AgendaTab', {
      screen: 'AgendamentoForm',
      params: { agendamentoId: agendamento.id },
      initial: false,
    });
  }

  async function enviarWhatsApp(agendamento) {
    const cliente = getCliente(agendamento.clienteId);
    const numero = numeroWhatsApp(cliente?.telefone);
    if (!cliente || !numero) return;

    const mensagem = `Olá, ${cliente.nome}! Sobre seu agendamento de ${formatDateBR(
      agendamento.data
    )} às ${agendamento.hora}: `;
    const url = `https://wa.me/${numero}?text=${encodeURIComponent(mensagem)}`;

    try {
      await Linking.openURL(url);
    } catch {
      Alert.alert(
        'Não foi possível abrir o WhatsApp',
        'Verifique se o WhatsApp está instalado e tente novamente.'
      );
    }
  }

  if (loading) return <DashboardSkeleton />;

  const proximo = proximos[0];
  const proximoCliente = proximo ? getCliente(proximo.clienteId) : null;
  const totalFinanceiro = resumo.aReceber + resumo.aPagar;
  const percentualReceber = totalFinanceiro > 0 ? (resumo.aReceber / totalFinanceiro) * 100 : 0;

  return (
    <Screen>
      <ScrollView
        contentContainerStyle={[styles.content, { padding: spacing.lg, paddingBottom: spacing.giant }]}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.topbar}>
          <View style={styles.topbarText}>
            <Text
              accessibilityRole="header"
              style={[styles.dateTitle, { color: colors.foreground, fontFamily: typography.subtitle.fontFamily }]}
            >
              {dataDeHoje()}
            </Text>
            <Text style={[styles.topbarSubtitle, { color: colors.mutedForeground, fontFamily: typography.caption.fontFamily }]}>
              Resumo do seu negócio
            </Text>
          </View>
          <TouchableOpacity
            accessibilityRole="button"
            accessibilityLabel="Abrir configurações"
            onPress={() => navigation.navigate('Configuracoes')}
            style={({ pressed }) => [
              styles.iconButton,
              {
                backgroundColor: pressed ? colors.muted : colors.card,
                borderColor: colors.border,
                borderRadius: radius.full,
              },
            ]}
          >
            <Ionicons name="settings-outline" size={22} color={colors.mutedForeground} />
          </TouchableOpacity>
        </View>

        {pendenciasFechamento > 0 ? (
          <TouchableOpacity
            accessibilityRole="button"
            accessibilityLabel={`Resolver ${pendenciasFechamento} pendências do fechamento`}
            activeOpacity={0.85}
            onPress={() => navigation.navigate('Pendencias')}
            style={{ marginTop: spacing.lg }}
          >
            <Card style={[styles.sectionCard, { borderColor: colors.destructive }]}>
              <View style={[styles.cardHeaderRow, { alignItems: 'center' }]}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm, flex: 1 }}>
                  <Ionicons name="lock-closed" size={18} color={colors.destructive} />
                  <Text
                    style={[
                      styles.cardEyebrow,
                      { color: colors.destructive, fontFamily: typography.caption.fontFamily, marginBottom: 0 },
                    ]}
                  >
                    {fechamento.bloqueado ? 'Fechamento pendente' : 'Pendências do dia'}
                  </Text>
                </View>
                <View
                  style={{
                    backgroundColor: colors.destructiveSoft,
                    borderRadius: radius.full,
                    minWidth: 26,
                    alignItems: 'center',
                    paddingHorizontal: spacing.sm,
                    paddingVertical: 2,
                  }}
                >
                  <Text
                    style={{
                      color: colors.destructive,
                      fontFamily: typography.micro.fontFamily,
                    }}
                  >
                    {pendenciasFechamento}
                  </Text>
                </View>
              </View>
              <Text
                style={[
                  styles.cardEyebrow,
                  {
                    color: colors.mutedForeground,
                    fontFamily: typography.caption.fontFamily,
                    marginTop: spacing.sm,
                    marginBottom: 0,
                  },
                ]}
              >
                {fechamento.bloqueado
                  ? 'Criação e edição estão bloqueadas. Toque para resolver.'
                  : 'Atendimentos que já passaram esperando conclusão.'}
              </Text>
            </Card>
          </TouchableOpacity>
        ) : null}

        {proximo ? (
          <TouchableOpacity
            accessibilityRole="button"
            accessibilityLabel={`Abrir agendamento de ${proximoCliente?.nome || 'cliente'}`}
            activeOpacity={0.85}
            onPress={() => abrirAgendamento(proximo)}
            style={{ marginTop: spacing.lg }}
          >
            <Card style={styles.sectionCard}>
              <View style={styles.cardHeaderRow}>
                <Text style={[styles.cardEyebrow, { color: colors.primaryText, fontFamily: typography.caption.fontFamily }]}>
                  Próximo atendimento
                </Text>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm }}>
                  <StatusChip status={proximo.status} />
                  <Ionicons name="chevron-forward" size={18} color={colors.mutedForeground} />
                </View>
              </View>

              <View style={[styles.timePill, { backgroundColor: colors.primarySoft, borderRadius: radius.sm }]}>
                <Ionicons name="time-outline" size={15} color={colors.primaryText} />
                <Text style={[styles.timePillText, { color: colors.primaryText, fontFamily: typography.caption.fontFamily }]}>
                  {momentoDoAgendamento(proximo)}
                </Text>
              </View>

              <View style={styles.clientValueRow}>
                <View style={styles.clientInfo}>
                  <Text
                    numberOfLines={1}
                    style={[styles.clientName, { color: colors.foreground, fontFamily: typography.subtitle.fontFamily }]}
                  >
                    {proximoCliente?.nome || 'Cliente'}
                  </Text>
                  <Text
                    numberOfLines={2}
                    style={[styles.serviceText, { color: colors.mutedForeground, fontFamily: typography.caption.fontFamily }]}
                  >
                    {descricaoServico(proximo, formatAgendamentoServicos)}
                  </Text>
                </View>
                <Text style={[styles.valueText, { color: colors.foreground, fontFamily: typography.subtitle.fontFamily }]}>
                  {formatCurrency(proximo.valor)}
                </Text>
              </View>

              {numeroWhatsApp(proximoCliente?.telefone) ? (
                <Button
                  title="Enviar mensagem pelo WhatsApp"
                  variant="outline"
                  size="md"
                  fullWidth={false}
                  onPress={() => enviarWhatsApp(proximo)}
                  icon={<Ionicons name="logo-whatsapp" size={19} color={colors.primaryText} />}
                  accessibilityLabel={`Enviar mensagem para ${proximoCliente.nome} pelo WhatsApp`}
                  style={[styles.whatsappButton, { marginTop: spacing.lg }]}
                />
              ) : null}
            </Card>
          </TouchableOpacity>
        ) : null}

        <Card style={[styles.sectionCard, { marginTop: spacing.lg }]}>
          <View style={styles.financialHeader}>
            <View style={styles.financialTitleWrap}>
              <Text style={[styles.cardTitle, { color: colors.foreground, fontFamily: typography.bodyStrong.fontFamily }]}>
                Resumo financeiro
              </Text>
              <Text style={[styles.cardSubtitle, { color: colors.mutedForeground, fontFamily: typography.caption.fontFamily }]}>
                Saldo do período selecionado
              </Text>
            </View>
            <View style={[styles.saldoBadge, { backgroundColor: colors.primarySoft, borderRadius: radius.sm }]}>
              <Text style={[styles.saldoBadgeText, { color: colors.primaryText, fontFamily: typography.caption.fontFamily }]}>
                {formatCurrency(resumo.saldo)}
              </Text>
            </View>
          </View>

          <PeriodFilter value={periodo} onChange={setPeriodo} />

          <View style={[styles.financialValues, { marginTop: spacing.lg }]}>
            <FinancialMetric
              icon="arrow-down-circle-outline"
              label="A receber"
              value={formatCurrency(resumo.aReceber)}
              color={colors.success}
              backgroundColor={colors.successSoft}
            />
            <FinancialMetric
              icon="arrow-up-circle-outline"
              label="A pagar"
              value={formatCurrency(resumo.aPagar)}
              color={colors.warning}
              backgroundColor={colors.warningSoft}
            />
          </View>

          <View style={[styles.progressTrack, { backgroundColor: colors.muted, borderRadius: radius.full }]}>
            <View
              style={[
                styles.progressReceive,
                {
                  backgroundColor: colors.primary,
                  borderRadius: radius.full,
                  width: `${percentualReceber}%`,
                },
              ]}
            />
          </View>
        </Card>

        <View style={styles.quickRow}>
          <QuickStat icon="people-outline" label="Clientes" value={clientes.length} />
          <QuickStat icon="calendar-outline" label="Hoje" value={agendamentosHoje} />
          <QuickStat icon="time-outline" label="Pendências" value={pendencias} />
        </View>

        <View style={styles.sectionHeader}>
          <Text style={[styles.sectionTitle, { color: colors.foreground, fontFamily: typography.subtitle.fontFamily }]}>
            Próximos agendamentos
          </Text>
          <TouchableOpacity
            accessibilityRole="button"
            accessibilityLabel="Ver todos os agendamentos"
            onPress={abrirAgenda}
            hitSlop={8}
          >
            <Text style={[styles.sectionLink, { color: colors.primaryText, fontFamily: typography.caption.fontFamily }]}>
              Ver todos
            </Text>
          </TouchableOpacity>
        </View>

        {proximos.length === 0 ? (
          <EmptyState
            icon="calendar-outline"
            title="Nenhum agendamento próximo"
            subtitle="Toque no botão + para agendar um horário"
            actionLabel="Ver agenda"
            onAction={abrirAgenda}
          />
        ) : (
          <View style={[styles.timeline, { borderTopColor: colors.border }]}>
            {proximos.map((agendamento, index) => {
              const cliente = getCliente(agendamento.clienteId);
              return (
                <TouchableOpacity
                  key={agendamento.id}
                  accessibilityRole="button"
                  accessibilityLabel={`Ver agendamento de ${cliente?.nome || 'cliente'}`}
                  activeOpacity={0.75}
                  onPress={() => abrirAgendamento(agendamento)}
                  style={[
                    styles.timelineItem,
                    {
                      borderBottomColor: colors.border,
                      borderBottomWidth: index === proximos.length - 1 ? 0 : 1,
                    },
                  ]}
                >
                  <Text style={[styles.timelineTime, { color: colors.foreground, fontFamily: typography.caption.fontFamily }]}>
                    {agendamento.hora}
                  </Text>
                  <View style={styles.timelineBody}>
                    <View style={styles.timelineTitleRow}>
                      <Text
                        numberOfLines={1}
                        style={[styles.timelineClient, { color: colors.foreground, fontFamily: typography.bodyStrong.fontFamily }]}
                      >
                        {cliente?.nome || 'Cliente'}
                      </Text>
                      <Text style={[styles.timelineValue, { color: colors.foreground, fontFamily: typography.caption.fontFamily }]}>
                        {formatCurrency(agendamento.valor)}
                      </Text>
                    </View>
                    <Text
                      numberOfLines={2}
                      style={[styles.timelineService, { color: colors.mutedForeground, fontFamily: typography.caption.fontFamily }]}
                    >
                      {descricaoServico(agendamento, formatAgendamentoServicos)}
                    </Text>
                    <View style={styles.timelineFooter}>
                      <StatusChip status={agendamento.status} />
                      {numeroWhatsApp(cliente?.telefone) ? (
                        <TouchableOpacity
                          accessibilityRole="button"
                          accessibilityLabel={`Enviar mensagem para ${cliente.nome} pelo WhatsApp`}
                          onPress={() => enviarWhatsApp(agendamento)}
                          style={({ pressed }) => [
                            styles.whatsappLink,
                            {
                              borderColor: colors.border,
                              borderRadius: radius.sm,
                              backgroundColor: pressed ? colors.muted : colors.card,
                            },
                          ]}
                        >
                          <Ionicons name="logo-whatsapp" size={17} color={colors.success} />
                          <Text style={[styles.whatsappLinkText, { color: colors.foreground, fontFamily: typography.micro.fontFamily }]}>
                            WhatsApp
                          </Text>
                        </TouchableOpacity>
                      ) : null}
                    </View>
                  </View>
                </TouchableOpacity>
              );
            })}
          </View>
        )}
      </ScrollView>
    </Screen>
  );
}

function FinancialMetric({ icon, label, value, color, backgroundColor }) {
  const { colors, radius, typography } = useTheme();
  return (
    <View style={styles.metric}>
      <View style={[styles.metricIcon, { backgroundColor, borderRadius: radius.full }]}>
        <Ionicons name={icon} size={18} color={color} />
      </View>
      <View style={styles.metricTextWrap}>
        <Text style={[styles.metricLabel, { color: colors.mutedForeground, fontFamily: typography.caption.fontFamily }]}>
          {label}
        </Text>
        <Text
          numberOfLines={1}
          adjustsFontSizeToFit
          minimumFontScale={0.75}
          style={[styles.metricValue, { color, fontFamily: typography.bodyStrong.fontFamily }]}
        >
          {value}
        </Text>
      </View>
    </View>
  );
}

function QuickStat({ icon, label, value }) {
  const { colors, radius, typography } = useTheme();
  return (
    <Card padding={12} style={styles.quickStat}>
      <View style={[styles.quickIcon, { backgroundColor: colors.primarySoft, borderRadius: radius.full }]}>
        <Ionicons name={icon} size={18} color={colors.primary} />
      </View>
      <Text style={[styles.quickValue, { color: colors.foreground, fontFamily: typography.subtitle.fontFamily }]}>
        {value}
      </Text>
      <Text
        numberOfLines={1}
        style={[styles.quickLabel, { color: colors.mutedForeground, fontFamily: typography.micro.fontFamily }]}
      >
        {label}
      </Text>
    </Card>
  );
}

function DashboardSkeleton() {
  const { colors, radius, spacing } = useTheme();
  return (
    <Screen>
      <ScrollView contentContainerStyle={[styles.content, { padding: spacing.lg }]}>
        <View style={styles.topbar}>
          <View style={styles.topbarText}>
            <Skeleton width={210} height={22} borderRadius={radius.sm} />
            <View style={{ height: spacing.sm }} />
            <Skeleton width={150} height={16} borderRadius={radius.sm} />
          </View>
          <Skeleton width={44} height={44} borderRadius={radius.full} />
        </View>
        <View style={[styles.skeletonCard, { marginTop: spacing.lg, backgroundColor: colors.card, borderRadius: radius.lg }]}>
          <Skeleton width="45%" height={18} />
          <View style={{ height: spacing.lg }} />
          <Skeleton width="70%" height={22} />
          <View style={{ height: spacing.sm }} />
          <Skeleton width="90%" height={16} />
        </View>
        <View style={[styles.skeletonCard, { marginTop: spacing.lg, backgroundColor: colors.card, borderRadius: radius.lg }]}>
          <Skeleton width="55%" height={22} />
          <View style={{ height: spacing.xl }} />
          <Skeleton width="100%" height={44} borderRadius={radius.md} />
        </View>
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: { flexGrow: 1 },
  topbar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  topbarText: { flex: 1, paddingRight: 12 },
  dateTitle: { fontSize: 18, lineHeight: 24 },
  topbarSubtitle: { fontSize: 14, marginTop: 2 },
  iconButton: { width: 44, height: 44, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  sectionCard: { width: '100%' },
  cardHeaderRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 },
  cardEyebrow: { fontSize: 14 },
  timePill: { flexDirection: 'row', alignItems: 'center', alignSelf: 'flex-start', paddingHorizontal: 10, paddingVertical: 6, marginTop: 14 },
  timePillText: { fontSize: 14, marginLeft: 5 },
  clientValueRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 12, marginTop: 16 },
  clientInfo: { flex: 1, minWidth: 0 },
  clientName: { fontSize: 18, lineHeight: 24 },
  serviceText: { fontSize: 14, lineHeight: 20, marginTop: 4 },
  valueText: { fontSize: 18, lineHeight: 24 },
  whatsappButton: { alignSelf: 'flex-start' },
  financialHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12, marginBottom: 14 },
  financialTitleWrap: { flex: 1 },
  cardTitle: { fontSize: 16, lineHeight: 24 },
  cardSubtitle: { fontSize: 14, lineHeight: 20, marginTop: 2 },
  saldoBadge: { paddingHorizontal: 10, paddingVertical: 6 },
  saldoBadgeText: { fontSize: 14 },
  financialValues: { flexDirection: 'row', gap: 12 },
  metric: { flex: 1, minWidth: 0 },
  metricIcon: { width: 34, height: 34, alignItems: 'center', justifyContent: 'center' },
  metricTextWrap: { marginTop: 7 },
  metricLabel: { fontSize: 13, lineHeight: 18 },
  metricValue: { fontSize: 16, lineHeight: 22, marginTop: 1 },
  progressTrack: { height: 8, overflow: 'hidden', marginTop: 18 },
  progressReceive: { height: 8, minWidth: 0 },
  quickRow: { flexDirection: 'row', gap: 8, marginTop: 16 },
  quickStat: { flex: 1, alignItems: 'center' },
  quickIcon: { width: 36, height: 36, alignItems: 'center', justifyContent: 'center' },
  quickValue: { fontSize: 18, lineHeight: 24, marginTop: 8 },
  quickLabel: { fontSize: 12, lineHeight: 16, marginTop: 2, textAlign: 'center' },
  sectionHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 28, marginBottom: 12 },
  sectionTitle: { fontSize: 18, lineHeight: 24 },
  sectionLink: { fontSize: 14 },
  timeline: { borderTopWidth: 1 },
  timelineItem: { flexDirection: 'row', alignItems: 'flex-start', paddingVertical: 16 },
  timelineTime: { width: 52, fontSize: 14, paddingTop: 2 },
  timelineBody: { flex: 1, minWidth: 0 },
  timelineTitleRow: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', gap: 8 },
  timelineClient: { flex: 1, fontSize: 16, lineHeight: 22 },
  timelineValue: { fontSize: 14, lineHeight: 20 },
  timelineService: { fontSize: 14, lineHeight: 20, marginTop: 2 },
  timelineFooter: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8, marginTop: 10 },
  whatsappLink: { minHeight: 44, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 12, borderWidth: 1 },
  whatsappLinkText: { fontSize: 12, marginLeft: 6 },
  skeletonCard: { width: '100%', padding: 20 },
});

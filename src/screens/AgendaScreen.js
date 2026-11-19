import React, { useMemo, useState } from 'react';
import { Pressable, SectionList, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';

import {
  Chip,
  EmptyState,
  Header,
  Screen,
  StatusChip,
  useTheme,
} from '../design-system';
import { useData } from '../context/DataContext';
import { useToast } from '../components/Toast';
import ContaPagaDialog from '../components/ContaPagaDialog';
import { formatCurrency, formatDateShortWeekday, todayISO } from '../utils/format';

function addDays(iso, days) {
  const d = new Date(iso + 'T00:00:00');
  d.setDate(d.getDate() + days);
  return d.toISOString().slice(0, 10);
}

const FILTROS = [
  { label: 'Próximos 7 dias', value: 'proximos' },
  { label: 'Hoje', value: 'hoje' },
  { label: 'Todos', value: 'todos' },
];

export default function AgendaScreen({ navigation }) {
  const {
    agendamentos,
    compromissos,
    contas,
    getCliente,
    formatAgendamentoServicos,
    updateAgendamento,
    marcarContaStatus,
  } = useData();
  const { showToast } = useToast();
  const { colors, radius, spacing, typography } = useTheme();
  const [filtro, setFiltro] = useState('proximos');
  const [concluirAlvo, setConcluirAlvo] = useState(null);

  // Conclui pela Agenda; quando há conta pendente com valor, pergunta se foi paga
  function abrirConcluir(agendamento) {
    if (agendamento.status !== 'agendado') return;
    const conta = contas.find(
      (c) =>
        c.agendamentoId === agendamento.id &&
        c.tipo === 'receber' &&
        c.status === 'pendente' &&
        Number(c.valor) > 0
    );
    if (!conta) {
      updateAgendamento(agendamento.id, { status: 'concluido' });
      showToast('Atendimento concluído');
      return;
    }
    setConcluirAlvo({ agendamentoId: agendamento.id, contaId: conta.id, valor: Number(conta.valor) });
  }

  function responderConcluir(pago) {
    const alvo = concluirAlvo;
    setConcluirAlvo(null);
    if (!alvo) return;
    updateAgendamento(alvo.agendamentoId, { status: 'concluido' });
    if (pago) {
      marcarContaStatus(alvo.contaId, 'quitado');
      showToast('Atendimento concluído · Pagamento registrado');
    } else {
      showToast('Atendimento concluído');
    }
  }

  const secoes = useMemo(() => {
    const hoje = todayISO();
    const semanaLimite = addDays(hoje, 7);

    let ags = [...agendamentos];
    let cps = [...compromissos];
    if (filtro === 'hoje') {
      ags = ags.filter((agendamento) => agendamento.data === hoje);
      cps = cps.filter((compromisso) => compromisso.data === hoje);
    } else if (filtro === 'proximos') {
      ags = ags.filter(
        (agendamento) =>
          agendamento.data >= hoje &&
          agendamento.data <= semanaLimite &&
          agendamento.status !== 'cancelado'
      );
      cps = cps.filter(
        (compromisso) => compromisso.data >= hoje && compromisso.data <= semanaLimite
      );
    }

    const grupos = {};
    ags.forEach((agendamento) => {
      if (!grupos[agendamento.data]) grupos[agendamento.data] = [];
      grupos[agendamento.data].push({
        tipo: 'agendamento',
        chave: `ag-${agendamento.id}`,
        horaOrdem: agendamento.hora,
        item: agendamento,
      });
    });
    cps.forEach((compromisso) => {
      if (!grupos[compromisso.data]) grupos[compromisso.data] = [];
      grupos[compromisso.data].push({
        tipo: 'compromisso',
        chave: `cp-${compromisso.id}`,
        horaOrdem: compromisso.horaInicio,
        item: compromisso,
      });
    });

    return Object.keys(grupos)
      .sort()
      .map((data) => ({
        title: data,
        data: grupos[data].sort((a, b) =>
          String(a.horaOrdem).localeCompare(String(b.horaOrdem))
        ),
      }));
  }, [agendamentos, compromissos, filtro]);

  return (
    <Screen>
      <SectionList
        sections={secoes}
        keyExtractor={(item) => item.chave}
        contentContainerStyle={[
          styles.content,
          {
            paddingHorizontal: spacing.lg,
            paddingTop: spacing.sm,
            paddingBottom: spacing.giant,
          },
        ]}
        stickySectionHeadersEnabled={false}
        showsVerticalScrollIndicator={false}
        ListHeaderComponent={
          <View>
            <Header title="Agenda" subtitle="Seus horários em um só lugar" />
            <View
              style={[
                styles.filters,
                {
                  gap: spacing.sm,
                  marginTop: spacing.sm,
                  marginBottom: spacing.md,
                },
              ]}
            >
              {FILTROS.map((option) => (
                <Chip
                  key={option.value}
                  label={option.label}
                  selected={filtro === option.value}
                  onPress={() => setFiltro(option.value)}
                />
              ))}
            </View>
          </View>
        }
        ListEmptyComponent={
          <View style={[styles.empty, { paddingTop: spacing.xxl }]}>
            <EmptyState
              icon="calendar-outline"
              title="Nenhum agendamento"
              subtitle="Toque no botão + para agendar um horário"
            />
          </View>
        }
        renderSectionHeader={({ section }) => (
          <View
            style={[
              styles.sectionHeader,
              {
                borderBottomColor: colors.border,
                paddingTop: spacing.xxl,
                paddingBottom: spacing.md,
              },
            ]}
          >
            <Text
              style={[
                styles.sectionTitle,
                typography.subtitle,
                { color: colors.foreground },
              ]}
            >
              {formatDateShortWeekday(section.title)}
            </Text>
            <Text
              style={[
                styles.sectionCount,
                typography.micro,
                { color: colors.mutedForeground },
              ]}
            >
              {section.data.length} {section.data.length === 1 ? 'item' : 'itens'}
            </Text>
          </View>
        )}
        renderItem={({ item }) =>
          item.tipo === 'compromisso' ? (
            <CompromissoItem
              compromisso={item.item}
              onPress={() =>
                navigation.navigate('CompromissoForm', { compromissoId: item.item.id })
              }
            />
          ) : (
            <AgendamentoItem
              agendamento={item.item}
              getCliente={getCliente}
              formatAgendamentoServicos={formatAgendamentoServicos}
              onConcluir={() => abrirConcluir(item.item)}
              onPress={() =>
                navigation.navigate('AgendamentoForm', { agendamentoId: item.item.id })
              }
            />
          )
        }
      />

      <AgendaActionsBar
        onAgendamento={() => navigation.navigate('AgendamentoForm', { agendamentoId: null })}
        onCompromisso={() => navigation.navigate('CompromissoForm', { compromissoId: null })}
      />

      <ContaPagaDialog
        visible={concluirAlvo !== null}
        valor={concluirAlvo ? concluirAlvo.valor : 0}
        title="Concluir atendimento?"
        subtitle="O horário será marcado como concluído."
        labelPago="Concluir · Pago"
        labelPendente="Concluir · Ainda não pago"
        onDismiss={() => setConcluirAlvo(null)}
        onResponder={responderConcluir}
      />
    </Screen>
  );
}

function AgendaActionsBar({ onAgendamento, onCompromisso }) {
  const { colors, gradientBrand, radius, spacing } = useTheme();

  return (
    <View
      style={[
        styles.actionsBar,
        { right: spacing.xl, bottom: spacing.xl, gap: spacing.md, zIndex: 10 },
      ]}
    >
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Novo compromisso (bloquear horário)"
        onPress={onCompromisso}
        hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
        style={({ pressed }) => [
          styles.compromissoButton,
          {
            backgroundColor: pressed ? colors.muted : colors.card,
            borderColor: colors.border,
            borderRadius: radius.full,
            width: spacing.huge + 8,
            height: spacing.huge + 8,
          },
        ]}
      >
        <Ionicons name="lock-closed-outline" size={22} color={colors.mutedForeground} />
      </Pressable>

      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Novo agendamento"
        onPress={onAgendamento}
        style={({ pressed }) => [{ opacity: pressed ? 0.85 : 1 }]}
      >
        <LinearGradient
          colors={gradientBrand}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={[
            styles.newButtonGradient,
            { borderRadius: radius.full, width: spacing.giant, height: spacing.giant },
          ]}
        >
          <Ionicons name="add" size={spacing.xxxl} color={colors.primaryForeground} />
        </LinearGradient>
      </Pressable>
    </View>
  );
}

function AgendamentoItem({ agendamento, getCliente, formatAgendamentoServicos, onConcluir, onPress }) {
  const { colors, radius, spacing, typography } = useTheme();
  const cliente = getCliente(agendamento.clienteId);

  return (
    <TouchableOpacity
      accessibilityRole="button"
      accessibilityLabel={`Abrir agendamento de ${cliente ? cliente.nome : 'cliente removido'}`}
      activeOpacity={0.75}
      onPress={onPress}
      style={({ pressed }) => [
        styles.agendamentoRow,
        {
          backgroundColor: pressed ? colors.muted : colors.card,
          borderColor: colors.border,
          borderRadius: radius.lg,
          padding: spacing.lg,
          marginTop: spacing.md,
        },
      ]}
    >
      <View
        style={[
          styles.timeColumn,
          {
            backgroundColor: colors.primarySoft,
            borderRadius: radius.sm,
            minWidth: spacing.huge,
            paddingVertical: spacing.xs,
            paddingHorizontal: spacing.sm,
          },
        ]}
      >
        <Text
          style={[
            styles.timeText,
            typography.caption,
            { color: colors.primaryText },
          ]}
        >
          {agendamento.hora}
        </Text>
      </View>

      <View style={[styles.itemBody, { marginLeft: spacing.md }]}>
        <View style={[styles.itemTitleRow, { gap: spacing.sm }]}>
          <Text
            numberOfLines={1}
            style={[
              styles.clientName,
              typography.bodyStrong,
              { color: colors.foreground },
            ]}
          >
            {cliente ? cliente.nome : 'Cliente removido'}
          </Text>
          <Text
            style={[
              styles.value,
              typography.caption,
              { color: colors.foreground },
            ]}
          >
            {formatCurrency(agendamento.valor)}
          </Text>
        </View>
        <Text
          numberOfLines={2}
          style={[
            styles.service,
            typography.caption,
            { color: colors.mutedForeground, marginTop: spacing.xs },
          ]}
        >
          {formatAgendamentoServicos(agendamento)}
          {agendamento.duracao ? ` · ${agendamento.duracao} min` : ''}
        </Text>
        <View style={[styles.itemFooter, { marginTop: spacing.md }]}>
          <StatusChip status={agendamento.status} />
          <View style={[styles.itemFooterActions, { gap: spacing.md }]}>
            {agendamento.status === 'agendado' ? (
              <TouchableOpacity
                accessibilityRole="button"
                accessibilityLabel="Concluir atendimento"
                onPress={onConcluir}
                hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                style={[styles.concluirBtn, { backgroundColor: colors.successSoft, borderRadius: radius.full }]}
                activeOpacity={0.75}
              >
                <Ionicons name="checkmark" size={18} color={colors.success} />
              </TouchableOpacity>
            ) : null}
            <Ionicons name="chevron-forward" size={18} color={colors.mutedForeground} />
          </View>
        </View>
      </View>
    </TouchableOpacity>
  );
}

function CompromissoItem({ compromisso, onPress }) {
  const { colors, radius, spacing, typography } = useTheme();

  return (
    <TouchableOpacity
      accessibilityRole="button"
      accessibilityLabel={`Abrir compromisso ${compromisso.titulo}`}
      activeOpacity={0.75}
      onPress={onPress}
      style={({ pressed }) => [
        styles.compromissoRow,
        {
          backgroundColor: pressed ? colors.muted : colors.muted,
          borderColor: colors.border,
          borderRadius: radius.lg,
          padding: spacing.lg,
          marginTop: spacing.md,
        },
      ]}
    >
      <View
        style={[
          styles.compromissoIcon,
          {
            backgroundColor: colors.warningSoft,
            borderRadius: radius.full,
            width: spacing.huge,
            height: spacing.huge,
          },
        ]}
      >
        <Ionicons name="lock-closed" size={17} color={colors.warning} />
      </View>
      <View style={[styles.itemBody, { marginLeft: spacing.md }]}>
        <Text
          numberOfLines={1}
          style={[
            styles.clientName,
            typography.bodyStrong,
            { color: colors.foreground },
          ]}
        >
          {compromisso.titulo}
        </Text>
        <Text
          style={[
            styles.service,
            typography.caption,
            { color: colors.mutedForeground, marginTop: spacing.xs },
          ]}
        >
          {compromisso.horaInicio} – {compromisso.horaFim}
        </Text>
        <View
          style={[
            styles.unavailableBadge,
            {
              backgroundColor: colors.warningSoft,
              borderRadius: radius.full,
              paddingHorizontal: spacing.sm,
              paddingVertical: spacing.xs,
              marginTop: spacing.sm,
            },
          ]}
        >
          <Text
            style={[
              styles.unavailableText,
              typography.micro,
              { color: colors.warning },
            ]}
          >
            Indisponível
          </Text>
        </View>
      </View>
      <Ionicons name="chevron-forward" size={18} color={colors.mutedForeground} />
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  content: {},
  filters: { flexDirection: 'row', flexWrap: 'wrap' },
  empty: {},
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderBottomWidth: 1,
  },
  sectionTitle: {},
  sectionCount: {},
  agendamentoRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    borderWidth: 1,
  },
  timeColumn: { alignItems: 'center' },
  timeText: {},
  itemBody: { flex: 1, minWidth: 0 },
  itemTitleRow: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between' },
  clientName: { flex: 1 },
  value: {},
  service: {},
  itemFooter: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  itemFooterActions: { flexDirection: 'row', alignItems: 'center' },
  concluirBtn: { width: 32, height: 32, alignItems: 'center', justifyContent: 'center' },
  compromissoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderStyle: 'dashed',
  },
  compromissoIcon: { alignItems: 'center', justifyContent: 'center' },
  unavailableBadge: { alignSelf: 'flex-start' },
  unavailableText: {},
  actionsBar: { position: 'absolute', alignItems: 'center', flexDirection: 'row' },
  compromissoButton: {
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  newButtonGradient: { alignItems: 'center', justifyContent: 'center' },
});

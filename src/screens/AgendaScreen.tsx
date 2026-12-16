import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Pressable, SectionList, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';

import {
  Chip,
  EmptyState,
  Screen,
  StatusChip,
  useTheme,
} from '../design-system';
import { useData } from '../context/DataContext';
import { useToast } from '../components/Toast';
import ContaPagaDialog from '../components/ContaPagaDialog';
import SelectField from '../components/SelectField';
import FiltrosAtivos, { type ChipAtivo } from '../features/filtros/FiltrosAtivos';
import FiltrosSheet from '../features/filtros/FiltrosSheet';
import FiltrosSalvosSheet from '../features/filtros/FiltrosSalvosSheet';
import { useFiltrosSalvos } from '../features/filtros/useFiltrosSalvos';
import { useGuardaAcao } from '../features/fechamento/useGuardaAcao';
import {
  AGENDA_VAZIO,
  agendaDeCriterios,
  agendaTemFiltro,
  criteriosDeAgenda,
  type CriteriosAgenda,
} from '../features/filtros/criterios';
import { formatCurrency, formatDateShortWeekday } from '../utils/format';
import type { Agendamento, Compromisso } from '../types/entities';
import type { StackParamList } from '../types/navigation';

type Props = NativeStackScreenProps<StackParamList, 'Agenda'>;

const STATUS_FILTRO = [
  { label: 'Agendados', value: 'agendado', singular: 'Agendado' },
  { label: 'Concluídos', value: 'concluido', singular: 'Concluído' },
  { label: 'Cancelados', value: 'cancelado', singular: 'Cancelado' },
  { label: 'Faltou', value: 'faltou', singular: 'Faltou' },
];

type LinhaAgenda =
  | { tipo: 'agendamento'; hora: string; agendamento: Agendamento }
  | { tipo: 'compromisso'; hora: string; compromisso: Compromisso };

function chaveOrdem(data: string, hora: string) {
  return `${data} ${hora}`;
}

export default function AgendaScreen({ navigation }: Props) {
  const {
    agendamentos,
    compromissos,
    contas,
    clientes,
    servicos,
    pacotesVendidos,
    getCliente,
    getServico,
    nomePacoteVenda,
    formatAgendamentoServicos,
    usosPacoteDoAgendamento,
    updateAgendamento,
    marcarContaStatus,
  } = useData();
  const { showToast } = useToast();
  const { colors, radius, spacing, typography } = useTheme();

  const [criterios, setCriterios] = useState<CriteriosAgenda>(AGENDA_VAZIO);
  const [sheetFiltros, setSheetFiltros] = useState(false);
  const [sheetSalvos, setSheetSalvos] = useState(false);
  const [concluirAlvo, setConcluirAlvo] = useState<{
    agendamentoId: string;
    contaId: string;
    valor: number;
  } | null>(null);

  const filtros = useFiltrosSalvos('agenda');
  const { bloqueadoAgora } = useGuardaAcao();
  const padraoAplicado = useRef(false);

  useEffect(() => {
    if (padraoAplicado.current) return;
    if (!filtros.padrao) return;
    padraoAplicado.current = true;
    setCriterios(agendaDeCriterios(filtros.padrao.criterios));
  }, [filtros.padrao]);

  const filtroAtivo = agendaTemFiltro(criterios);

  const listaFiltrada = useMemo(() => {
    return agendamentos.filter((agendamento) => {
      if (criterios.status.length > 0 && !criterios.status.includes(agendamento.status)) {
        return false;
      }
      if (criterios.clienteId && agendamento.clienteId !== criterios.clienteId) return false;
      if (
        criterios.servicoId &&
        !(Array.isArray(agendamento.servicos) && agendamento.servicos.includes(criterios.servicoId))
      ) {
        return false;
      }
      if (criterios.pacoteVendaId) {
        const usos = usosPacoteDoAgendamento(agendamento);
        if (!usos.some((uso) => uso.pacoteVendaId === criterios.pacoteVendaId)) return false;
      }
      return true;
    });
  }, [agendamentos, criterios, usosPacoteDoAgendamento]);

  const secoes = useMemo(() => {
    const grupos: Record<string, LinhaAgenda[]> = {};

    listaFiltrada.forEach((agendamento) => {
      if (!grupos[agendamento.data]) grupos[agendamento.data] = [];
      grupos[agendamento.data].push({
        tipo: 'agendamento',
        hora: agendamento.hora,
        agendamento,
      });
    });

    // Compromissos não têm status/cliente/serviço: só entram na visão sem filtros.
    if (!filtroAtivo) {
      compromissos.forEach((compromisso) => {
        if (!grupos[compromisso.data]) grupos[compromisso.data] = [];
        grupos[compromisso.data].push({
          tipo: 'compromisso',
          hora: compromisso.horaInicio,
          compromisso,
        });
      });
    }

    return Object.keys(grupos)
      .sort((a, b) => b.localeCompare(a))
      .map((data) => ({
        title: data,
        data: grupos[data].sort((a, b) => chaveOrdem(data, b.hora).localeCompare(chaveOrdem(data, a.hora))),
      }));
  }, [listaFiltrada, compromissos, filtroAtivo]);

  const chips = useMemo<ChipAtivo[]>(() => {
    const saida: ChipAtivo[] = [];
    criterios.status.forEach((status) => {
      const meta = STATUS_FILTRO.find((s) => s.value === status);
      saida.push({ chave: `status:${status}`, label: meta ? meta.singular : status });
    });
    if (criterios.clienteId) {
      saida.push({
        chave: 'cliente',
        label: `Cliente: ${getCliente(criterios.clienteId)?.nome || 'removida'}`,
      });
    }
    if (criterios.servicoId) {
      saida.push({
        chave: 'servico',
        label: `Serviço: ${getServico(criterios.servicoId)?.nome || 'removido'}`,
      });
    }
    if (criterios.pacoteVendaId) {
      const venda = pacotesVendidos.find((v) => v.id === criterios.pacoteVendaId);
      saida.push({
        chave: 'pacote',
        label: `Pacote: ${venda ? nomePacoteVenda(venda) : 'removido'}`,
      });
    }
    return saida;
  }, [
    criterios,
    getCliente,
    getServico,
    pacotesVendidos,
    nomePacoteVenda,
  ]);

  const filtrosAplicados =
    criterios.status.length +
    (criterios.clienteId ? 1 : 0) +
    (criterios.servicoId ? 1 : 0) +
    (criterios.pacoteVendaId ? 1 : 0);

  function removerChip(chave: string) {
    if (chave.startsWith('status:')) {
      const status = chave.slice('status:'.length);
      setCriterios((prev) => ({
        ...prev,
        status: prev.status.filter((s) => s !== status),
      }));
      return;
    }
    if (chave === 'cliente') setCriterios((prev) => ({ ...prev, clienteId: null }));
    if (chave === 'servico') setCriterios((prev) => ({ ...prev, servicoId: null }));
    if (chave === 'pacote') setCriterios((prev) => ({ ...prev, pacoteVendaId: null }));
  }

  function alternarStatus(status: string) {
    setCriterios((prev) => ({
      ...prev,
      status: prev.status.includes(status)
        ? prev.status.filter((s) => s !== status)
        : [...prev.status, status],
    }));
  }

  function limparTudo() {
    setCriterios(AGENDA_VAZIO);
  }

  function abrirConcluir(agendamento: Agendamento) {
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
    setConcluirAlvo({
      agendamentoId: agendamento.id,
      contaId: conta.id,
      valor: Number(conta.valor),
    });
  }

  function responderConcluir(pago: boolean) {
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

  const opcoesCliente = useMemo(
    () => [
      { label: 'Todas', value: '' },
      ...clientes
        .slice()
        .sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'))
        .map((c) => ({ label: c.nome, value: c.id })),
    ],
    [clientes]
  );

  const opcoesServico = useMemo(
    () => [
      { label: 'Todos', value: '' },
      ...servicos
        .slice()
        .sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'))
        .map((s) => ({ label: s.nome, value: s.id })),
    ],
    [servicos]
  );

  const opcoesPacote = useMemo(
    () => [
      { label: 'Todos', value: '' },
      ...pacotesVendidos
        .slice()
        .sort((a, b) => b.vendidoEm.localeCompare(a.vendidoEm))
        .map((v) => ({
          label: `${nomePacoteVenda(v)} · ${getCliente(v.clienteId)?.nome || 'cliente removida'}`,
          value: v.id,
        })),
    ],
    [pacotesVendidos, nomePacoteVenda, getCliente]
  );

  return (
    <Screen>
      <SectionList
        sections={secoes}
        keyExtractor={(item) =>
          item.tipo === 'agendamento' ? `ag-${item.agendamento.id}` : `cp-${item.compromisso.id}`
        }
        contentContainerStyle={{
          paddingHorizontal: spacing.lg,
          paddingTop: spacing.lg,
          paddingBottom: spacing.giant,
        }}
        stickySectionHeadersEnabled={false}
        showsVerticalScrollIndicator={false}
        ListHeaderComponent={
          <FiltrosAtivos
            chips={chips}
            onRemover={removerChip}
            total={listaFiltrada.length}
            totalLabel="agendamento"
            onLimpar={limparTudo}
            onAbrirFiltros={() => setSheetFiltros(true)}
            onAbrirSalvos={() => setSheetSalvos(true)}
            filtrosAplicados={filtrosAplicados}
            salvosCount={filtros.salvos.length}
            padraoNome={filtros.padrao?.nome ?? null}
          />
        }
        ListEmptyComponent={
          <View style={{ paddingTop: spacing.xxl }}>
            <EmptyState
              icon="calendar-outline"
              title={filtroAtivo ? 'Nenhum agendamento com esses filtros' : 'Nenhum agendamento'}
              subtitle={
                filtroAtivo
                  ? 'Ajuste ou limpe os filtros para ver mais resultados.'
                  : 'Toque no botão + para agendar um horário'
              }
              actionLabel={filtroAtivo ? 'Limpar filtros' : undefined}
              onAction={filtroAtivo ? limparTudo : undefined}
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
            <Text style={[typography.subtitle, { color: colors.foreground }]}>
              {formatDateShortWeekday(section.title)}
            </Text>
            <Text style={[typography.micro, { color: colors.mutedForeground }]}>
              {section.data.length} {section.data.length === 1 ? 'item' : 'itens'}
            </Text>
          </View>
        )}
        renderItem={({ item }) =>
          item.tipo === 'compromisso' ? (
            <CompromissoItem
              compromisso={item.compromisso}
              onPress={() =>
                navigation.navigate('CompromissoForm', { compromissoId: item.compromisso.id })
              }
            />
          ) : (
            <AgendamentoItem
              agendamento={item.agendamento}
              clienteNome={getCliente(item.agendamento.clienteId)?.nome ?? 'Cliente removido'}
              servicosTexto={formatAgendamentoServicos(item.agendamento)}
              onConcluir={() => abrirConcluir(item.agendamento)}
              onPress={() =>
                navigation.navigate('AgendamentoForm', { agendamentoId: item.agendamento.id })
              }
            />
          )
        }
      />

      <AgendaActionsBar
        onAgendamento={() => {
          if (bloqueadoAgora()) return;
          navigation.navigate('AgendamentoForm', { agendamentoId: null });
        }}
        onCompromisso={() => {
          if (bloqueadoAgora()) return;
          navigation.navigate('CompromissoForm', { compromissoId: null });
        }}
      />

      <FiltrosSheet
        visible={sheetFiltros}
        title="Filtrar agenda"
        onClose={() => setSheetFiltros(false)}
      >
        <Text style={[typography.caption, { color: colors.mutedForeground }]}>Status</Text>
        <View style={[styles.chipRow, { gap: spacing.sm, marginTop: spacing.sm }]}>
          {STATUS_FILTRO.map((status) => (
            <Chip
              key={status.value}
              label={status.label}
              selected={criterios.status.includes(status.value)}
              onPress={() => alternarStatus(status.value)}
            />
          ))}
        </View>

        <View style={{ marginTop: spacing.lg }}>
          <SelectField
            label="Cliente"
            value={criterios.clienteId ?? ''}
            options={opcoesCliente}
            onSelect={(valor: string) =>
              setCriterios((prev) => ({ ...prev, clienteId: valor || null }))
            }
            placeholder="Todas as clientes"
          />
          <SelectField
            label="Serviço"
            value={criterios.servicoId ?? ''}
            options={opcoesServico}
            onSelect={(valor: string) =>
              setCriterios((prev) => ({ ...prev, servicoId: valor || null }))
            }
            placeholder="Todos os serviços"
          />
          <SelectField
            label="Pacote"
            value={criterios.pacoteVendaId ?? ''}
            options={opcoesPacote}
            onSelect={(valor: string) =>
              setCriterios((prev) => ({ ...prev, pacoteVendaId: valor || null }))
            }
            placeholder="Todos os pacotes"
          />
        </View>

        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Limpar filtros"
          onPress={limparTudo}
          style={{ alignItems: 'center', paddingVertical: spacing.md }}
        >
          <Text style={[typography.caption, { color: colors.primaryText }]}>Limpar tudo</Text>
        </Pressable>
      </FiltrosSheet>

      <FiltrosSalvosSheet
        visible={sheetSalvos}
        onClose={() => setSheetSalvos(false)}
        salvos={filtros.salvos}
        podeSalvar={filtroAtivo}
        onAplicar={(filtro) => {
          setCriterios(agendaDeCriterios(filtro.criterios));
          setSheetSalvos(false);
          showToast(`Filtro "${filtro.nome}" aplicado`);
        }}
        onSalvarAtual={(nome) => {
          filtros.salvar(nome, criteriosDeAgenda(criterios));
          showToast('Filtro salvo');
        }}
        onRenomear={(id, nome) => {
          filtros.renomear(id, nome);
          showToast('Filtro renomeado');
        }}
        onExcluir={(id) => {
          filtros.excluir(id);
          showToast('Filtro excluído', 'info');
        }}
        onDefinirPadrao={(id) => {
          filtros.definirPadrao(id);
          showToast('Filtro padrão atualizado');
        }}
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

interface AgendamentoItemProps {
  agendamento: Agendamento;
  clienteNome: string;
  servicosTexto: string;
  onConcluir: () => void;
  onPress: () => void;
}

function AgendamentoItem({
  agendamento,
  clienteNome,
  servicosTexto,
  onConcluir,
  onPress,
}: AgendamentoItemProps) {
  const { colors, radius, spacing, typography } = useTheme();

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`Abrir agendamento de ${clienteNome}`}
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
        <Text style={[typography.caption, { color: colors.primaryText }]}>{agendamento.hora}</Text>
      </View>

      <View style={[styles.itemBody, { marginLeft: spacing.md }]}>
        <View style={[styles.itemTitleRow, { gap: spacing.sm }]}>
          <Text
            numberOfLines={1}
            style={[styles.clientName, typography.bodyStrong, { color: colors.foreground }]}
          >
            {clienteNome}
          </Text>
          <Text style={[typography.caption, { color: colors.foreground }]}>
            {formatCurrency(agendamento.valor)}
          </Text>
        </View>
        <Text
          numberOfLines={2}
          style={[
            typography.caption,
            { color: colors.mutedForeground, marginTop: spacing.xs },
          ]}
        >
          {servicosTexto}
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
                style={[
                  styles.concluirBtn,
                  { backgroundColor: colors.successSoft, borderRadius: radius.full },
                ]}
                activeOpacity={0.75}
              >
                <Ionicons name="checkmark" size={18} color={colors.success} />
              </TouchableOpacity>
            ) : null}
            <Ionicons name="chevron-forward" size={18} color={colors.mutedForeground} />
          </View>
        </View>
      </View>
    </Pressable>
  );
}

function CompromissoItem({
  compromisso,
  onPress,
}: {
  compromisso: Compromisso;
  onPress: () => void;
}) {
  const { colors, radius, spacing, typography } = useTheme();

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`Abrir compromisso ${compromisso.titulo}`}
      onPress={onPress}
      style={({ pressed }) => [
        styles.compromissoRow,
        {
          backgroundColor: pressed ? colors.card : colors.muted,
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
          style={[styles.clientName, typography.bodyStrong, { color: colors.foreground }]}
        >
          {compromisso.titulo}
        </Text>
        <Text style={[typography.caption, { color: colors.mutedForeground, marginTop: spacing.xs }]}>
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
          <Text style={[typography.micro, { color: colors.warning }]}>Indisponível</Text>
        </View>
      </View>
      <Ionicons name="chevron-forward" size={18} color={colors.mutedForeground} />
    </Pressable>
  );
}

function AgendaActionsBar({
  onAgendamento,
  onCompromisso,
}: {
  onAgendamento: () => void;
  onCompromisso: () => void;
}) {
  const { colors, gradientBrand, radius, spacing } = useTheme();

  return (
    <View
      style={[styles.actionsBar, { right: spacing.xl, bottom: spacing.xl, gap: spacing.md }]}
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

const styles = StyleSheet.create({
  chipRow: { flexDirection: 'row', flexWrap: 'wrap' },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderBottomWidth: 1,
  },
  agendamentoRow: { flexDirection: 'row', alignItems: 'flex-start', borderWidth: 1 },
  timeColumn: { alignItems: 'center' },
  itemBody: { flex: 1, minWidth: 0 },
  itemTitleRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
  },
  clientName: { flex: 1 },
  itemFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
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
  actionsBar: { position: 'absolute', alignItems: 'center', flexDirection: 'row', zIndex: 10 },
  compromissoButton: { borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  newButtonGradient: { alignItems: 'center', justifyContent: 'center' },
});

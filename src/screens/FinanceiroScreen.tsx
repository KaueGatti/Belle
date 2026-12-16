import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Modal, Pressable, SectionList, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';

import {
  Button,
  Chip,
  DateField,
  EmptyState,
  PeriodFilter,
  Screen,
  StatusChip,
  useTheme,
} from '../design-system';
import { useToast } from '../components/Toast';
import { useData } from '../context/DataContext';
import Input from '../components/Input';
import SelectField from '../components/SelectField';
import Fab from '../components/Fab';
import FiltrosAtivos, { type ChipAtivo } from '../features/filtros/FiltrosAtivos';
import FiltrosSheet from '../features/filtros/FiltrosSheet';
import FiltrosSalvosSheet from '../features/filtros/FiltrosSalvosSheet';
import { useFiltrosSalvos } from '../features/filtros/useFiltrosSalvos';
import { useGuardaAcao } from '../features/fechamento/useGuardaAcao';
import {
  FINANCEIRO_VAZIO,
  criteriosDeFinanceiro,
  financeiroDeCriterios,
  financeiroTemFiltro,
  type AgruparFinanceiro,
  type CriteriosFinanceiro,
} from '../features/filtros/criterios';
import {
  contaInPeriodo,
  formatCurrency,
  formatDateBR,
  formatDateShortWeekday,
  maskCurrencyInput,
  parseCurrencyInput,
  todayISO,
} from '../utils/format';
import type { Conta } from '../types/entities';
import type { StackParamList } from '../types/navigation';

type Props = NativeStackScreenProps<StackParamList, 'Financeiro'>;
type TipoConta = 'receber' | 'pagar';

const STATUS_FILTRO = [
  { label: 'Atrasados', value: 'atrasado', singular: 'Atrasado' },
  { label: 'Pendentes', value: 'pendente', singular: 'Pendente' },
  { label: 'Pago/Recebido', value: 'quitado', singular: 'Pago/Recebido' },
];

const PERIODO_LABEL: Record<string, string> = {
  hoje: 'Hoje',
  ontem: 'Ontem',
  amanha: 'Amanhã',
  semana: 'Essa semana',
  mes: 'Esse mês',
  custom: 'Período',
};

function estaAtrasada(conta: Conta, hoje: string) {
  return conta.status === 'pendente' && Boolean(conta.vencimento) && conta.vencimento < hoje;
}

// Data que ordena/agrupa: pagamento quando quitada, vencimento quando pendente.
function dataReferencia(conta: Conta) {
  if (conta.status === 'quitado') return conta.dataPagamento || conta.vencimento || '';
  return conta.vencimento || '';
}

function rotuloMes(chave: string) {
  const [ano, mes] = chave.split('-').map(Number);
  const nome = new Date(ano, (mes || 1) - 1, 1).toLocaleDateString('pt-BR', {
    month: 'long',
    year: 'numeric',
  });
  return nome.charAt(0).toUpperCase() + nome.slice(1);
}

export default function FinanceiroScreen({ navigation }: Props) {
  const {
    contas,
    centrosCusto,
    clientes,
    pagarConta,
    marcarContaStatus,
  } = useData();
  const { showToast } = useToast();
  const { colors, radius, spacing, typography } = useTheme();

  const [tipo, setTipo] = useState<TipoConta>('receber');
  const [criterios, setCriterios] = useState<CriteriosFinanceiro>(FINANCEIRO_VAZIO);
  const [sheetFiltros, setSheetFiltros] = useState(false);
  const [sheetSalvos, setSheetSalvos] = useState(false);

  const [pagamento, setPagamento] = useState<Conta | null>(null);
  const [pagamentoTexto, setPagamentoTexto] = useState('');
  const [pagamentoData, setPagamentoData] = useState(todayISO());
  const [erroPagamento, setErroPagamento] = useState('');

  const filtros = useFiltrosSalvos('financeiro');
  const { bloqueadoAgora } = useGuardaAcao();
  const padraoAplicado = useRef(false);

  useEffect(() => {
    if (padraoAplicado.current) return;
    if (!filtros.padrao) return;
    padraoAplicado.current = true;
    setCriterios(financeiroDeCriterios(filtros.padrao.criterios));
  }, [filtros.padrao]);

  const hoje = todayISO();
  const filtroAtivo = financeiroTemFiltro(criterios);

  const listaFiltrada = useMemo(() => {
    return contas
      .filter((conta) => {
        if (conta.tipo !== tipo) return false;
        if (criterios.clienteId && conta.clienteId !== criterios.clienteId) return false;
        if (criterios.centroCustoId && conta.centroCustoId !== criterios.centroCustoId) return false;
        if (criterios.periodo && !contaInPeriodo(conta, criterios.periodo)) return false;
        if (criterios.status.length > 0) {
          const marcas: string[] = [];
          if (estaAtrasada(conta, hoje)) marcas.push('atrasado');
          if (conta.status === 'pendente') marcas.push('pendente');
          if (conta.status === 'quitado') marcas.push('quitado');
          if (!criterios.status.some((s) => marcas.includes(s))) return false;
        }
        return true;
      })
      .sort((a, b) => dataReferencia(b).localeCompare(dataReferencia(a)));
  }, [contas, tipo, criterios, hoje]);

  const totais = useMemo(() => {
    const somaValor = listaFiltrada.reduce((s, c) => s + Number(c.valor || 0), 0);
    const pendente = listaFiltrada
      .filter((c) => c.status === 'pendente')
      .reduce((s, c) => s + (Number(c.valor || 0) - Number(c.valorPago || 0)), 0);
    const atrasado = listaFiltrada
      .filter((c) => estaAtrasada(c, hoje))
      .reduce((s, c) => s + (Number(c.valor || 0) - Number(c.valorPago || 0)), 0);
    const quitado = listaFiltrada
      .filter((c) => c.status === 'quitado')
      .reduce((s, c) => s + Number(c.valor || 0), 0);
    return { somaValor, pendente, atrasado, quitado };
  }, [listaFiltrada, hoje]);

  const secoes = useMemo(() => {
    const grupos: Record<string, Conta[]> = {};
    listaFiltrada.forEach((conta) => {
      const referencia = dataReferencia(conta);
      const chave =
        criterios.agrupar === 'mes' ? referencia.slice(0, 7) : referencia || 'sem-data';
      if (!grupos[chave]) grupos[chave] = [];
      grupos[chave].push(conta);
    });
    return Object.keys(grupos)
      .sort((a, b) => b.localeCompare(a))
      .map((chave) => ({
        title: chave,
        data: grupos[chave],
        total: grupos[chave].reduce((s, c) => s + Number(c.valor || 0), 0),
      }));
  }, [listaFiltrada, criterios.agrupar]);

  const acaoLabel = tipo === 'pagar' ? 'Pago' : 'Recebido';
  const quitadoCor = tipo === 'pagar' ? colors.destructive : colors.success;
  const quitadoFundo = tipo === 'pagar' ? colors.destructiveSoft : colors.successSoft;
  const tituloTipo = tipo === 'pagar' ? 'A pagar' : 'A receber';

  const chips = useMemo<ChipAtivo[]>(() => {
    const saida: ChipAtivo[] = [];
    criterios.status.forEach((status) => {
      const meta = STATUS_FILTRO.find((s) => s.value === status);
      saida.push({ chave: `status:${status}`, label: meta ? meta.singular : status });
    });
    if (criterios.clienteId) {
      const cliente = clientes.find((c) => c.id === criterios.clienteId);
      saida.push({ chave: 'cliente', label: `Cliente: ${cliente?.nome || 'removida'}` });
    }
    if (criterios.centroCustoId) {
      const centro = centrosCusto.find((c) => c.id === criterios.centroCustoId);
      saida.push({ chave: 'categoria', label: `Categoria: ${centro?.nome || 'removida'}` });
    }
    if (criterios.periodo) {
      saida.push({
        chave: 'periodo',
        label: PERIODO_LABEL[criterios.periodo.key] || 'Período',
      });
    }
    return saida;
  }, [criterios, clientes, centrosCusto]);

  const filtrosAplicados =
    criterios.status.length +
    (criterios.clienteId ? 1 : 0) +
    (criterios.centroCustoId ? 1 : 0) +
    (criterios.periodo ? 1 : 0);

  function removerChip(chave: string) {
    if (chave.startsWith('status:')) {
      const status = chave.slice('status:'.length);
      setCriterios((prev) => ({ ...prev, status: prev.status.filter((s) => s !== status) }));
      return;
    }
    if (chave === 'cliente') setCriterios((prev) => ({ ...prev, clienteId: null }));
    if (chave === 'categoria') setCriterios((prev) => ({ ...prev, centroCustoId: null }));
    if (chave === 'periodo') setCriterios((prev) => ({ ...prev, periodo: null }));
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
    setCriterios({ ...FINANCEIRO_VAZIO, agrupar: criterios.agrupar });
  }

  function abrirPagamento(conta: Conta) {
    setPagamento(conta);
    setPagamentoTexto('');
    setPagamentoData(todayISO());
    setErroPagamento('');
  }

  function confirmarPagamento() {
    if (!pagamento) return;
    const valor = parseCurrencyInput(pagamentoTexto);
    if (!valor || valor <= 0) {
      setErroPagamento('Informe um valor válido');
      return;
    }
    pagarConta(pagamento.id, valor, pagamentoData);
    showToast(pagamento.tipo === 'pagar' ? 'Pagamento registrado' : 'Recebimento registrado');
    setPagamento(null);
  }

  function pagarRestante() {
    if (!pagamento) return;
    const restante = Number(pagamento.valor || 0) - Number(pagamento.valorPago || 0);
    setPagamentoTexto(maskCurrencyInput(restante.toFixed(2).replace('.', ',')));
    setErroPagamento('');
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

  const opcoesCategoria = useMemo(
    () => [
      { label: 'Todas', value: '' },
      ...centrosCusto
        .slice()
        .sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'))
        .map((c) => ({ label: c.nome, value: c.id })),
    ],
    [centrosCusto]
  );

  return (
    <Screen>
      <SectionList
        sections={secoes}
        keyExtractor={(item) => item.id}
        showsVerticalScrollIndicator={false}
        stickySectionHeadersEnabled={false}
        contentContainerStyle={{ padding: spacing.lg, paddingBottom: spacing.giant }}
        ListHeaderComponent={
          <View style={{ marginBottom: spacing.sm }}>
            <View style={[styles.segmented, { backgroundColor: colors.muted, borderRadius: radius.md }]}>
              {([
                { label: 'A Receber', value: 'receber' },
                { label: 'A Pagar', value: 'pagar' },
              ] as { label: string; value: TipoConta }[]).map((option) => {
                const ativo = tipo === option.value;
                return (
                  <TouchableOpacity
                    key={option.value}
                    accessibilityRole="tab"
                    accessibilityState={{ selected: ativo }}
                    onPress={() => setTipo(option.value)}
                    style={[
                      styles.segment,
                      {
                        backgroundColor: ativo ? colors.card : 'transparent',
                        borderColor: ativo ? colors.border : 'transparent',
                        borderRadius: radius.sm,
                      },
                    ]}
                  >
                    <Text
                      style={[
                        typography.caption,
                        { color: ativo ? colors.primaryText : colors.mutedForeground },
                      ]}
                    >
                      {option.label}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            <View style={[styles.grid, { gap: spacing.sm, marginTop: spacing.md }]}>
              <SummaryCard
                label="Total filtrado"
                value={formatCurrency(totais.somaValor)}
                foreground={colors.foreground}
                background={colors.card}
                border={colors.border}
              />
              <SummaryCard
                label="Pendente"
                value={formatCurrency(totais.pendente)}
                foreground={colors.warning}
                background={colors.warningSoft}
                border={colors.warningSoft}
              />
              <SummaryCard
                label="Atrasado"
                value={formatCurrency(totais.atrasado)}
                foreground={colors.destructive}
                background={colors.destructiveSoft}
                border={colors.destructiveSoft}
              />
              <SummaryCard
                label={acaoLabel}
                value={formatCurrency(totais.quitado)}
                foreground={quitadoCor}
                background={quitadoFundo}
                border={quitadoFundo}
              />
            </View>

            <View style={{ marginTop: spacing.md }}>
              <FiltrosAtivos
                chips={chips}
                onRemover={removerChip}
                total={listaFiltrada.length}
                totalLabel="conta"
                onLimpar={limparTudo}
                onAbrirFiltros={() => setSheetFiltros(true)}
                onAbrirSalvos={() => setSheetSalvos(true)}
                filtrosAplicados={filtrosAplicados}
                salvosCount={filtros.salvos.length}
                padraoNome={filtros.padrao?.nome ?? null}
              />
            </View>
          </View>
        }
        ListEmptyComponent={
          <EmptyState
            icon="cash-outline"
            title={filtroAtivo ? 'Nenhuma conta com esses filtros' : 'Nenhuma conta encontrada'}
            subtitle={
              filtroAtivo
                ? 'Ajuste ou limpe os filtros para ver mais resultados.'
                : `Toque no botão + para lançar uma conta em ${tituloTipo.toLowerCase()}.`
            }
            actionLabel={filtroAtivo ? 'Limpar filtros' : undefined}
            onAction={filtroAtivo ? limparTudo : undefined}
          />
        }
        renderSectionHeader={({ section }) => (
          <View
            style={[
              styles.sectionHeader,
              {
                borderBottomColor: colors.border,
                paddingTop: spacing.xl,
                paddingBottom: spacing.sm,
              },
            ]}
          >
            <Text style={[typography.subtitle, { color: colors.foreground }]}>
              {section.title === 'sem-data'
                ? 'Sem data'
                : criterios.agrupar === 'mes'
                  ? rotuloMes(section.title)
                  : formatDateShortWeekday(section.title)}
            </Text>
            <Text style={[typography.micro, { color: colors.mutedForeground }]}>
              {formatCurrency(section.total)}
            </Text>
          </View>
        )}
        renderItem={({ item }) => {
          const centro = centrosCusto.find((c) => c.id === item.centroCustoId);
          const atrasada = estaAtrasada(item, hoje);
          const valorPago = Number(item.valorPago || 0);
          const restante = Number(item.valor || 0) - valorPago;
          return (
            <TouchableOpacity
              activeOpacity={0.8}
              onPress={() =>
                navigation.navigate('ContaForm', { contaId: item.id, tipoPreset: tipo })
              }
              style={[
                styles.item,
                {
                  backgroundColor: colors.card,
                  borderColor: atrasada ? colors.destructive : colors.border,
                  borderRadius: radius.lg,
                  padding: spacing.lg,
                  marginBottom: spacing.md,
                },
              ]}
            >
              <View style={{ flex: 1 }}>
                <Text style={[typography.bodyStrong, { color: colors.foreground }]}>
                  {item.descricao}
                </Text>
                <Text style={[typography.caption, { color: colors.mutedForeground, marginTop: 3 }]}>
                  {item.status === 'quitado'
                    ? `Pago em ${formatDateBR(item.dataPagamento || item.vencimento)}`
                    : `Vencimento: ${formatDateBR(item.vencimento)}`}
                  {centro ? ` • ${centro.nome}` : ''}
                </Text>
                {valorPago > 0 && item.status === 'pendente' ? (
                  <View style={[styles.progressRow, { marginTop: spacing.sm }]}>
                    <View style={[styles.progressBg, { backgroundColor: colors.muted }]}>
                      <View
                        style={[
                          styles.progressFill,
                          {
                            width: `${Math.min(
                              100,
                              (valorPago / Math.max(1, Number(item.valor || 0))) * 100
                            )}%`,
                            backgroundColor: colors.primary,
                          },
                        ]}
                      />
                    </View>
                    <Text
                      style={[
                        typography.micro,
                        { color: colors.mutedForeground, marginTop: 2, alignSelf: 'flex-start' },
                      ]}
                    >
                      {formatCurrency(valorPago)} de {formatCurrency(item.valor)}
                    </Text>
                  </View>
                ) : null}
                <View style={[styles.statusRow, { gap: spacing.sm, marginTop: spacing.sm }]}>
                  <StatusChip status={atrasada ? 'atrasado' : item.status} />
                  {item.status === 'pendente' && restante > 0 ? (
                    <Text style={[typography.micro, { color: colors.warning }]}>
                      Falta {formatCurrency(restante)}
                    </Text>
                  ) : null}
                </View>
              </View>
              <View style={{ alignItems: 'flex-end', marginLeft: spacing.md }}>
                <Text
                  style={[
                    typography.bodyStrong,
                    { color: atrasada ? colors.destructive : colors.foreground, marginBottom: 6 },
                  ]}
                >
                  {formatCurrency(item.valor)}
                </Text>
                {item.status === 'pendente' ? (
                  <TouchableOpacity
                    style={styles.acaoBtn}
                    accessibilityRole="button"
                    accessibilityLabel={`Registrar ${acaoLabel.toLowerCase()}`}
                    onPress={() => abrirPagamento(item)}
                  >
                    <Ionicons name="card-outline" size={14} color={colors.primaryText} />
                    <Text style={[typography.micro, { color: colors.primaryText }]}>
                      {acaoLabel}
                    </Text>
                  </TouchableOpacity>
                ) : (
                  <TouchableOpacity
                    style={styles.acaoBtn}
                    accessibilityRole="button"
                    accessibilityLabel="Reverter conta para pendente"
                    onPress={() => {
                      marcarContaStatus(item.id, 'pendente');
                      showToast('Conta revertida para pendente', 'info');
                    }}
                  >
                    <Ionicons name="arrow-undo-outline" size={14} color={colors.mutedForeground} />
                    <Text style={[typography.micro, { color: colors.mutedForeground }]}>Reverter</Text>
                  </TouchableOpacity>
                )}
              </View>
            </TouchableOpacity>
          );
        }}
      />

      <Fab
        onPress={() => {
          if (bloqueadoAgora()) return;
          navigation.navigate('ContaForm', { contaId: null, tipoPreset: tipo });
        }}
      />

      <FiltrosSheet
        visible={sheetFiltros}
        title="Filtrar financeiro"
        onClose={() => setSheetFiltros(false)}
      >
        <Text style={[typography.caption, { color: colors.mutedForeground }]}>Situação</Text>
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

        <Text style={[typography.caption, { color: colors.mutedForeground, marginTop: spacing.lg }]}>
          Período
        </Text>
        <View style={{ marginTop: spacing.sm }}>
          <PeriodFilter
            value={criterios.periodo}
            onChange={(valor) => setCriterios((prev) => ({ ...prev, periodo: valor }))}
          />
        </View>

        <Text style={[typography.caption, { color: colors.mutedForeground, marginTop: spacing.md }]}>
          Agrupar por
        </Text>
        <View style={[styles.chipRow, { gap: spacing.sm, marginTop: spacing.sm }]}>
          {([
            { label: 'Dia', value: 'dia' },
            { label: 'Mês', value: 'mes' },
          ] as { label: string; value: AgruparFinanceiro }[]).map((opcao) => (
            <Chip
              key={opcao.value}
              label={opcao.label}
              selected={criterios.agrupar === opcao.value}
              onPress={() => setCriterios((prev) => ({ ...prev, agrupar: opcao.value }))}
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
            label="Categoria"
            value={criterios.centroCustoId ?? ''}
            options={opcoesCategoria}
            onSelect={(valor: string) =>
              setCriterios((prev) => ({ ...prev, centroCustoId: valor || null }))
            }
            placeholder="Todas as categorias"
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
          setCriterios(financeiroDeCriterios(filtro.criterios));
          setSheetSalvos(false);
          showToast(`Filtro "${filtro.nome}" aplicado`);
        }}
        onSalvarAtual={(nome) => {
          filtros.salvar(nome, criteriosDeFinanceiro(criterios));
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

      <Modal
        visible={!!pagamento}
        transparent
        animationType="fade"
        onRequestClose={() => setPagamento(null)}
      >
        <View style={styles.backdrop}>
          <Pressable
            style={[StyleSheet.absoluteFill, { backgroundColor: 'rgba(15,11,26,0.55)' }]}
            onPress={() => setPagamento(null)}
          />
          <View
            style={[
              styles.sheet,
              {
                backgroundColor: colors.card,
                borderTopLeftRadius: radius.lg,
                borderTopRightRadius: radius.lg,
                padding: spacing.lg,
                paddingBottom: spacing.xl,
                gap: spacing.sm,
              },
            ]}
          >
            {pagamento ? (
              <>
                <Text style={[typography.subtitle, { color: colors.foreground }]}>
                  {pagamento.tipo === 'pagar' ? 'Pagar conta' : 'Receber da conta'}
                </Text>
                <Text style={[typography.caption, { color: colors.mutedForeground }]}>
                  {pagamento.descricao}
                </Text>
                <Text style={[typography.bodyStrong, { color: colors.primaryText }]}>
                  {formatCurrency(pagamento.valorPago || 0)} de {formatCurrency(pagamento.valor)}{' '}
                  {pagamento.tipo === 'pagar' ? 'pago' : 'recebido'}
                </Text>
                <Input
                  label="Valor deste pagamento"
                  value={pagamentoTexto}
                  onChangeText={(t: string) => {
                    setPagamentoTexto(maskCurrencyInput(t));
                    setErroPagamento('');
                  }}
                  placeholder="R$ 0,00"
                  keyboardType="decimal-pad"
                  error={erroPagamento}
                />
                <TouchableOpacity onPress={pagarRestante} style={{ alignItems: 'center' }}>
                  <Text style={[typography.caption, { color: colors.primaryText }]}>
                    Pagar valor restante (
                    {formatCurrency(
                      Number(pagamento.valor || 0) - Number(pagamento.valorPago || 0)
                    )}
                    )
                  </Text>
                </TouchableOpacity>
                <DateField
                  label="Data do pagamento"
                  value={pagamentoData}
                  onChange={setPagamentoData}
                />
                <Button title="Confirmar" onPress={confirmarPagamento} />
                <Button title="Cancelar" variant="ghost" onPress={() => setPagamento(null)} />
              </>
            ) : null}
          </View>
        </View>
      </Modal>
    </Screen>
  );
}

function SummaryCard({
  label,
  value,
  foreground,
  background,
  border,
}: {
  label: string;
  value: string;
  foreground: string;
  background: string;
  border: string;
}) {
  const { radius, spacing, typography } = useTheme();
  return (
    <View
      style={[
        styles.summaryCard,
        { backgroundColor: background, borderColor: border, borderRadius: radius.md, padding: spacing.md },
      ]}
    >
      <Text style={[typography.micro, { color: foreground }]}>{label}</Text>
      <Text style={[typography.bodyStrong, { color: foreground, marginTop: 2 }]}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  segmented: { flexDirection: 'row', padding: 4 },
  segment: {
    flex: 1,
    minHeight: 44,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  grid: { flexDirection: 'row', flexWrap: 'wrap' },
  summaryCard: { flexBasis: '48%', flexGrow: 1, borderWidth: 1 },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap' },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderBottomWidth: 1,
  },
  item: { flexDirection: 'row', borderWidth: 1 },
  progressRow: { gap: 4 },
  progressBg: { height: 6, borderRadius: 3, width: '100%', overflow: 'hidden' },
  progressFill: { height: 6, borderRadius: 3 },
  statusRow: { flexDirection: 'row', alignItems: 'center' },
  acaoBtn: { flexDirection: 'row', alignItems: 'center', gap: 4, minHeight: 32 },
  backdrop: { flex: 1, justifyContent: 'flex-end' },
  sheet: {},
});

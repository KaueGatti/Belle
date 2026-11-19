import React, { useMemo, useState } from 'react';
import {
  FlatList,
  Modal,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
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
import {
  formatCurrency,
  formatDateBR,
  isPast,
  maskCurrencyInput,
  parseCurrencyInput,
  contaInPeriodo,
  todayISO,
} from '../utils/format';

export default function FinanceiroScreen({ navigation }) {
  const { contas, getCentroCusto, pagarConta, marcarContaStatus } = useData();
  const { showToast } = useToast();
  const { colors, radius, spacing, typography } = useTheme();
  const [tipo, setTipo] = useState('receber');
  const [statusFiltro, setStatusFiltro] = useState('pendente');
  const [periodo, setPeriodo] = useState(null);

  const [pagamento, setPagamento] = useState(null);
  const [pagamentoTexto, setPagamentoTexto] = useState('');
  const [pagamentoData, setPagamentoData] = useState(todayISO());
  const [erroPagamento, setErroPagamento] = useState('');

  const listaFiltrada = useMemo(() => {
    let lista = contas.filter((c) => c.tipo === tipo && contaInPeriodo(c, periodo));
    if (statusFiltro !== 'todos') lista = lista.filter((c) => c.status === statusFiltro);
    return lista.sort((a, b) => (a.vencimento || '').localeCompare(b.vencimento || ''));
  }, [contas, tipo, statusFiltro, periodo]);

  const totais = useMemo(() => {
    const doTipo = contas.filter((c) => c.tipo === tipo && contaInPeriodo(c, periodo));
    const pendente = doTipo
      .filter((c) => c.status === 'pendente')
      .reduce((s, c) => s + (Number(c.valor || 0) - Number(c.valorPago || 0)), 0);
    const quitado = doTipo.filter((c) => c.status === 'quitado').reduce((s, c) => s + Number(c.valor || 0), 0);
    return { pendente, quitado };
  }, [contas, tipo, periodo]);

  const acaoLabel = tipo === 'pagar' ? 'Pago' : 'Recebido';
  const quitadoCor = tipo === 'pagar' ? colors.destructive : colors.success;
  const quitadoFundo = tipo === 'pagar' ? colors.destructiveSoft : colors.successSoft;

  function abrirPagamento(conta) {
    setPagamento(conta);
    setPagamentoTexto('');
    setPagamentoData(todayISO());
    setErroPagamento('');
  }

  function confirmarPagamento() {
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
    const restante = Number(pagamento.valor || 0) - Number(pagamento.valorPago || 0);
    setPagamentoTexto(String(restante));
    setErroPagamento('');
  }

  return (
    <Screen>
      <FlatList
        data={listaFiltrada}
        keyExtractor={(item) => item.id}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ padding: spacing.lg, paddingBottom: 100 }}
        ListHeaderComponent={
          <View style={{ marginBottom: spacing.lg }}>
            <SegmentedControl
              options={[
                { label: 'A Receber', value: 'receber' },
                { label: 'A Pagar', value: 'pagar' },
              ]}
              value={tipo}
              onChange={setTipo}
            />

            <View style={[styles.totaisRow, { gap: spacing.sm, marginTop: spacing.md }]}>
              <SummaryCard
                label="Pendente"
                value={formatCurrency(totais.pendente)}
                foreground={colors.warning}
                background={colors.warningSoft}
              />
              <SummaryCard
                label={acaoLabel}
                value={formatCurrency(totais.quitado)}
                foreground={quitadoCor}
                background={quitadoFundo}
              />
            </View>

            <View style={[styles.filtroRow, { gap: spacing.sm, marginTop: spacing.md }]}>
              {['pendente', 'quitado', 'todos'].map((f) => (
                <Chip
                  key={f}
                  label={f === 'pendente' ? 'Pendentes' : f === 'quitado' ? acaoLabel + 's' : 'Todos'}
                  selected={statusFiltro === f}
                  onPress={() => setStatusFiltro(f)}
                />
              ))}
            </View>

            <View style={{ marginTop: spacing.md }}>
              <PeriodFilter value={periodo} onChange={setPeriodo} />
            </View>
          </View>
        }
        ListEmptyComponent={
          <EmptyState
            icon="cash-outline"
            title="Nenhuma conta encontrada"
            subtitle="Toque no botão + para lançar uma nova conta"
          />
        }
        renderItem={({ item }) => {
          const centro = getCentroCusto(item.centroCustoId);
          const atrasada = item.status === 'pendente' && isPast(item.vencimento);
          const valorPago = Number(item.valorPago || 0);
          const restante = Number(item.valor || 0) - valorPago;
          return (
            <TouchableOpacity
              style={[styles.item, { backgroundColor: colors.card, borderColor: colors.border, borderRadius: radius.lg, padding: spacing.lg, marginBottom: spacing.md }]}
              activeOpacity={0.8}
              onPress={() => navigation.navigate('ContaForm', { contaId: item.id, tipoPreset: tipo })}
            >
              <View style={{ flex: 1 }}>
                <Text style={[styles.descricao, { color: colors.foreground, fontFamily: typography.bodyStrong.fontFamily }]}>{item.descricao}</Text>
                <Text style={[styles.meta, { color: colors.mutedForeground, fontFamily: typography.caption.fontFamily }]}>
                  Vencimento: {formatDateBR(item.vencimento)}
                  {centro ? ` • ${centro.nome}` : ''}
                </Text>
                {valorPago > 0 && item.status === 'pendente' ? (
                  <View style={styles.progressRow}>
                    <View style={[styles.progressBg, { backgroundColor: colors.muted }]}>
                      <View
                        style={[
                          styles.progressFill,
                          { width: `${Math.min(100, (valorPago / Number(item.valor || 0)) * 100)}%`, backgroundColor: colors.primary },
                        ]}
                      />
                    </View>
                    <Text style={[styles.progressText, { color: colors.mutedForeground, fontFamily: typography.micro.fontFamily }]}>
                      {formatCurrency(valorPago)} de {formatCurrency(item.valor)}
                    </Text>
                  </View>
                ) : null}
                <View style={[styles.statusRow, { gap: spacing.sm }]}>
                  <StatusChip status={atrasada ? 'atrasado' : item.status} label={atrasada ? 'Atrasado' : undefined} />
                  {item.status === 'pendente' && restante > 0 ? (
                    <Text style={[styles.restanteText, { color: colors.warning, fontFamily: typography.micro.fontFamily }]}>Falta {formatCurrency(restante)}</Text>
                  ) : null}
                </View>
              </View>
              <View style={{ alignItems: 'flex-end', marginLeft: spacing.md }}>
                <Text style={[styles.valor, { color: colors.foreground, fontFamily: typography.bodyStrong.fontFamily }]}>{formatCurrency(item.valor)}</Text>
                {item.status === 'pendente' ? (
                  <TouchableOpacity style={styles.acaoBtn} onPress={() => abrirPagamento(item)}>
                    <Ionicons name="card-outline" size={14} color={colors.primaryText} />
                    <Text style={[styles.acaoBtnText, { color: colors.primaryText }]}>{acaoLabel}</Text>
                  </TouchableOpacity>
                ) : (
                  <TouchableOpacity
                    style={styles.acaoBtn}
                    onPress={() => {
                      marcarContaStatus(item.id, 'pendente');
                      showToast('Conta revertida para pendente', 'info');
                    }}
                  >
                    <Ionicons name="arrow-undo-outline" size={14} color={colors.mutedForeground} />
                    <Text style={[styles.acaoBtnText, { color: colors.mutedForeground }]}>Reverter</Text>
                  </TouchableOpacity>
                )}
              </View>
            </TouchableOpacity>
          );
        }}
      />

      <FloatingActionButton
        onPress={() => navigation.navigate('ContaForm', { contaId: null, tipoPreset: tipo })}
      />

      <Modal visible={!!pagamento} transparent animationType="fade" onRequestClose={() => setPagamento(null)}>
        <View style={styles.backdrop}>
          <Pressable style={[StyleSheet.absoluteFill, { backgroundColor: colors.primary, opacity: 0.55 }]} onPress={() => setPagamento(null)} />
          <Pressable
            style={[styles.sheet, { backgroundColor: colors.card, borderTopLeftRadius: radius.lg, borderTopRightRadius: radius.lg, padding: spacing.lg, paddingBottom: spacing.xl }]}
            onPress={() => {}}
          >
            {pagamento ? (
              <>
                <Text style={[styles.sheetTitle, { color: colors.foreground, fontFamily: typography.subtitle.fontFamily }]}>
                  {pagamento.tipo === 'pagar' ? 'Pagar conta' : 'Receber da conta'}
                </Text>
                <Text style={[styles.sheetSubtitle, { color: colors.mutedForeground, fontFamily: typography.caption.fontFamily }]}>{pagamento.descricao}</Text>
                <Text style={[styles.sheetValor, { color: colors.primaryText, fontFamily: typography.bodyStrong.fontFamily }]}>
                  {formatCurrency(pagamento.valorPago || 0)} de {formatCurrency(pagamento.valor)} recebido
                </Text>
                <TextField
                  label="Valor deste pagamento"
                  value={pagamentoTexto}
                  onChangeText={(t) => {
                    setPagamentoTexto(maskCurrencyInput(t));
                    setErroPagamento('');
                  }}
                  placeholder="R$ 0,00"
                  keyboardType="decimal-pad"
                  error={erroPagamento}
                  style={{ marginTop: spacing.sm }}
                />
                <TouchableOpacity onPress={pagarRestante} style={styles.restanteLink}>
                  <Text style={[styles.restanteLinkText, { color: colors.primaryText, fontFamily: typography.bodyStrong.fontFamily }]}>
                    Pagar valor restante ({formatCurrency(Number(pagamento.valor || 0) - Number(pagamento.valorPago || 0))})
                  </Text>
                </TouchableOpacity>
                <DateField label="Data do pagamento" value={pagamentoData} onChange={setPagamentoData} />
                <Button title="Confirmar" onPress={confirmarPagamento} style={{ marginTop: spacing.sm }} />
                <Button title="Cancelar" variant="ghost" onPress={() => setPagamento(null)} style={{ marginTop: spacing.sm }} />
              </>
            ) : null}
          </Pressable>
        </View>
      </Modal>
    </Screen>
  );
}

function SummaryCard({ label, value, foreground, background }) {
  const { colors, radius, spacing, typography } = useTheme();
  return (
    <View style={[styles.summaryCard, { backgroundColor: background, borderColor: background, borderRadius: radius.lg, padding: spacing.lg }]}>
      <Text style={[styles.totalLabel, { color: foreground, fontFamily: typography.caption.fontFamily }]}>{label}</Text>
      <Text style={[styles.totalValor, { color: foreground, fontFamily: typography.bodyStrong.fontFamily }]}>{value}</Text>
    </View>
  );
}

function SegmentedControl({ options, value, onChange }) {
  const { colors, radius, spacing, typography } = useTheme();
  return (
    <View style={[styles.segmented, { backgroundColor: colors.muted, borderRadius: radius.md }]}>
      {options.map((option) => {
        const active = option.value === value;
        return (
          <TouchableOpacity
            key={String(option.value)}
            accessibilityRole="button"
            accessibilityState={{ selected: active }}
            style={[
              styles.segment,
              {
                backgroundColor: active ? colors.card : 'transparent',
                borderColor: active ? colors.border : 'transparent',
                borderRadius: radius.sm,
              },
            ]}
            onPress={() => onChange(option.value)}
          >
            <Text
              style={[
                styles.segmentText,
                {
                  color: active ? colors.primaryText : colors.mutedForeground,
                  fontFamily: typography.caption.fontFamily,
                },
              ]}
            >
              {option.label}
            </Text>
          </TouchableOpacity>
        );
      })}
    </View>
  );
}

function TextField({ label, required, value, onChangeText, placeholder, error, multiline, keyboardType, style }) {
  const { colors, radius, spacing, typography } = useTheme();
  return (
    <View style={[{ marginBottom: spacing.md }, style]}>
      {label ? (
        <Text style={[styles.label, { color: colors.mutedForeground, fontFamily: typography.caption.fontFamily, marginBottom: spacing.sm }]}>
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
        style={[
          styles.input,
          {
            backgroundColor: colors.card,
            borderColor: error ? colors.destructive : colors.border,
            borderRadius: radius.md,
            color: colors.foreground,
            fontFamily: typography.body.fontFamily,
          },
          multiline && styles.multiline,
        ]}
      />
      {error ? <Text style={[styles.error, { color: colors.destructive, fontFamily: typography.micro.fontFamily }]}>{error}</Text> : null}
    </View>
  );
}

function FloatingActionButton({ onPress }) {
  const { colors, radius, spacing } = useTheme();
  return (
    <TouchableOpacity
      accessibilityRole="button"
      accessibilityLabel="Adicionar conta"
      onPress={onPress}
      style={({ pressed }) => [
        styles.fab,
        {
          backgroundColor: pressed ? colors.primaryPressed : colors.primary,
          borderRadius: radius.full,
          right: spacing.xl,
          bottom: spacing.xxl,
        },
      ]}
    >
      <Ionicons name="add" size={28} color={colors.primaryForeground} />
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  segmented: { flexDirection: 'row', padding: 4 },
  segment: { flex: 1, minHeight: 44, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  segmentText: { fontSize: 14, fontWeight: '600' },
  totaisRow: { flexDirection: 'row' },
  summaryCard: { flex: 1, borderWidth: 1 },
  totalLabel: { fontSize: 14, fontWeight: '600', marginBottom: 4 },
  totalValor: { fontSize: 16, fontWeight: '700' },
  filtroRow: { flexDirection: 'row' },
  item: { flexDirection: 'row', borderWidth: 1 },
  descricao: { fontSize: 16, fontWeight: '700' },
  meta: { fontSize: 14, fontWeight: '600', marginTop: 3 },
  valor: { fontWeight: '700', marginBottom: 6 },
  acaoBtn: { flexDirection: 'row', alignItems: 'center', gap: 4, minHeight: 32 },
  acaoBtnText: { fontSize: 12, fontWeight: '700' },
  progressRow: { alignItems: 'center', marginTop: 6, gap: 4 },
  progressBg: { height: 6, borderRadius: 3, width: '100%', overflow: 'hidden' },
  progressFill: { height: 6, borderRadius: 3 },
  progressText: { fontSize: 12, alignSelf: 'flex-start', marginTop: 2 },
  statusRow: { flexDirection: 'row', alignItems: 'center', marginTop: 6 },
  restanteText: { fontSize: 12, fontWeight: '600' },
  fab: { position: 'absolute', width: 56, height: 56, alignItems: 'center', justifyContent: 'center', elevation: 5 },
  backdrop: { flex: 1, justifyContent: 'flex-end' },
  sheet: {},
  sheetTitle: { fontSize: 18, fontWeight: '700' },
  sheetSubtitle: { fontSize: 14, fontWeight: '600', marginTop: 2 },
  sheetValor: { fontSize: 16, fontWeight: '700', marginTop: 8 },
  label: { fontSize: 14, fontWeight: '600' },
  input: { borderWidth: 1, minHeight: 56, paddingHorizontal: 16, paddingVertical: 12, fontSize: 16 },
  multiline: { height: 100, textAlignVertical: 'top', paddingTop: 12 },
  error: { fontSize: 12, marginTop: 4 },
  restanteLink: { alignItems: 'center', marginTop: -4, marginBottom: 4 },
  restanteLinkText: { fontWeight: '700', fontSize: 14 },
});

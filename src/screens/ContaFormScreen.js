import React, { useLayoutEffect, useState } from 'react';
import {
  Alert,
  FlatList,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Button, DateField, Screen, useTheme } from '../design-system';
import { useToast } from '../components/Toast';
import { useData } from '../context/DataContext';
import { maskCurrency, maskCurrencyInput, parseCurrencyInput, todayISO } from '../utils/format';
import { checarBloqueio } from '../features/fechamento/bloqueio';

export default function ContaFormScreen({ route, navigation }) {
  const { contaId, tipoPreset } = route.params || {};
  const { getConta, addConta, updateConta, deleteConta, centrosCusto, clientes, fechamento } = useData();
  const { showToast } = useToast();
  const { colors, spacing, typography } = useTheme();
  const existente = contaId ? getConta(contaId) : null;

  const [tipo, setTipo] = useState(existente?.tipo || tipoPreset || 'receber');
  const [descricao, setDescricao] = useState(existente?.descricao || '');
  const [valorTexto, setValorTexto] = useState(existente?.valor != null ? maskCurrency(existente.valor) : '');
  const [valorPagoTexto, setValorPagoTexto] = useState(
    existente?.valorPago != null && Number(existente.valorPago) > 0 ? maskCurrency(existente.valorPago) : ''
  );
  const [vencimento, setVencimento] = useState(existente?.vencimento || todayISO());
  const [dataPagamento, setDataPagamento] = useState(existente?.dataPagamento || todayISO());
  const [centroCustoId, setCentroCustoId] = useState(existente?.centroCustoId || null);
  const [clienteId, setClienteId] = useState(existente?.clienteId || null);
  const [status, setStatus] = useState(existente?.status || 'pendente');
  const [erros, setErros] = useState({});

  useLayoutEffect(() => {
    navigation.setOptions({ title: existente ? 'Editar Conta' : 'Nova Conta' });
  }, [navigation, existente]);

  const opcoesCentros = centrosCusto.map((c) => ({ label: c.nome, value: c.id }));
  const opcoesClientes = clientes
    .slice()
    .sort((a, b) => a.nome.localeCompare(b.nome))
    .map((c) => ({ label: c.nome, value: c.id }));

  function validar() {
    const novosErros = {};
    if (!descricao.trim()) novosErros.descricao = 'Informe a descrição';
    const valor = parseCurrencyInput(valorTexto);
    if (!valor || valor <= 0) novosErros.valor = 'Informe um valor válido';
    const valorPago = parseCurrencyInput(valorPagoTexto);
    if (valorPago > valor) novosErros.valorPago = 'Não pode ser maior que o valor';
    if (!centroCustoId) novosErros.centro = 'Selecione um centro de custo';
    setErros(novosErros);
    return Object.keys(novosErros).length === 0;
  }

  function handleSalvar() {
    if (checarBloqueio(fechamento.bloqueado, navigation, showToast)) return;
    if (!validar()) return;
    const valor = parseCurrencyInput(valorTexto);
    const valorPago = parseCurrencyInput(valorPagoTexto);
    const statusFinal = valorPago >= valor ? 'quitado' : valorPago > 0 ? 'pendente' : status;
    const dados = {
      tipo,
      descricao: descricao.trim(),
      valor,
      valorPago,
      vencimento,
      centroCustoId,
      clienteId: tipo === 'receber' ? clienteId : null,
      status: statusFinal,
      dataPagamento: valorPago > 0 ? dataPagamento : null,
    };
    if (existente) {
      updateConta(existente.id, dados);
    } else {
      addConta(dados);
    }
    showToast(existente ? 'Conta atualizada' : 'Conta cadastrada');
    navigation.goBack();
  }

  function handleExcluir() {
    if (checarBloqueio(fechamento.bloqueado, navigation, showToast)) return;
    Alert.alert('Excluir conta', `Deseja excluir "${existente.descricao}"?`, [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Excluir',
        style: 'destructive',
        onPress: () => {
          deleteConta(existente.id);
          showToast('Conta excluída', 'error');
          navigation.goBack();
        },
      },
    ]);
  }

  const labelQuitado = tipo === 'pagar' ? 'Pago' : 'Recebido';

  return (
    <Screen>
      <ScrollView
        contentContainerStyle={{ padding: spacing.lg, paddingBottom: spacing.giant }}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <FieldLabel text="Tipo" />
        <SegmentedControl
          options={[
            { label: 'A Receber', value: 'receber' },
            { label: 'A Pagar', value: 'pagar' },
          ]}
          value={tipo}
          onChange={setTipo}
        />

        <TextField
          label="Descrição"
          required
          value={descricao}
          onChangeText={setDescricao}
          placeholder="Ex: Aluguel do salão - Agosto"
          error={erros.descricao}
          style={{ marginTop: spacing.md }}
        />

        <TextField
          label="Valor"
          required
          value={valorTexto}
          onChangeText={(t) => setValorTexto(maskCurrencyInput(t))}
          placeholder="R$ 0,00"
          keyboardType="decimal-pad"
          error={erros.valor}
        />

        <TextField
          label={`Valor já ${tipo === 'pagar' ? 'pago' : 'recebido'} (pagamento parcial)`}
          value={valorPagoTexto}
          onChangeText={(t) => setValorPagoTexto(maskCurrencyInput(t))}
          placeholder="R$ 0,00"
          keyboardType="decimal-pad"
          error={erros.valorPago}
        />

        <DateField label="Vencimento" required value={vencimento} onChange={setVencimento} />

        <FieldLabel text={`Data do ${tipo === 'pagar' ? 'pagamento' : 'recebimento'}`} />
        <DateField value={dataPagamento} onChange={setDataPagamento} />

        <SelectField
          label="Centro de Custo"
          required
          value={centroCustoId}
          options={opcoesCentros}
          onSelect={setCentroCustoId}
          placeholder="Selecionar centro de custo"
          emptyMessage="Cadastre um centro de custo primeiro"
        />
        {erros.centro ? <Text style={styles.erroText}>{erros.centro}</Text> : null}

        {tipo === 'receber' ? (
          <SelectField
            label="Cliente (opcional)"
            value={clienteId}
            options={opcoesClientes}
            onSelect={setClienteId}
            placeholder="Vincular a uma cliente"
            emptyMessage="Nenhuma cliente cadastrada"
          />
        ) : null}

        <FieldLabel text="Status" />
        <SegmentedControl
          options={[
            { label: 'Pendente', value: 'pendente' },
            { label: labelQuitado, value: 'quitado' },
          ]}
          value={status}
          onChange={setStatus}
        />

        <Button title="Salvar" onPress={handleSalvar} style={{ marginTop: spacing.lg }} />
        {existente ? (
          <Button title="Excluir Conta" variant="destructive" onPress={handleExcluir} style={{ marginTop: spacing.sm }} />
        ) : null}
      </ScrollView>
    </Screen>
  );
}

function FieldLabel({ text }) {
  const { colors, spacing, typography } = useTheme();
  return (
    <Text style={[styles.label, { color: colors.mutedForeground, fontFamily: typography.caption.fontFamily, marginBottom: spacing.sm }]}>
      {text}
    </Text>
  );
}

function TextField({
  label,
  required,
  value,
  onChangeText,
  placeholder,
  error,
  multiline,
  keyboardType,
  style,
}) {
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
      {error ? (
        <Text style={[styles.error, { color: colors.destructive, fontFamily: typography.micro.fontFamily }]}>{error}</Text>
      ) : null}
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

function SelectField({
  label,
  value,
  options,
  onSelect,
  placeholder = 'Selecionar',
  required = false,
  emptyMessage = 'Nenhuma opção disponível',
}) {
  const { colors, radius, spacing, typography } = useTheme();
  const [open, setOpen] = useState(false);
  const selected = options.find((option) => option.value === value);

  return (
    <View style={{ marginBottom: spacing.md }}>
      {label ? (
        <Text style={[styles.label, { color: colors.mutedForeground, fontFamily: typography.caption.fontFamily, marginBottom: spacing.sm }]}>
          {label}
          {required ? <Text style={{ color: colors.destructive }}> *</Text> : null}
        </Text>
      ) : null}
      <TouchableOpacity
        accessibilityRole="button"
        style={({ pressed }) => [
          styles.select,
          {
            backgroundColor: pressed ? colors.muted : colors.card,
            borderColor: colors.border,
            borderRadius: radius.md,
          },
        ]}
        onPress={() => setOpen(true)}
      >
        <Text
          style={[
            styles.selectText,
            {
              color: selected ? colors.foreground : colors.mutedForeground,
              fontFamily: typography.body.fontFamily,
            },
          ]}
          numberOfLines={1}
        >
          {selected ? selected.label : placeholder}
        </Text>
        <Ionicons name="chevron-down" size={18} color={colors.mutedForeground} />
      </TouchableOpacity>

      <Modal visible={open} transparent animationType="fade" onRequestClose={() => setOpen(false)}>
        <View style={styles.backdrop}>
          <Pressable style={[StyleSheet.absoluteFill, { backgroundColor: colors.primary, opacity: 0.55 }]} onPress={() => setOpen(false)} />
          <Pressable
            style={[styles.sheet, { backgroundColor: colors.card, borderTopLeftRadius: radius.lg, borderTopRightRadius: radius.lg, padding: spacing.lg }]}
            onPress={() => {}}
          >
            <Text style={[styles.sheetTitle, { color: colors.foreground, fontFamily: typography.subtitle.fontFamily, marginBottom: spacing.md }]}>
              {label || 'Selecione'}
            </Text>
            {options.length === 0 ? (
              <Text style={[styles.emptyText, { color: colors.mutedForeground, fontFamily: typography.body.fontFamily }]}>{emptyMessage}</Text>
            ) : (
              <FlatList
                data={options}
                keyExtractor={(item) => String(item.value)}
                style={{ maxHeight: 340 }}
                renderItem={({ item }) => (
                  <TouchableOpacity
                    style={[styles.option, { borderBottomColor: colors.border }]}
                    onPress={() => {
                      onSelect(item.value);
                      setOpen(false);
                    }}
                  >
                    <Text style={[styles.optionText, { color: item.value === value ? colors.primaryText : colors.foreground, fontFamily: typography.body.fontFamily }]}>
                      {item.label}
                    </Text>
                    {item.value === value ? <Ionicons name="checkmark" size={18} color={colors.primaryText} /> : null}
                  </TouchableOpacity>
                )}
              />
            )}
            <TouchableOpacity style={{ alignItems: 'center', paddingTop: spacing.md }} onPress={() => setOpen(false)}>
              <Text style={{ color: colors.primaryText, fontFamily: typography.bodyStrong.fontFamily, fontWeight: '700' }}>Cancelar</Text>
            </TouchableOpacity>
          </Pressable>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  label: { fontSize: 14, fontWeight: '600' },
  input: {
    borderWidth: 1,
    minHeight: 56,
    paddingHorizontal: 16,
    paddingVertical: 12,
    fontSize: 16,
  },
  multiline: { height: 100, textAlignVertical: 'top', paddingTop: 12 },
  error: { fontSize: 12, marginTop: 4 },
  segmented: { flexDirection: 'row', padding: 4 },
  segment: { flex: 1, minHeight: 44, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  segmentText: { fontSize: 14, fontWeight: '600' },
  select: { flexDirection: 'row', alignItems: 'center', borderWidth: 1, minHeight: 56, paddingHorizontal: 16 },
  selectText: { fontSize: 16, flex: 1, marginRight: 8 },
  backdrop: { flex: 1, justifyContent: 'flex-end' },
  sheet: { paddingBottom: 32 },
  sheetTitle: { fontSize: 18, fontWeight: '700' },
  option: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 16, borderBottomWidth: 1 },
  optionText: { fontSize: 16 },
  emptyText: { fontSize: 16, paddingVertical: 12 },
  erroText: { fontSize: 12, marginTop: -12, marginBottom: 8 },
});

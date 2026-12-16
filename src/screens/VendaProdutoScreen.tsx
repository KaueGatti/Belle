import React, { useLayoutEffect, useMemo, useState } from 'react';
import { View, Text, ScrollView, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import Screen from '../design-system/components/Screen';
import SelectField from '../components/SelectField';
import Input from '../components/Input';
import Button from '../design-system/components/Button';
import Card from '../design-system/components/Card';
import DateField from '../design-system/components/DateField';
import EmptyState from '../design-system/components/EmptyState';
import CheckboxStepper from '../components/CheckboxStepper';
import { useToast } from '../components/Toast';
import { useData } from '../context/DataContext';
import { useTheme } from '../design-system/ThemeProvider';
import { spacing, radius, type ThemeColors } from '../design-system/tokens';
import { formatCurrency, maskCurrencyInput, parseCurrencyInput, todayISO } from '../utils/format';
import type { StackParamList } from '../types/navigation';
import type { ProdutoItem } from '../types/entities';
import { checarBloqueio } from '../features/fechamento/bloqueio';

type Props = NativeStackScreenProps<StackParamList, 'VendaProduto'>;

export default function VendaProdutoScreen({ route, navigation }: Props) {
  const { clienteId: clientePreset } = route.params || {};
  const { clientes, produtos, venderProduto, fechamento } = useData();
  const { showToast } = useToast();
  const { colors } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);

  const [clienteId, setClienteId] = useState(clientePreset || null);
  const [qtds, setQtds] = useState<Partial<Record<string, number>>>({});
  const [dataVenda, setDataVenda] = useState(todayISO());
  const [dataRecebimento, setDataRecebimento] = useState(todayISO());
  const [valorPagoTexto, setValorPagoTexto] = useState('');
  const [erroCliente, setErroCliente] = useState('');
  const [erroItens, setErroItens] = useState('');

  useLayoutEffect(() => {
    navigation.setOptions({ title: 'Vender Produtos' });
  }, [navigation]);

  const opcoesClientes = clientes
    .slice()
    .sort((a, b) => a.nome.localeCompare(b.nome))
    .map((c) => ({ label: c.nome, value: c.id }));

  const listaProdutos = useMemo(() => {
    return produtos
      .slice()
      .sort((a, b) => a.nome.localeCompare(b.nome))
      .map((p) => ({
        value: p.id,
        label: p.nome,
        subtitle: `${p.estoque} em estoque`,
        price: p.preco,
        qtd: qtds[p.id] || 0,
        maxQtd: Math.max(0, p.estoque || 0),
        disabled: Number(p.estoque || 0) <= 0,
        disabledReason: Number(p.estoque || 0) <= 0 ? 'Sem estoque' : undefined,
        icon: 'bag-handle-outline' as const,
      }));
  }, [produtos, qtds]);

  const itens: ProdutoItem[] = useMemo(
    () =>
      Object.entries(qtds)
        .filter(([, q]) => Number(q) > 0)
        .map(([id, q]) => ({ produtoId: id, qtd: Number(q) || 1 })),
    [qtds]
  );

  const total = useMemo(
    () =>
      itens.reduce((acc, it) => {
        const p = produtos.find((x) => x.id === it.produtoId);
        return acc + Number(p?.preco || 0) * it.qtd;
      }, 0),
    [itens, produtos]
  );

  function handleVender() {
    if (checarBloqueio(fechamento.bloqueado, navigation, showToast)) return;
    let ok = true;
    if (!clienteId) {
      setErroCliente('Selecione a cliente');
      ok = false;
    } else {
      setErroCliente('');
    }
    if (itens.length === 0) {
      setErroItens('Selecione ao menos um produto');
      ok = false;
    } else {
      setErroItens('');
    }
    const valorPago = parseCurrencyInput(valorPagoTexto);
    if (valorPago > total) {
      setErroItens('O valor já recebido não pode ser maior que o total');
      ok = false;
    }
    if (!ok) return;

    const salvou = venderProduto(clienteId as string, itens, {
      dataVenda,
      valorPago,
      dataRecebimento,
    });
    if (!salvou) {
      setErroItens('Não foi possível registrar a venda');
      return;
    }
    showToast('Produtos vendidos');
    navigation.goBack();
  }

  if (clientes.length === 0) {
    return (
      <Screen>
        <EmptyState
          icon="person-add-outline"
          title="Cadastre uma cliente primeiro"
          subtitle="Você precisa ter ao menos uma cliente cadastrada para vender produtos"
        />
      </Screen>
    );
  }

  return (
    <Screen>
      <ScrollView contentContainerStyle={{ padding: spacing.lg, paddingBottom: spacing.giant }}>
        {!clientePreset ? (
          <>
            <SelectField
              label="Cliente"
              required
              value={clienteId}
              options={opcoesClientes}
              onSelect={setClienteId}
              placeholder="Selecionar cliente"
            />
            {erroCliente ? <Text style={styles.erroText}>{erroCliente}</Text> : null}
          </>
        ) : (
          <Card style={styles.presetCard}>
            <View style={styles.presetRow}>
              <Ionicons name="person-outline" size={18} color={colors.primary} />
              <Text style={styles.presetText}>{clientes.find((c) => c.id === clienteId)?.nome || 'Cliente'}</Text>
            </View>
          </Card>
        )}

        <CheckboxStepper
          label="Produtos"
          options={listaProdutos}
          emptyMessage={produtos.length === 0 ? 'Nenhum produto cadastrado' : 'Sem produtos disponíveis'}
          onToggle={(value) => {
            const p = produtos.find((x) => x.id === value);
            const max = Math.max(0, Number(p?.estoque || 0));
            const ativo = Number(qtds[value] || 0) > 0;
            setQtds((prev) => ({ ...prev, [value]: ativo ? 0 : Math.min(1, max) }));
            if (!ativo) setErroItens('');
          }}
          onIncrement={(value) => {
            const p = produtos.find((x) => x.id === value);
            const max = Math.max(0, Number(p?.estoque || 0));
            setQtds((prev) => ({ ...prev, [value]: Math.min(max, (prev[value] || 0) + 1) }));
            setErroItens('');
          }}
          onDecrement={(value) =>
            setQtds((prev) => ({ ...prev, [value]: Math.max(0, (prev[value] || 0) - 1) }))
          }
        />
        {erroItens ? <Text style={styles.erroText}>{erroItens}</Text> : null}

        {itens.length > 0 ? (
          <Card style={styles.resumoCard}>
            <View style={styles.resumoRow}>
              <Text style={styles.resumoLabel}>Total</Text>
              <Text style={styles.resumoTotal}>{formatCurrency(total)}</Text>
            </View>
            <Text style={styles.resumoObs}>
              A venda gera uma conta a receber no Financeiro e baixa o estoque dos produtos.
            </Text>
          </Card>
        ) : null}

        <Text style={styles.label}>Data da venda</Text>
        <DateField
          value={dataVenda}
          onChange={(d) => {
            setDataVenda(d);
            setDataRecebimento(d);
          }}
        />

        <Input
          label="Valor já recebido na venda"
          value={valorPagoTexto}
          onChangeText={(t) => setValorPagoTexto(maskCurrencyInput(t))}
          placeholder="R$ 0,00"
          keyboardType="decimal-pad"
        />
        {parseCurrencyInput(valorPagoTexto) > 0 ? (
          <DateField label="Data do recebimento" value={dataRecebimento} onChange={setDataRecebimento} />
        ) : null}

        <Button title="Confirmar Venda" onPress={handleVender} style={{ marginTop: spacing.md }} />
      </ScrollView>
    </Screen>
  );
}

function createStyles(colors: ThemeColors) {
  return StyleSheet.create({
    presetCard: {
      marginBottom: spacing.lg,
      backgroundColor: colors.primarySoft,
      borderColor: colors.primarySoft,
    },
    presetRow: { flexDirection: 'row', alignItems: 'center' },
    presetText: {
      marginLeft: spacing.sm,
      fontSize: 16,
      lineHeight: 22,
      fontWeight: '700',
      color: colors.foreground,
    },
    erroText: {
      color: colors.destructive,
      fontSize: 13,
      lineHeight: 18,
      marginTop: -spacing.sm,
      marginBottom: spacing.sm,
    },
    label: {
      fontSize: 14,
      lineHeight: 20,
      fontWeight: '700',
      color: colors.foreground,
      marginBottom: spacing.sm,
      marginTop: spacing.xs,
    },
    resumoCard: {
      marginTop: spacing.md,
      backgroundColor: colors.muted,
      borderColor: colors.border,
    },
    resumoRow: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      paddingVertical: spacing.xs,
    },
    resumoLabel: { fontSize: 14, color: colors.mutedForeground },
    resumoTotal: { fontSize: 18, lineHeight: 24, fontWeight: '700', color: colors.primaryText },
    resumoObs: {
      fontSize: 13,
      lineHeight: 18,
      color: colors.mutedForeground,
      marginTop: spacing.sm,
      backgroundColor: colors.card,
      borderRadius: radius.sm,
      borderWidth: 1,
      borderColor: colors.border,
      padding: spacing.md,
    },
  });
}
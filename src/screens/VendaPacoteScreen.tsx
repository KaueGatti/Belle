import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { View, Text, ScrollView, TouchableOpacity, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import Screen from '../design-system/components/Screen';
import SelectField from '../components/SelectField';
import ClienteSearchField from '../components/ClienteSearchField';
import Input from '../components/Input';
import Button from '../design-system/components/Button';
import Card from '../design-system/components/Card';
import SegmentedControl from '../components/SegmentedControl';
import DateField from '../design-system/components/DateField';
import EmptyState from '../design-system/components/EmptyState';
import CheckboxStepper from '../components/CheckboxStepper';
import { useToast } from '../components/Toast';
import { useData } from '../context/DataContext';
import { useTheme } from '../design-system/ThemeProvider';
import { spacing, type ThemeColors } from '../design-system/tokens';
import {
  formatCurrency,
  maskCurrency,
  maskCurrencyInput,
  maskPercent,
  parseCurrencyInput,
  todayISO,
} from '../utils/format';
import type { StackParamList } from '../types/navigation';
import type { PacoteItem } from '../types/entities';
import { checarBloqueio } from '../features/fechamento/bloqueio';

type Props = NativeStackScreenProps<StackParamList, 'VendaPacote'>;

export default function VendaPacoteScreen({ route, navigation }: Props) {
  const { clienteId: clientePreset } = route.params || {};
  const { clientes, pacotes, servicos, getPacote, venderPacote, venderPacotePersonalizado, fechamento } = useData();
  const { showToast } = useToast();
  const { colors } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);

  const [modo, setModo] = useState<'catalogo' | 'personalizado'>('catalogo');
  const [clienteId, setClienteId] = useState(clientePreset || null);
  const [pacoteId, setPacoteId] = useState<string | null>(null);
  const [nomeCustom, setNomeCustom] = useState('');
  const [qtds, setQtds] = useState<Partial<Record<string, number>>>({});
  const [valorTexto, setValorTexto] = useState('');
  const [valorEditado, setValorEditado] = useState(false);
  const [tipoDesconto, setTipoDesconto] = useState('percent');
  const [descontoTexto, setDescontoTexto] = useState('');
  const [dataVenda, setDataVenda] = useState(todayISO());
  const [dataRecebimento, setDataRecebimento] = useState(todayISO());
  const [valorPagoTexto, setValorPagoTexto] = useState('');
  const [erroCliente, setErroCliente] = useState('');
  const [erroDesconto, setErroDesconto] = useState('');
  const [erroPacote, setErroPacote] = useState('');
  const [erroNome, setErroNome] = useState('');
  const [erroValor, setErroValor] = useState('');
  const [erroItens, setErroItens] = useState('');

  useLayoutEffect(() => {
    navigation.setOptions({ title: 'Vender Pacote' });
  }, [navigation]);

  const opcoesPacotes = pacotes
    .slice()
    .sort((a, b) => a.nome.localeCompare(b.nome))
    .map((p) => ({ label: p.nome, value: p.id }));

  const clienteSelecionado = useMemo(() => clientes.find((c) => c.id === clienteId) || null, [clientes, clienteId]);

  // Após cadastrar uma cliente pela busca, seleciona ela automaticamente ao voltar
  const flagCadastroCliente = useRef(0);
  useEffect(() => {
    if (!flagCadastroCliente.current) return;
    const nova = clientes
      .filter((c) => Number(c.createdAt || 0) >= flagCadastroCliente.current)
      .sort((a, b) => Number(b.createdAt) - Number(a.createdAt))[0];
    if (nova) {
      flagCadastroCliente.current = 0;
      setClienteId(nova.id);
      setErroCliente('');
    }
  }, [clientes]);

  const pacote = pacoteId ? getPacote(pacoteId) : null;

  const itensPreview = useMemo(() => {
    if (!pacote) return [];
    return (pacote.servicos || [])
      .map((s) => {
        const serv = servicos.find((x) => x.id === s.servicoId);
        return { servicoId: s.servicoId, qtd: s.qtd, nome: serv?.nome || 'Serviço removido' };
      })
      .filter((s) => Number(s.qtd) > 0);
  }, [pacote, servicos]);

  const itensCustom: PacoteItem[] = useMemo(
    () =>
      Object.entries(qtds)
        .filter(([, q]) => Number(q) > 0)
        .map(([id, q]) => ({ servicoId: id, qtd: Number(q) || 1 })),
    [qtds]
  );

  const somaCustom = useMemo(
    () =>
      itensCustom.reduce((acc, it) => {
        const s = servicos.find((x) => x.id === it.servicoId);
        return acc + Number(s?.preco || 0) * it.qtd;
      }, 0),
    [itensCustom, servicos]
  );

  const listaServicos = useMemo(() => {
    return servicos
      .slice()
      .sort((a, b) => a.nome.localeCompare(b.nome))
      .map((s) => ({
        value: s.id,
        label: s.nome,
        price: s.preco,
        qtd: qtds[s.id] || 0,
        maxQtd: 99,
        icon: 'cut-outline' as const,
      }));
  }, [servicos, qtds]);

  const valorPacote = pacote ? Number(pacote.valor || 0) : 0;
  const valorBase = modo === 'personalizado' ? parseCurrencyInput(valorTexto) : valorPacote;

  const descontoValor = useMemo(() => {
    if (!valorBase) return 0;
    if (tipoDesconto === 'percent') {
      const pct = parseInt((descontoTexto || '').replace(/\D/g, ''), 10) || 0;
      return (valorBase * Math.min(pct, 100)) / 100;
    }
    return parseCurrencyInput(descontoTexto);
  }, [valorBase, tipoDesconto, descontoTexto]);

  const valorFinal = Math.max(0, valorBase - descontoValor);

  function handleVender() {
    if (checarBloqueio(fechamento.bloqueado, navigation, showToast)) return;
    let ok = true;
    if (!clienteId) {
      setErroCliente('Selecione a cliente');
      ok = false;
    } else {
      setErroCliente('');
    }
    if (modo === 'personalizado') {
      if (!nomeCustom.trim()) {
        setErroNome('Informe um nome para o pacote');
        ok = false;
      } else {
        setErroNome('');
      }
      if (itensCustom.length === 0) {
        setErroItens('Adicione ao menos um serviço');
        ok = false;
      } else {
        setErroItens('');
      }
      if (!parseCurrencyInput(valorTexto) || parseCurrencyInput(valorTexto) <= 0) {
        setErroValor('Informe o valor do pacote');
        ok = false;
      } else {
        setErroValor('');
      }
    } else if (!pacoteId) {
      setErroPacote('Selecione o pacote');
      ok = false;
    } else {
      setErroPacote('');
    }
    if (descontoValor > valorBase) {
      setErroDesconto('O desconto não pode ser maior que o valor do pacote');
      ok = false;
    } else {
      setErroDesconto('');
    }
    const valorPago = parseCurrencyInput(valorPagoTexto);
    if (valorPago > valorFinal) {
      setErroDesconto('O valor já recebido não pode ser maior que o total');
      ok = false;
    }
    if (!ok) return;

    const opcoes = { dataVenda, valorPago, dataRecebimento };
    if (modo === 'personalizado') {
      const vendido = venderPacotePersonalizado(clienteId as string, nomeCustom.trim(), itensCustom, descontoValor, opcoes);
      if (!vendido) return;
      showToast('Pacote personalizado vendido');
    } else {
      venderPacote(clienteId as string, pacoteId as string, descontoValor, opcoes);
      showToast('Pacote vendido');
    }
    navigation.goBack();
  }

  if (clientes.length === 0) {
    return (
      <Screen>
        <ScrollView
          contentContainerStyle={{
            flexGrow: 1,
            justifyContent: 'center',
            paddingHorizontal: spacing.lg,
            paddingTop: spacing.giant,
            paddingBottom: spacing.giant,
          }}
          keyboardShouldPersistTaps="handled"
        >
          <EmptyState
            icon="person-add-outline"
            title="Cadastre uma cliente primeiro"
            subtitle="Você precisa ter ao menos uma cliente cadastrada para vender"
            actionLabel="Cadastrar Cliente"
            onAction={() => {
              flagCadastroCliente.current = Date.now();
              navigation.navigate('ClienteForm', { clienteId: null, nomePreset: null });
            }}
          />
        </ScrollView>
      </Screen>
    );
  }

  return (
    <Screen>
      <ScrollView contentContainerStyle={{ padding: spacing.lg, paddingBottom: spacing.giant }}>
        {!clientePreset ? (
          <ClienteSearchField
            clientes={clientes}
            selected={clienteSelecionado}
            required
            error={erroCliente}
            onSelect={(cliente) => {
              setClienteId(cliente.id);
              setErroCliente('');
            }}
            onCadastrar={(nomeBusca) => {
              flagCadastroCliente.current = Date.now();
              navigation.navigate('ClienteForm', { clienteId: null, nomePreset: nomeBusca || null });
            }}
          />
        ) : (
          <Card style={styles.presetCard}>
            <View style={styles.presetRow}>
              <Ionicons name="person-outline" size={18} color={colors.primary} />
              <Text style={styles.presetText}>{clientes.find((c) => c.id === clienteId)?.nome || 'Cliente'}</Text>
            </View>
          </Card>
        )}

        <Text style={styles.label}>Tipo de pacote</Text>
        <SegmentedControl
          options={[
            { label: 'Do catálogo', value: 'catalogo' },
            { label: 'Montar na venda', value: 'personalizado' },
          ]}
          value={modo}
          onChange={(v) => setModo(v)}
        />

        {modo === 'catalogo' ? (
          <>
            {pacotes.length === 0 ? (
              <Text style={styles.semPacotes}>
                Nenhum pacote no catálogo. Use "Montar na venda" para criar um pacote personalizado.
              </Text>
            ) : (
              <>
                <SelectField
                  label="Pacote"
                  required
                  value={pacoteId}
                  options={opcoesPacotes}
                  onSelect={setPacoteId}
                  placeholder="Selecionar pacote"
                />
                {erroPacote ? <Text style={styles.erroText}>{erroPacote}</Text> : null}
                {pacote ? (
                  <Card style={styles.preview}>
                    <View style={styles.previewHeader}>
                      <View style={{ flex: 1 }}>
                        <Text style={styles.previewNome}>{pacote.nome}</Text>
                        <Text style={styles.previewMeta}>{itensPreview.length} serviço(s) incluído(s)</Text>
                      </View>
                      <Text style={styles.previewValor}>{formatCurrency(valorPacote)}</Text>
                    </View>
                    {itensPreview.map((it) => (
                      <View key={it.servicoId} style={styles.previewItem}>
                        <Text style={styles.previewItemNome}>{it.nome}</Text>
                        <Text style={styles.previewItemQtd}>x{it.qtd}</Text>
                      </View>
                    ))}
                  </Card>
                ) : null}
              </>
            )}
          </>
        ) : (
          <>
            <Input
              label="Nome do pacote"
              required
              value={nomeCustom}
              onChangeText={(t) => {
                setNomeCustom(t);
                if (t.trim()) setErroNome('');
              }}
              placeholder="Ex: Combo Manicure + Pedicure"
              error={erroNome}
            />
            <CheckboxStepper
              label="Serviços incluídos"
              options={listaServicos}
              emptyMessage="Nenhum serviço cadastrado"
              onToggle={(value) => {
                setQtds((prev) => ({ ...prev, [value]: Number(prev[value] || 0) > 0 ? 0 : 1 }));
                setErroItens('');
              }}
              onIncrement={(value) => {
                setQtds((prev) => ({ ...prev, [value]: (prev[value] || 0) + 1 }));
                setErroItens('');
              }}
              onDecrement={(value) => setQtds((prev) => ({ ...prev, [value]: Math.max(0, (prev[value] || 0) - 1) }))}
            />
            {erroItens ? <Text style={styles.erroText}>{erroItens}</Text> : null}
            <Input
              label="Valor do pacote"
              required
              value={valorTexto}
              onChangeText={(t) => {
                setValorTexto(maskCurrencyInput(t));
                setValorEditado(true);
                if (parseCurrencyInput(t) > 0) setErroValor('');
              }}
              placeholder="R$ 0,00"
              keyboardType="decimal-pad"
              error={erroValor}
            />
            {!valorEditado && somaCustom > 0 ? (
              <TouchableOpacity style={styles.recalcularWrap} onPress={() => setValorTexto(maskCurrency(somaCustom))}>
                <Text style={styles.recalcular}>Usar soma dos serviços ({formatCurrency(somaCustom)})</Text>
              </TouchableOpacity>
            ) : null}
          </>
        )}

        {valorBase > 0 ? (
          <>
            <Text style={styles.label}>Desconto</Text>
            <SegmentedControl
              options={[
                { label: 'Percentual (%)', value: 'percent' },
                { label: 'Valor (R$)', value: 'fixed' },
              ]}
              value={tipoDesconto}
              onChange={setTipoDesconto}
            />
            <Input
              label="Desconto"
              value={descontoTexto}
              onChangeText={(t) => {
                if (tipoDesconto === 'percent') {
                  setDescontoTexto(maskPercent(t));
                } else {
                  setDescontoTexto(maskCurrencyInput(t));
                }
                setErroDesconto('');
              }}
              placeholder={tipoDesconto === 'percent' ? '0%' : 'R$ 0,00'}
              keyboardType="decimal-pad"
              error={erroDesconto}
            />
            {descontoValor > 0 ? (
              <Card style={styles.resumoCard}>
                <View style={styles.resumoRow}>
                  <Text style={styles.resumoLabel}>Valor do pacote</Text>
                  <Text style={styles.resumoText}>{formatCurrency(valorBase)}</Text>
                </View>
                <View style={styles.resumoRow}>
                  <Text style={styles.resumoLabel}>Desconto</Text>
                  <Text style={[styles.resumoText, { color: colors.destructive }]}>-{formatCurrency(descontoValor)}</Text>
                </View>
                <View style={[styles.resumoRow, styles.resumoTotal]}>
                  <Text style={styles.resumoTotalLabel}>Total a pagar</Text>
                  <Text style={styles.resumoTotalValue}>{formatCurrency(valorFinal)}</Text>
                </View>
              </Card>
            ) : null}
          </>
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
    semPacotes: { color: colors.mutedForeground, fontSize: 14, lineHeight: 20, marginBottom: spacing.sm },
    label: {
      fontSize: 14,
      lineHeight: 20,
      fontWeight: '700',
      color: colors.foreground,
      marginBottom: spacing.sm,
      marginTop: spacing.xs,
    },
    recalcularWrap: { alignItems: 'center', marginTop: -spacing.sm, marginBottom: spacing.lg },
    recalcular: { color: colors.primaryText, fontWeight: '700', fontSize: 14 },
    preview: { marginTop: spacing.md },
    previewHeader: { flexDirection: 'row', alignItems: 'center', marginBottom: spacing.md },
    previewNome: { fontSize: 17, lineHeight: 23, fontWeight: '700', color: colors.foreground },
    previewMeta: { fontSize: 13, lineHeight: 18, color: colors.mutedForeground, marginTop: 2 },
    previewValor: { fontSize: 16, fontWeight: '700', color: colors.primaryText, marginLeft: spacing.sm },
    previewItem: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      paddingVertical: spacing.sm,
      borderTopWidth: 1,
      borderTopColor: colors.border,
    },
    previewItemNome: { fontSize: 14, color: colors.foreground },
    previewItemQtd: { fontSize: 14, fontWeight: '700', color: colors.foreground },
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
    resumoText: { fontSize: 14, fontWeight: '700', color: colors.foreground },
    resumoTotal: {
      marginTop: spacing.xs,
      borderTopWidth: 1,
      borderTopColor: colors.border,
      paddingTop: spacing.md,
    },
    resumoTotalLabel: { fontSize: 15, fontWeight: '700', color: colors.foreground },
    resumoTotalValue: { fontSize: 18, lineHeight: 24, fontWeight: '700', color: colors.primaryText },
  });
}
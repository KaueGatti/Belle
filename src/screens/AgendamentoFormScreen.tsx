import React, { useLayoutEffect, useEffect, useMemo, useRef, useState } from 'react';
import { View, Text, ScrollView, Alert, TouchableOpacity, Switch, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import type { BottomTabNavigationProp } from '@react-navigation/bottom-tabs';
import Input from '../components/Input';
import SegmentedControl from '../components/SegmentedControl';
import TimeField from '../components/TimeField';
import CheckboxStepper from '../components/CheckboxStepper';
import ClienteSearchField from '../components/ClienteSearchField';
import AppModal from '../components/AppModal';
import ContaPagaDialog from '../components/ContaPagaDialog';
import { useToast } from '../components/Toast';
import { useData } from '../context/DataContext';
import {
  Button,
  Card,
  DateField,
  EmptyState,
  Screen,
  useTheme,
} from '../design-system';
import {
  formatCurrency,
  formatDateBR,
  maskCurrency,
  maskCurrencyInput,
  maskPercent,
  parseCurrencyInput,
  todayISO,
  horaParaMin,
  minParaHora,
} from '../utils/format';
import type { StackParamList, TabParamList } from '../types/navigation';
import type { Agendamento, Compromisso, PacoteVendido, ProdutoItem, UsoPacote } from '../types/entities';
import type { ThemeColors } from '../design-system';
import { checarBloqueio } from '../features/fechamento/bloqueio';

type Props = NativeStackScreenProps<StackParamList, 'AgendamentoForm'>;

export default function AgendamentoFormScreen({ route, navigation }: Props) {
  const theme = useTheme();
  const { spacing, radius, typography } = theme;
  const colors = theme.colors;
  const styles = useMemo(() => createStyles({ colors, spacing, radius, typography }), [colors, radius, spacing, typography]);
  const { agendamentoId, clientePreset } = route.params || {};
  const {
    clientes,
    servicos,
    produtos,
    agendamentos,
    compromissos,
    getAgendamento,
    addAgendamento,
    updateAgendamento,
    deleteAgendamento,
    addConta,
    updateConta,
    deleteConta,
    marcarContaStatus,
    contas,
    centroReceitaPadrao,
    formatAgendamentoServicos,
    pacotesAtivosDoCliente,
    nomePacoteVenda,
    totalQtdVenda,
    usosPacoteDoAgendamento,
    debitarUsosPacote,
    restaurarUsosPacote,
    baixarEstoqueProdutos,
    restaurarEstoqueProdutos, fechamento } = useData();
  const { showToast } = useToast();
  const tabNavigation = navigation.getParent<BottomTabNavigationProp<TabParamList>>();

  const existente = agendamentoId ? getAgendamento(agendamentoId) : null;

  const usosPacoteIniciais = useRef(usosPacoteDoAgendamento(existente));

  function qtdsIniciais() {
    const map: Partial<Record<string, number>> = {};
    const coberto: Record<string, number> = {};
    for (const uso of usosPacoteIniciais.current) {
      for (const [sid, q] of Object.entries(uso.servicosQtd)) {
        coberto[sid] = Number(coberto[sid] || 0) + Number(q);
      }
    }
    if (Array.isArray(existente?.servicos)) {
      for (const id of existente.servicos) {
        const total = Number(existente.servicosQtd?.[id] || 1);
        const avulso = Math.max(0, total - Number(coberto[id] || 0));
        if (avulso > 0) map[id] = avulso;
      }
    }
    return map;
  }

  const [clienteId, setClienteId] = useState(existente?.clienteId || clientePreset || null);
  const [data, setData] = useState(existente?.data || todayISO());
  const [hora, setHora] = useState(existente?.hora || '09:00');
  const [qtdsService, setQtdsService] = useState<Partial<Record<string, number>>>(qtdsIniciais);
  const [qtdsProduto, setQtdsProduto] = useState<Partial<Record<string, number>>>(() => {
    const map: Partial<Record<string, number>> = {};
    for (const it of existente?.produtos || []) map[it.produtoId] = Number(it.qtd || 1);
    return map;
  });
  const [adicionalTexto, setAdicionalTexto] = useState(
    existente?.adicional != null && Number(existente.adicional) > 0 ? maskCurrency(existente.adicional) : ''
  );
  const adicionalMask = useRef<{ int: string; dec: string; sep: boolean; seeded: boolean }>({
    int: '',
    dec: '',
    sep: false,
    seeded: false,
  });
  const [tipoDesconto, setTipoDesconto] = useState<'percent' | 'fixed'>(existente?.tipoDesconto || 'percent');
  const [descontoTexto, setDescontoTexto] = useState(
    existente?.desconto != null && Number(existente.desconto) > 0
      ? existente.tipoDesconto === 'percent'
        ? String(Math.round((Number(existente.desconto) / Math.max(1, existente.valor + Number(existente.desconto))) * 100))
        : maskCurrency(existente.desconto)
      : ''
  );
  const [erroDesconto, setErroDesconto] = useState('');
  const [valorTexto, setValorTexto] = useState(existente?.valor != null ? maskCurrency(existente.valor) : '');
  const [valorEditado, setValorEditado] = useState(existente?.valor != null);
  const [sinalTexto, setSinalTexto] = useState(
    existente?.sinal != null && Number(existente.sinal) > 0 ? maskCurrency(existente.sinal) : ''
  );
  const [usarPacote, setUsarPacote] = useState(usosPacoteIniciais.current.length > 0);
  const [pacoteQtds, setPacoteQtds] = useState<Record<string, Partial<Record<string, number>>>>(
    () => {
      const map: Record<string, Partial<Record<string, number>>> = {};
      for (const uso of usosPacoteIniciais.current) {
        map[uso.pacoteVendaId] = { ...(map[uso.pacoteVendaId] || {}), ...(uso.servicosQtd as Partial<Record<string, number>>) };
      }
      return map;
    }
  );
  const [status, setStatus] = useState(existente?.status || 'agendado');
  const [observacoes, setObservacoes] = useState(existente?.observacoes || '');
  const [sorteio, setSorteio] = useState(Boolean(existente?.sorteio));
  const [duracao, setDuracao] = useState(existente?.duracao != null ? String(existente.duracao) : '');
  const [duracaoEditado, setDuracaoEditado] = useState(Boolean(existente));
  const [pago, setPago] = useState(
    () => contas.find((c) => c.agendamentoId === existente?.id)?.status === 'quitado'
  );
  const [dataPagamento, setDataPagamento] = useState(
    () => contas.find((c) => c.agendamentoId === existente?.id)?.dataPagamento || todayISO()
  );
  const [erros, setErros] = useState<Partial<Record<string, string>>>({});
  const [conflitoModal, setConflitoModal] = useState<Agendamento | null>(null);
  const [conflitoCompromisso, setConflitoCompromisso] = useState<Compromisso | null>(null);
  const [confirmarConta, setConfirmarConta] = useState(false);
  const [dialogPagar, setDialogPagar] = useState<{ contaId: string; valor: number } | null>(null);

  useLayoutEffect(() => {
    navigation.setOptions({
      title: existente ? 'Editar Agendamento' : 'Novo Agendamento',
    });
  }, [navigation, existente]);

  const contaVinculada = useMemo(
    () => (existente ? contas.find((c) => c.agendamentoId === existente.id) : null),
    [existente, contas]
  );

  const clienteSelecionado = useMemo(() => clientes.find((c) => c.id === clienteId) || null, [clientes, clienteId]);

  // Após cadastrar uma cliente pela busca do agendamento, seleciona ela
  // automaticamente quando o formulário volta a ficar em foco.
  const flagCadastroCliente = useRef(0);
  useEffect(() => {
    if (!flagCadastroCliente.current) return;
    const nova = clientes
      .filter((c) => Number(c.createdAt || 0) >= flagCadastroCliente.current)
      .sort((a, b) => Number(b.createdAt) - Number(a.createdAt))[0];
    if (nova) {
      flagCadastroCliente.current = 0;
      handleClienteChange(nova.id);
    }
  }, [clientes]);

  const pacotesDisponiveis = clienteId ? pacotesAtivosDoCliente(clienteId) : [];

  // Usos de pacote escolhidos no form (apenas pacotes ativos da cliente)
  const usosSelecionados = useMemo<UsoPacote[]>(() => {
    const usos: UsoPacote[] = [];
    for (const venda of pacotesDisponiveis) {
      const itens = Object.entries(pacoteQtds[venda.id] || {}).filter(([, q]) => Number(q) > 0);
      if (itens.length > 0) {
        usos.push({ pacoteVendaId: venda.id, servicosQtd: Object.fromEntries(itens) as Record<string, number> });
      }
    }
    return usos;
  }, [pacotesDisponiveis, pacoteQtds]);

  // Quantidade de cada serviço coberta por pacotes
  const cobertoQtd = useMemo(() => {
    const totais: Record<string, number> = {};
    for (const venda of pacotesDisponiveis) {
      for (const [sid, q] of Object.entries(pacoteQtds[venda.id] || {})) {
        if (Number(q) > 0) totais[sid] = Number(totais[sid] || 0) + Number(q);
      }
    }
    return totais;
  }, [pacotesDisponiveis, pacoteQtds]);

  // Serviços avulsos selecionados (cobrados fora dos pacotes)
  const servicoIdsAvulsos = useMemo(
    () => Object.entries(qtdsService).filter(([, q]) => Number(q) > 0).map(([id]) => id),
    [qtdsService]
  );

  // Todos os serviços do atendimento (avulsos + itens de pacote)
  const servicosQtdFinal = useMemo(() => {
    const merged: Record<string, number> = { ...cobertoQtd };
    for (const [sid, q] of Object.entries(qtdsService)) {
      if (Number(q) > 0) merged[sid] = Number(merged[sid] || 0) + Number(q);
    }
    return merged;
  }, [cobertoQtd, qtdsService]);

  const servicoIds = useMemo(
    () => Object.entries(servicosQtdFinal).filter(([, q]) => Number(q) > 0).map(([id]) => id),
    [servicosQtdFinal]
  );

  const produtosItens: ProdutoItem[] = useMemo(
    () =>
      Object.entries(qtdsProduto)
        .filter(([, q]) => Number(q) > 0)
        .map(([id, q]) => ({ produtoId: id, qtd: Number(q) || 1 })),
    [qtdsProduto]
  );

  // Soma dos serviços avulsos (cobrados); itens de pacote não geram cobrança
  const somaServicos = useMemo(
    () =>
      servicoIdsAvulsos.reduce((acc, id) => {
        const s = servicos.find((x) => x.id === id);
        return acc + Number(s?.preco || 0) * Number(qtdsService[id] || 0);
      }, 0),
    [servicoIdsAvulsos, qtdsService, servicos]
  );

  // Duração sugerida sobre todos os serviços do atendimento (avulsos + pacote)
  const duracaoSugerida = useMemo(
    () =>
      Object.entries(servicosQtdFinal).reduce((acc, [id, q]) => {
        const s = servicos.find((x) => x.id === id);
        return acc + Number(s?.duracao || 0) * Number(q || 0);
      }, 0),
    [servicosQtdFinal, servicos]
  );

  const somaProdutos = useMemo(
    () =>
      produtosItens.reduce((acc, it) => {
        const p = produtos.find((x) => x.id === it.produtoId);
        return acc + Number(p?.preco || 0) * it.qtd;
      }, 0),
    [produtosItens, produtos]
  );

  const adicionalNum = useMemo(() => parseCurrencyInput(adicionalTexto), [adicionalTexto]);
  const totalSugerido = somaServicos + somaProdutos + adicionalNum;

  const descontoValor = useMemo(() => {
    if (!totalSugerido) return 0;
    if (tipoDesconto === 'percent') {
      const pct = parseInt((descontoTexto || '').replace(/\D/g, ''), 10) || 0;
      return (totalSugerido * Math.min(pct, 100)) / 100;
    }
    return parseCurrencyInput(descontoTexto);
  }, [totalSugerido, tipoDesconto, descontoTexto]);

  const valorFinalDescontado = Math.max(0, totalSugerido - descontoValor);

  // Valor automático: avulsos (no modo pacote, os itens de pacote não geram
  // cobrança) + produtos + adicional - desconto
  function valorAuto() {
    return Math.max(0, somaServicos + somaProdutos + adicionalNum - descontoValor);
  }

  // Máscara do campo "Adicional" com estado: cada dígito na parte inteira evolui
  // (2 → 20 → 200); a vírgula inicia os centavos (limita a 2 dígitos).
  function handleAdicionalChange(next: string) {
    const prev = adicionalTexto;
    const raw = adicionalMask.current;
    if (!raw.seeded) {
      const inicial = parseCurrencyInput(prev);
      if (inicial > 0) {
        const reais = Math.trunc(inicial);
        const cent = Math.round((inicial - reais) * 100);
        raw.int = String(reais);
        raw.dec = cent > 0 ? String(cent).padStart(2, '0') : '';
      }
      raw.seeded = true;
    }
    let { int, dec, sep } = raw;
    if (next.length > prev.length && next.startsWith(prev)) {
      const ch = next[next.length - 1];
      if (/[0-9]/.test(ch)) {
        if (sep) {
          if (dec.length < 2) dec += ch;
        } else {
          int += ch;
        }
      } else if ((ch === ',' || ch === '.') && !sep) {
        sep = true;
      }
    } else if (next.length < prev.length && prev.startsWith(next)) {
      if (sep && dec.length > 0) dec = dec.slice(0, -1);
      else if (sep) sep = false;
      else int = int.slice(0, -1);
    } else {
      const valor = parseCurrencyInput(next);
      const reais = valor > 0 ? Math.trunc(valor) : 0;
      const cent = valor > 0 ? Math.round((valor - reais) * 100) : 0;
      int = valor > 0 ? String(reais) : '';
      dec = cent > 0 ? String(cent).padStart(2, '0') : '';
      sep = /[,.]/.test(next);
    }
    raw.int = int;
    raw.dec = dec;
    raw.sep = sep;
    if (int.length === 0 && dec.length === 0 && !sep) {
      setAdicionalTexto('');
    } else {
      const valorFinal = parseInt(int || '0', 10) + (dec ? parseInt(dec.padEnd(2, '0'), 10) : 0) / 100;
      setAdicionalTexto(maskCurrency(valorFinal));
    }
  }

  // Mantém o Valor sempre calculado (avulsos×qtd + produtos×qtd + adicional),
  // exceto quando o usuário edita manualmente o campo.
  useEffect(() => {
    if (!valorEditado) setValorTexto(maskCurrency(valorAuto()));
  }, [qtdsService, qtdsProduto, adicionalNum, valorEditado, usarPacote, descontoValor, pacoteQtds, somaServicos, somaProdutos]);

  // Sugere a duração somando todos os serviços do atendimento,
  // enquanto o usuário não editar o campo manualmente.
  useEffect(() => {
    if (!duracaoEditado) setDuracao(duracaoSugerida > 0 ? String(duracaoSugerida) : '');
  }, [duracaoSugerida, duracaoEditado]);

  function opcoesServicos() {
    return servicos
      .slice()
      .sort((a, b) => a.nome.localeCompare(b.nome))
      .map((s) => ({
        value: s.id,
        label: s.nome,
        price: s.preco,
        qtd: qtdsService[s.id] || 0,
        maxQtd: 99,
        icon: 'cut-outline' as const,
      }));
  }

  function opcoesPacoteServicos(venda: PacoteVendido) {
    return venda.servicos
      .map((s) => {
        const serv = servicos.find((x) => x.id === s.servicoId);
        const restam = Number(s.qtd || 0);
        return {
          value: s.servicoId,
          label: serv?.nome || 'Serviço removido',
          subtitle: `Restam ${restam}`,
          price: 0,
          qtd: Number(pacoteQtds[venda.id]?.[s.servicoId] || 0),
          maxQtd: restam,
          disabled: restam <= 0,
          disabledReason: restam <= 0 ? 'Saldo esgotado' : undefined,
          icon: 'cut-outline' as const,
        };
      })
      .sort((a, b) => a.label.localeCompare(b.label));
  }

  function opcoesProdutos() {
    return produtos
      .slice()
      .sort((a, b) => a.nome.localeCompare(b.nome))
      .map((p) => ({
        value: p.id,
        label: p.nome,
        subtitle: `${p.estoque} em estoque`,
        price: p.preco,
        qtd: qtdsProduto[p.id] || 0,
        maxQtd: Math.max(0, Number(p.estoque || 0)),
        disabled: Number(p.estoque || 0) <= 0,
        disabledReason: Number(p.estoque || 0) <= 0 ? 'Sem estoque' : undefined,
        icon: 'bag-handle-outline' as const,
      }));
  }

  function handleClienteChange(id: string) {
    setClienteId(id);
    setUsarPacote(false);
    setPacoteQtds({});
  }

  function handleUsarPacote(value: boolean) {
    setUsarPacote(value);
    if (value) {
      setDescontoTexto('');
    } else {
      setPacoteQtds({});
    }
  }

  function togglePacoteItem(vendaId: string, servicoId: string) {
    setPacoteQtds((prev) => {
      const atual = Number(prev[vendaId]?.[servicoId] || 0);
      const itens = { ...(prev[vendaId] || {}), [servicoId]: atual > 0 ? 0 : 1 };
      if (atual > 0) delete itens[servicoId];
      const proximo = { ...prev, [vendaId]: itens };
      if (Object.keys(itens).length === 0) delete proximo[vendaId];
      return proximo;
    });
    setErros((p) => ({ ...p, servicos: undefined, pacote: undefined }));
  }
  function incrementPacoteItem(vendaId: string, servicoId: string) {
    setPacoteQtds((prev) => {
      const venda = pacotesDisponiveis.find((v) => v.id === vendaId);
      const saldo = Number(venda?.servicos.find((s) => s.servicoId === servicoId)?.qtd || 0);
      const itens = { ...(prev[vendaId] || {}) };
      itens[servicoId] = Math.min(Number(itens[servicoId] || 0) + 1, saldo);
      return { ...prev, [vendaId]: itens };
    });
    setErros((p) => ({ ...p, servicos: undefined, pacote: undefined }));
  }
  function decrementPacoteItem(vendaId: string, servicoId: string) {
    setPacoteQtds((prev) => {
      const itens = { ...(prev[vendaId] || {}) };
      const atual = Math.max(0, Number(itens[servicoId] || 0) - 1);
      if (atual > 0) itens[servicoId] = atual;
      else delete itens[servicoId];
      const proximo = { ...prev, [vendaId]: itens };
      if (Object.keys(itens).length === 0) delete proximo[vendaId];
      return proximo;
    });
    setErros((p) => ({ ...p, servicos: undefined, pacote: undefined }));
  }

  function handleSorteio(value: boolean) {
    setSorteio(value);
    if (value) {
      setValorTexto(formatCurrency(0));
      setValorEditado(true);
      setSinalTexto('');
    }
  }

  function incrementService(id: string) {
    setQtdsService((prev) => ({ ...prev, [id]: (prev[id] || 0) + 1 }));
    setErros((p) => ({ ...p, servicos: undefined }));
  }
  function decrementService(id: string) {
    setQtdsService((prev) => ({ ...prev, [id]: Math.max(0, Number(prev[id] || 0) - 1) }));
  }
  function incrementProduto(id: string) {
    setQtdsProduto((prev) => ({ ...prev, [id]: (prev[id] || 0) + 1 }));
  }
  function decrementProduto(id: string) {
    setQtdsProduto((prev) => ({ ...prev, [id]: Math.max(0, Number(prev[id] || 0) - 1) }));
  }
  function toggleService(id: string) {
    const ativo = Number(qtdsService[id] || 0) > 0;
    setQtdsService((prev) => {
      const proximo = { ...prev, [id]: ativo ? 0 : 1 };
      if (ativo) delete proximo[id];
      return proximo;
    });
    setErros((p) => ({ ...p, servicos: undefined }));
  }
  function toggleProduto(id: string) {
    setQtdsProduto((prev) => {
      const proximo = { ...prev, [id]: Number(prev[id] || 0) > 0 ? 0 : 1 };
      if (Number(proximo[id]) === 0) delete proximo[id];
      return proximo;
    });
  }

  function usarSoma() {
    setValorTexto(maskCurrency(totalSugerido));
    setValorEditado(false);
  }

  function duracaoEfetiva() {
    const d = parseInt(duracao || '0', 10) || 0;
    return d > 0 ? d : duracaoSugerida;
  }

  function achaConflito(dataX: string, horaX: string): Agendamento | null {
    const d = duracaoEfetiva();
    if (d <= 0) return null;
    const inicio = horaParaMin(horaX);
    const fim = inicio + d;
    return (
      agendamentos.find((a) => {
        if (a.id === existente?.id) return false;
        if (a.data !== dataX) return false;
        if (a.status === 'cancelado' || a.status === 'faltou') return false;
        const ai = horaParaMin(a.hora);
        const af = ai + (Number(a.duracao || 0) || 0);
        return inicio < af && fim > ai;
      }) || null
    );
  }

  function achaConflitoCompromisso(dataX: string, horaX: string): Compromisso | null {
    const d = duracaoEfetiva();
    if (d <= 0) return null;
    const inicio = horaParaMin(horaX);
    const fim = inicio + d;
    return (
      compromissos.find((c) => {
        if (c.data !== dataX) return false;
        const ci = horaParaMin(c.horaInicio);
        const cf = horaParaMin(c.horaFim);
        return inicio < cf && fim > ci;
      }) || null
    );
  }

  function handleDataChange(d: string) {
    setData(d);
    setErros((p) => ({ ...p, hora: undefined }));
    const c = achaConflito(d, hora);
    if (c) {
      setConflitoModal(c);
      return;
    }
    const cp = achaConflitoCompromisso(d, hora);
    if (cp) setConflitoCompromisso(cp);
  }
  function handleHoraChange(h: string) {
    setHora(h);
    setErros((p) => ({ ...p, hora: undefined }));
    const c = achaConflito(data, h);
    if (c) {
      setConflitoModal(c);
      return;
    }
    const cp = achaConflitoCompromisso(data, h);
    if (cp) setConflitoCompromisso(cp);
  }

  // Resumo dos usos de pacote para exibição no form
  const resumoUsos = useMemo(() => {
    if (!usarPacote || usosSelecionados.length === 0) return '';
    const partes = usosSelecionados.map((uso) => {
      const venda = pacotesDisponiveis.find((v) => v.id === uso.pacoteVendaId);
      if (!venda) return null;
      const itens = Object.entries(uso.servicosQtd)
        .map(([sid, q]) => {
          const nome = servicos.find((s) => s.id === sid)?.nome;
          if (!nome) return null;
          return q > 1 ? `${nome} x${q}` : nome;
        })
        .filter(Boolean);
      if (itens.length === 0) return null;
      return `${nomePacoteVenda(venda)} (${formatDateBR(venda.vendidoEm)}): ${itens.join(', ')}`;
    }).filter(Boolean);
    return partes.length > 0 ? `Será usado do pacote — ${partes.join(' · ')}` : '';
  }, [usarPacote, usosSelecionados, pacotesDisponiveis, servicos]);

  function prepararDados() {
    const cliente = clientes.find((c) => c.id === clienteId);
    const nomesServicos = servicoIds
      .map((id) => {
        const nome = servicos.find((s) => s.id === id)?.nome;
        if (!nome) return null;
        const q = Number(servicosQtdFinal[id] || 0);
        return q > 1 ? `${nome} x${q}` : nome;
      })
      .filter(Boolean)
      .join(' + ');
    const resumoProdutos = produtosItens
      .map((it) => {
        const nome = produtos.find((p) => p.id === it.produtoId)?.nome;
        if (!nome) return null;
        return it.qtd > 1 ? `${nome} x${it.qtd}` : nome;
      })
      .filter(Boolean)
      .join(' + ');

    const duracaoNum = duracaoEfetiva();
    const sinalNum = parseCurrencyInput(sinalTexto);
    const valorManual = valorEditado ? parseCurrencyInput(valorTexto) : null;
    const valor = valorManual != null ? valorManual : valorAuto();
    const pagoAtivo = Boolean(pago) || sinalNum >= valor;
    const contaCalc = () => {
      if (status === 'cancelado' || status === 'faltou') {
        return { status: 'pendente' as const, valorPago: 0, dataPagamento: null, vencimento: data };
      }
      if (pagoAtivo) {
        return { status: 'quitado' as const, valorPago: valor, dataPagamento: dataPagamento || todayISO(), vencimento: data };
      }
      return {
        status: 'pendente' as const,
        valorPago: sinalNum,
        dataPagamento: sinalNum > 0 ? dataPagamento || todayISO() : null,
        vencimento: data,
      };
    };
    const descricao = [nomesServicos, resumoProdutos].filter(Boolean).join(' + ') || 'Atendimento';
    return { cliente, nomesServicos, resumoProdutos, descricao, duracaoNum, sinalNum, valor, pagoAtivo, contaCalc };
  }

  function validar() {
    const novosErros: Record<string, string> = {};
    if (!clienteId) novosErros.cliente = 'Selecione a cliente';
    if (duracaoEfetiva() <= 0) novosErros.duracao = 'Informe a duração do atendimento';
    const c = achaConflito(data, hora);
    if (c) {
      novosErros.hora = 'Horário já ocupado';
    } else {
      const cp = achaConflitoCompromisso(data, hora);
      if (cp) novosErros.hora = 'Horário indisponível (compromisso)';
    }

    if (pago && !usarPacote && !sorteio && (status === 'agendado' || status === 'concluido') && !dataPagamento) {
      novosErros.dataPagamento = 'Informe a data do pagamento';
    }

    if (servicoIds.length === 0) {
      novosErros.servicos = usarPacote
        ? 'Selecione ao menos um serviço (do pacote ou avulso)'
        : 'Selecione ao menos um serviço';
    }

    if (usarPacote) {
      const excede = usosSelecionados.some((uso) => {
        const venda = pacotesDisponiveis.find((v) => v.id === uso.pacoteVendaId);
        if (!venda) return true;
        return Object.entries(uso.servicosQtd).some(([sid, q]) => {
          const saldo = Number(venda.servicos.find((s) => s.servicoId === sid)?.qtd || 0);
          return Number(q) > saldo;
        });
      });
      if (excede) novosErros.pacote = 'A quantidade excede o saldo disponível no pacote';
    } else {
      const valor = prepararDados().valor;
      if (valor < 0) novosErros.valor = 'Informe um valor válido';
      const sinalNum = parseCurrencyInput(sinalTexto);
      if (sinalNum > valor) novosErros.sinal = 'O sinal não pode ser maior que o valor';
    }
    if (descontoValor > totalSugerido) novosErros.desconto = 'O desconto não pode ser maior que o valor total';
    // Valida estoque dos produtos durante a venda
    const semEstoque = produtosItens.some((it) => {
      const p = produtos.find((x) => x.id === it.produtoId);
      return !p || Number(it.qtd) > Number(p.estoque || 0);
    });
    if (semEstoque) novosErros.produtos = 'A quantidade de produtos excede o estoque disponível';
    setErros(novosErros);
    return Object.keys(novosErros).length === 0;
  }

  function handleSalvar() {
    const ehPendencia = existente
      ? fechamento.pendencias.some((pendencia) => pendencia.id === existente.id)
      : false;
    if (!ehPendencia && checarBloqueio(fechamento.bloqueado, navigation, showToast)) return;
    if (!validar()) {
      const c = achaConflito(data, hora);
      if (c) {
        setConflitoModal(c);
      } else {
        const cp = achaConflitoCompromisso(data, hora);
        if (cp) setConflitoCompromisso(cp);
      }
      return;
    }
    const { valor } = prepararDados();
    const vaiCriarConta = !existente && !sorteio && valor > 0;
    if (vaiCriarConta) {
      setConfirmarConta(true);
      return;
    }
    finalizarSalvar(true);
  }

  function finalizarSalvar(gerarContaFinal: boolean) {
    // Devolve os usos de pacote e produtos do agendamento original (edição)
    if (existente) {
      restaurarUsosPacote(usosPacoteDoAgendamento(existente));
    }
    if (Array.isArray(existente?.produtos) && existente.produtos.length > 0) {
      restaurarEstoqueProdutos(existente.produtos);
    }

    const { descricao, duracaoNum, sinalNum, valor, pagoAtivo, contaCalc } = prepararDados();
    const cliente = clientes.find((c) => c.id === clienteId);
    const valorFinal = valor;
    const sinalFinal = sinalNum;
    const novosUsos = usarPacote ? usosSelecionados : [];
    if (novosUsos.length > 0) {
      debitarUsosPacote(novosUsos);
    }

    // Registra produtos vendidos (baixa estoque)
    if (produtosItens.length > 0) {
      baixarEstoqueProdutos(produtosItens);
    }

    const dadosAgendamento = {
      clienteId: clienteId as string,
      data,
      hora,
      servicos: servicoIds,
      servicosQtd: servicosQtdFinal,
      produtos: produtosItens,
      adicional: adicionalNum || undefined,
      desconto: descontoValor > 0 ? descontoValor : undefined,
      tipoDesconto: descontoValor > 0 ? tipoDesconto : undefined,
      valor: valorFinal,
      sinal: sinalFinal,
      pacoteVendaId: novosUsos[0]?.pacoteVendaId || null,
      usosPacote: novosUsos.length > 0 ? novosUsos : undefined,
      status,
      sorteio: Boolean(sorteio),
      duracao: duracaoNum,
      observacoes: observacoes.trim(),
    };

    // Conta que fica pendente após concluir o atendimento (para o dialog de pagamento)
    let contaIdAtual: string | null = null;

    if (existente) {
      updateAgendamento(existente.id, dadosAgendamento);
      if (contaVinculada) {
        if (sorteio || valorFinal <= 0) {
          deleteConta(contaVinculada.id);
        } else {
          const cc = contaCalc();
          updateConta(contaVinculada.id, {
            descricao: `${descricao} - ${cliente?.nome || ''}`,
            valor: valorFinal,
            valorPago: cc.valorPago,
            vencimento: cc.vencimento,
            clienteId,
            status: cc.status,
            dataPagamento: cc.dataPagamento,
          });
          contaIdAtual = contaVinculada.id;
        }
      }
    } else {
      const novo = addAgendamento(dadosAgendamento);
      const criaConta = gerarContaFinal && valorFinal > 0 && !sorteio;
      if (criaConta) {
        const centro = centroReceitaPadrao();
        const cc = contaCalc();
        const contaNova = addConta({
          tipo: 'receber',
          descricao: `${descricao} - ${cliente?.nome || ''}`,
          valor: valorFinal,
          valorPago: cc.valorPago,
          vencimento: cc.vencimento,
          centroCustoId: centro ? centro.id : null,
          clienteId,
          agendamentoId: novo.id,
          status: cc.status,
          dataPagamento: cc.dataPagamento,
        });
        contaIdAtual = contaNova.id;
      }
    }

    // Atendimento concluído com conta pendente: pergunta se a conta foi paga
    // antes de sair (fechar mantém a conclusão e a conta pendente).
    if (status === 'concluido' && !sorteio && valorFinal > 0 && !pagoAtivo && contaIdAtual) {
      setDialogPagar({ contaId: contaIdAtual, valor: valorFinal });
      return;
    }
    showToast(existente ? 'Agendamento atualizado' : 'Agendamento realizado');
    navigation.goBack();
  }

  function responderPagamento(pago: boolean) {
    const alvo = dialogPagar;
    setDialogPagar(null);
    if (pago && alvo?.contaId) {
      marcarContaStatus(alvo.contaId, 'quitado');
      showToast('Pagamento registrado');
    } else {
      showToast(existente ? 'Agendamento atualizado' : 'Agendamento realizado');
    }
    navigation.goBack();
  }

  function handleExcluir() {
    const ehPendencia = existente
      ? fechamento.pendencias.some((pendencia) => pendencia.id === existente.id)
      : false;
    if (!ehPendencia && checarBloqueio(fechamento.bloqueado, navigation, showToast)) return;
    if (!existente) return;
    Alert.alert(
      'Excluir agendamento',
      'Deseja excluir este agendamento? Os serviços usados de um pacote e os produtos serão devolvidos, e a conta financeira vinculada removida.',
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Excluir',
          style: 'destructive',
          onPress: () => {
            deleteAgendamento(existente.id);
            showToast('Agendamento excluído', 'error');
            navigation.goBack();
          },
        },
      ]
    );
  }

  function ConflitoModal() {
    if (!conflitoModal) return null;
    const cNome = clientes.find((x) => x.id === conflitoModal.clienteId)?.nome || 'Cliente';
    return (
      <AppModal
        visible={Boolean(conflitoModal)}
        onClose={() => setConflitoModal(null)}
        title="Horário já agendado"
        icon="time-outline"
        iconColor={colors.destructive}
      >
        <View style={styles.modalCard}>
          <View style={styles.modalRow}>
            <Text style={styles.modalLabel}>Cliente</Text>
            <Text style={styles.modalValue}>{cNome}</Text>
          </View>
          <View style={styles.modalRow}>
            <Text style={styles.modalLabel}>Serviço</Text>
            <Text style={styles.modalValue}>{formatAgendamentoServicos(conflitoModal)}</Text>
          </View>
          <View style={styles.modalRow}>
            <Text style={styles.modalLabel}>Data</Text>
            <Text style={styles.modalValue}>{formatDateBR(conflitoModal.data)}</Text>
          </View>
          <View style={styles.modalRow}>
            <Text style={styles.modalLabel}>Horário</Text>
            <Text style={styles.modalValue}>{conflitoModal.hora}</Text>
          </View>
        </View>
        <Text style={styles.modalHint}>
          Essa cliente já tem atendimento nesse período. Ajuste o horário para continuar.
        </Text>
        <Button title="Entendi" onPress={() => setConflitoModal(null)} style={{ marginTop: spacing.md }} />
      </AppModal>
    );
  }

  function ConflitoCompromissoModal() {
    if (!conflitoCompromisso) return null;
    return (
      <AppModal
        visible={Boolean(conflitoCompromisso)}
        onClose={() => setConflitoCompromisso(null)}
        title="Horário indisponível"
        icon="lock-closed-outline"
        iconColor={colors.destructive}
      >
        <View style={styles.modalCard}>
          <View style={styles.modalRow}>
            <Text style={styles.modalLabel}>Compromisso</Text>
            <Text style={styles.modalValue}>{conflitoCompromisso.titulo}</Text>
          </View>
          <View style={styles.modalRow}>
            <Text style={styles.modalLabel}>Data</Text>
            <Text style={styles.modalValue}>{formatDateBR(conflitoCompromisso.data)}</Text>
          </View>
          <View style={styles.modalRow}>
            <Text style={styles.modalLabel}>Horário</Text>
            <Text style={styles.modalValue}>
              {conflitoCompromisso.horaInicio} – {conflitoCompromisso.horaFim}
            </Text>
          </View>
        </View>
        <Text style={styles.modalHint}>
          Você tem um compromisso pessoal nesse período. Ajuste o horário do atendimento para continuar.
        </Text>
        <Button title="Entendi" onPress={() => setConflitoCompromisso(null)} style={{ marginTop: spacing.md }} />
      </AppModal>
    );
  }

  function ConfirmarContaModal() {
    return (
      <AppModal
        visible={confirmarConta}
        onClose={() => setConfirmarConta(false)}
        title="Gerar conta a receber?"
        icon="receipt-outline"
        iconColor={colors.primary}
      >
        <View style={styles.modalCard}>
          <View style={styles.modalRow}>
            <Text style={styles.modalLabel}>Cliente</Text>
            <Text style={styles.modalValue}>{clientes.find((c) => c.id === clienteId)?.nome || 'Cliente'}</Text>
          </View>
          <View style={styles.modalRow}>
            <Text style={styles.modalLabel}>Valor</Text>
            <Text style={styles.modalValue}>{formatCurrency(prepararDados().valor)}</Text>
          </View>
        </View>
        <Text style={styles.modalHint}>
          Uma conta a receber será criada automaticamente no Financeiro vinculada a este agendamento.
        </Text>
        <View style={styles.modalActions}>
          <Button
            title="Seguir sem conta"
            variant="outline"
            onPress={() => {
              setConfirmarConta(false);
              finalizarSalvar(false);
            }}
            style={{ flex: 1, marginRight: spacing.sm }}
          />
          <Button
            title="Gerar conta"
            onPress={() => {
              setConfirmarConta(false);
              finalizarSalvar(true);
            }}
            style={{ flex: 1 }}
          />
        </View>
      </AppModal>
    );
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
            subtitle="Você precisa ter ao menos uma cliente cadastrada para criar um agendamento"
            actionLabel="Cadastrar Cliente"
            onAction={() =>
              tabNavigation?.navigate('ClientesTab', { screen: 'ClienteForm', params: { clienteId: null }, initial: false })
            }
          />
        </ScrollView>
      </Screen>
    );
  }

  return (
    <Screen>
      <ScrollView contentContainerStyle={{ padding: spacing.lg, paddingBottom: spacing.giant }}>
        <Card style={styles.formSection}>
          <ClienteSearchField
            clientes={clientes}
            selected={clienteSelecionado}
            required
            error={erros.cliente}
            onSelect={(cliente) => handleClienteChange(cliente.id)}
            onCadastrar={(nomeBusca) => {
              flagCadastroCliente.current = Date.now();
              tabNavigation?.navigate('ClientesTab', {
                screen: 'ClienteForm',
                params: { clienteId: null, nomePreset: nomeBusca || null },
                initial: false,
              });
            }}
          />

          <View style={styles.row}>
            <View style={{ flex: 1, marginRight: spacing.sm }}>
              <DateField label="Data" required value={data} onChange={handleDataChange} />
            </View>
            <View style={{ flex: 1 }}>
              <TimeField label="Horário" required value={hora} onChange={handleHoraChange} />
            </View>
          </View>
          {erros.hora ? <Text style={styles.erroText}>{erros.hora}</Text> : null}
        </Card>

        {pacotesDisponiveis.length > 0 ? (
          <TouchableOpacity
            style={styles.switchRow}
            onPress={() => handleUsarPacote(!usarPacote)}
            activeOpacity={0.8}
            accessibilityRole="switch"
            accessibilityState={{ checked: usarPacote }}
          >
            <View style={{ flex: 1 }}>
              <Text style={styles.switchTitle}>Usar pacote da cliente</Text>
              <Text style={styles.switchSubtitle}>
                {usarPacote ? 'Os serviços sairão do saldo do pacote, sem cobrança' : 'Descontar os serviços de um pacote contratado'}
              </Text>
            </View>
            <Switch
              value={usarPacote}
              onValueChange={handleUsarPacote}
              trackColor={{ false: colors.border, true: colors.primarySoft }}
              thumbColor={usarPacote ? colors.primary : colors.primaryForeground}
            />
          </TouchableOpacity>
        ) : null}

        {usarPacote ? (
          <>
            {pacotesDisponiveis.map((venda) => (
              <View key={venda.id} style={{ marginTop: spacing.md }}>
                <CheckboxStepper
                  label={`${nomePacoteVenda(venda)} · comprado em ${formatDateBR(venda.vendidoEm)} · restam ${totalQtdVenda(venda)}`}
                  placeholder="Usar itens deste pacote"
                  options={opcoesPacoteServicos(venda)}
                  emptyMessage="Sem saldo neste pacote"
                  onToggle={(sid) => togglePacoteItem(venda.id, sid)}
                  onIncrement={(sid) => incrementPacoteItem(venda.id, sid)}
                  onDecrement={(sid) => decrementPacoteItem(venda.id, sid)}
                />
              </View>
            ))}
            {erros.pacote ? <Text style={styles.erroText}>{erros.pacote}</Text> : null}
            {resumoUsos ? <Text style={styles.somaText}>{resumoUsos}</Text> : null}

            {servicos.length > 0 ? (
              <>
                <Text style={[styles.label, { marginTop: spacing.md }]}>Serviços avulsos (cobrados fora do pacote)</Text>
                <CheckboxStepper
                  placeholder="Selecionar serviços avulsos"
                  options={opcoesServicos()}
                  emptyMessage="Nenhum serviço disponível"
                  onToggle={toggleService}
                  onIncrement={incrementService}
                  onDecrement={decrementService}
                />
                {servicoIdsAvulsos.length > 0 ? (
                  <Text style={styles.somaText}>Avulsos serão cobrados: {formatCurrency(somaServicos)}</Text>
                ) : null}
              </>
            ) : null}
            {erros.servicos ? <Text style={styles.erroText}>{erros.servicos}</Text> : null}
          </>
        ) : servicos.length === 0 ? (
          <>
            <Text style={styles.label}>Serviços</Text>
            <View style={styles.semServicos}>
              <Text style={styles.semServicosText}>
                Nenhum serviço cadastrado. Cadastre os serviços com nome e preço antes de agendar.
              </Text>
              <Button
                title="Cadastrar Serviço"
                variant="outline"
                onPress={() =>
                  tabNavigation?.navigate('DashboardTab', { screen: 'ServicoForm', params: { servicoId: null }, initial: false })
                }
                style={{ marginTop: spacing.sm }}
              />
            </View>
          </>
        ) : (
          <>
            <CheckboxStepper
              label="Serviços"
              options={opcoesServicos()}
              emptyMessage="Nenhum serviço disponível"
              onToggle={toggleService}
              onIncrement={incrementService}
              onDecrement={decrementService}
            />
            {servicoIds.length > 0 ? (
              <Text style={styles.somaText}>Soma dos serviços: {formatCurrency(somaServicos)}</Text>
            ) : null}
            {erros.servicos ? <Text style={styles.erroText}>{erros.servicos}</Text> : null}
          </>
        )}

        {/* Adicionais: venda de produtos + valor extra livre */}
        <View style={styles.adicionalHeader}>
          <Ionicons name="bag-handle-outline" size={18} color={colors.primary} />
          <Text style={styles.adicionalTitle}>Adicionais (produtos vendidos)</Text>
        </View>
        <CheckboxStepper
          placeholder="Selecionar produtos"
          options={opcoesProdutos()}
          emptyMessage={produtos.length === 0 ? 'Nenhum produto cadastrado' : 'Sem produtos com estoque'}
          onToggle={toggleProduto}
          onIncrement={incrementProduto}
          onDecrement={decrementProduto}
        />
        {erros.produtos ? <Text style={styles.erroText}>{erros.produtos}</Text> : null}
        {somaProdutos > 0 ? (
          <Text style={styles.somaText}>Produtos: {formatCurrency(somaProdutos)}</Text>
        ) : null}

        {usarPacote ? (
          <Text style={styles.avisoConta}>
            Itens de pacote não geram cobrança. Serviços avulsos, produtos e adicionais entram no valor
            e geram conta a receber quando aplicável.
          </Text>
        ) : (
          <>
            <Input
              label="Valor"
              required
              value={valorTexto}
              onChangeText={(t) => {
                setValorTexto(maskCurrencyInput(t));
                setValorEditado(true);
              }}
              placeholder="R$ 0,00"
              keyboardType="decimal-pad"
              error={erros.valor}
              editable={!sorteio}
            />
            {!sorteio && valorEditado && (servicoIds.length > 0 || produtosItens.length > 0 || adicionalNum > 0) ? (
              <TouchableOpacity onPress={usarSoma} style={styles.recalcularWrap}>
                <Text style={styles.recalcular}>Usar soma total ({formatCurrency(totalSugerido)})</Text>
              </TouchableOpacity>
            ) : null}

            <Input
              label="Adicional (valor extra)"
              value={adicionalTexto}
              onChangeText={handleAdicionalChange}
              placeholder="R$ 0,00"
              keyboardType="decimal-pad"
              style={{ marginTop: spacing.sm }}
            />

            {totalSugerido > 0 ? (
              <>
                <Text style={[styles.label, { marginTop: spacing.sm }]}>Desconto</Text>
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
                  error={erros.desconto}
                  style={{ marginTop: spacing.sm }}
                />
                {descontoValor > 0 ? (
                  <Card style={{ marginTop: spacing.sm }}>
                    <View style={styles.totalRow}>
                      <Text style={styles.totalLabel}>Valor total</Text>
                      <Text style={styles.totalLabel}>{formatCurrency(totalSugerido)}</Text>
                    </View>
                    <View style={styles.totalRow}>
                      <Text style={styles.totalLabel}>Desconto</Text>
                      <Text style={styles.totalDiscount}>-{formatCurrency(descontoValor)}</Text>
                    </View>
                    <View style={styles.totalDivider}>
                      <Text style={styles.totalStrong}>Total com desconto</Text>
                      <Text style={styles.totalValue}>{formatCurrency(valorFinalDescontado)}</Text>
                    </View>
                  </Card>
                ) : null}
              </>
            ) : null}

            <Input
              label="Sinal (valor recebido antecipado)"
              value={sinalTexto}
              onChangeText={(t) => setSinalTexto(maskCurrencyInput(t))}
              placeholder="R$ 0,00"
              keyboardType="decimal-pad"
              error={erros.sinal}
              editable={!sorteio}
            />
            {!sorteio && parseCurrencyInput(sinalTexto) > 0 ? (
              <Text style={styles.avisoConta}>
                O sinal será registrado como pagamento parcial da conta a receber gerada.
              </Text>
            ) : null}

            <TouchableOpacity
              style={styles.switchRow}
              onPress={() => handleSorteio(!sorteio)}
              activeOpacity={0.8}
              accessibilityRole="switch"
              accessibilityState={{ checked: sorteio }}
            >
              <View style={{ flex: 1 }}>
                <Text style={styles.switchTitle}>Foi sorteio?</Text>
                <Text style={styles.switchSubtitle}>
                  {sorteio
                    ? 'Sorteio/premiação: valor zerado, sem conta a receber'
                    : 'Ative se o atendimento foi um sorteio (sem cobrança)'}
                </Text>
              </View>
              <Switch
                value={sorteio}
                onValueChange={handleSorteio}
                trackColor={{ false: colors.border, true: colors.primarySoft }}
                thumbColor={sorteio ? colors.primary : colors.primaryForeground}
              />
            </TouchableOpacity>
          </>
        )}

        <Input
          label="Duração estimada (minutos)"
          required
          value={duracao}
          onChangeText={(t) => {
            setDuracao((t || '').replace(/\D/g, ''));
            setDuracaoEditado(true);
            if (parseInt(t.replace(/\D/g, ''), 10) > 0) setErros((p) => ({ ...p, duracao: undefined }));
          }}
          placeholder="Ex: 45"
          keyboardType="number-pad"
          error={erros.duracao}
          style={{ marginTop: spacing.md }}
        />
        {duracaoSugerida > 0 ? (
          <TouchableOpacity
            onPress={() => {
              setDuracao(String(duracaoSugerida));
              setDuracaoEditado(false);
              setErros((p) => ({ ...p, duracao: undefined }));
            }}
            style={styles.recalcularWrap}
          >
            <Text style={styles.recalcular}>Sugestão: soma dos serviços ({duracaoSugerida} min)</Text>
          </TouchableOpacity>
        ) : null}

        {!usarPacote && !sorteio && (status === 'agendado' || status === 'concluido') ? (
          <TouchableOpacity
            style={styles.switchRow}
            onPress={() => setPago((v) => !v)}
            activeOpacity={0.8}
            accessibilityRole="switch"
            accessibilityState={{ checked: pago }}
          >
            <View style={{ flex: 1 }}>
              <Text style={styles.switchTitle}>Já foi pago</Text>
              <Text style={styles.switchSubtitle}>
                {pago ? 'Conta a receber será marcada como quitada' : 'A conta a receber permanecerá pendente'}
              </Text>
            </View>
            <Switch
              value={pago}
              onValueChange={setPago}
              trackColor={{ false: colors.border, true: colors.primarySoft }}
              thumbColor={pago ? colors.primary : colors.primaryForeground}
            />
          </TouchableOpacity>
        ) : null}
        {pago && !usarPacote && !sorteio && (status === 'agendado' || status === 'concluido') ? (
          <DateField label="Data do pagamento" value={dataPagamento} onChange={setDataPagamento} />
        ) : null}
        {pago && !usarPacote && !sorteio && (status === 'agendado' || status === 'concluido') && erros.dataPagamento ? (
          <Text style={styles.erroText}>{erros.dataPagamento}</Text>
        ) : null}

        <Text style={styles.label}>Status</Text>
        <SegmentedControl
          options={[
            { label: 'Agendado', value: 'agendado' },
            { label: 'Concluído', value: 'concluido' },
            { label: 'Cancelado', value: 'cancelado' },
            { label: 'Faltou', value: 'faltou' },
          ]}
          value={status}
          onChange={setStatus}
        />

        <Input
          label="Observações"
          value={observacoes}
          onChangeText={setObservacoes}
          placeholder="Detalhes do atendimento"
          multiline
          style={{ marginTop: spacing.md }}
        />

        {contaVinculada ? (
          <Text style={styles.avisoConta}>
            Este agendamento possui uma conta a receber vinculada no Financeiro.
          </Text>
        ) : null}

        <Button title="Salvar" onPress={handleSalvar} style={{ marginTop: spacing.md }} />
        {existente ? (
          <Button title="Excluir Agendamento" variant="destructive" onPress={handleExcluir} style={{ marginTop: spacing.sm }} />
        ) : null}
      </ScrollView>

      <ConflitoModal />
      <ConflitoCompromissoModal />
      <ConfirmarContaModal />
      <ContaPagaDialog
        visible={dialogPagar !== null}
        valor={dialogPagar?.valor || 0}
        title="A conta foi paga?"
        subtitle="O atendimento foi concluído. Confirme o pagamento para quitar a conta ou deixe como pendente no Financeiro."
        onDismiss={() => responderPagamento(false)}
        onResponder={responderPagamento}
      />
    </Screen>
  );
}

function createStyles({ colors, spacing, radius, typography }: {
  colors: ThemeColors;
  spacing: typeof import('../design-system').spacing;
  radius: typeof import('../design-system').radius;
  typography: typeof import('../design-system').typography;
}) {
  return StyleSheet.create({
    row: { flexDirection: 'row' },
    formSection: { marginBottom: spacing.lg },
    label: {
      ...typography.caption,
      color: colors.mutedForeground,
      marginBottom: spacing.xs,
      marginTop: spacing.xs,
    },
    semServicos: {
      backgroundColor: colors.muted,
      borderColor: colors.border,
      borderWidth: 1,
      borderRadius: radius.md,
      padding: spacing.lg,
      marginBottom: spacing.sm,
    },
    semServicosText: { ...typography.caption, color: colors.mutedForeground },
    somaText: {
      ...typography.caption,
      color: colors.primaryText,
      marginTop: spacing.md,
      marginBottom: spacing.sm,
    },
    recalcularWrap: { alignItems: 'center', marginTop: -spacing.sm, marginBottom: spacing.lg },
    recalcular: { ...typography.caption, color: colors.primaryText },
    erroText: { ...typography.micro, color: colors.destructive, marginTop: -spacing.md, marginBottom: spacing.sm },
    switchRow: {
      flexDirection: 'row',
      alignItems: 'center',
      minHeight: 64,
      backgroundColor: colors.muted,
      borderColor: colors.border,
      borderWidth: 1,
      borderRadius: radius.md,
      padding: spacing.lg,
      marginTop: spacing.sm,
    },
    switchTitle: { ...typography.bodyStrong, color: colors.foreground },
    switchSubtitle: { ...typography.micro, color: colors.mutedForeground, marginTop: spacing.xs },
    avisoConta: {
      ...typography.micro,
      color: colors.mutedForeground,
      backgroundColor: colors.muted,
      padding: spacing.lg,
      borderRadius: radius.md,
      marginTop: spacing.sm,
    },
    totalRow: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      paddingVertical: spacing.xs,
    },
    totalLabel: { ...typography.caption, color: colors.mutedForeground },
    totalDiscount: { ...typography.caption, color: colors.destructive },
    totalDivider: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      paddingVertical: spacing.xs,
      borderTopWidth: 1,
      borderTopColor: colors.border,
      marginTop: spacing.xs,
    },
    totalStrong: { ...typography.bodyStrong, color: colors.foreground },
    totalValue: { ...typography.bodyStrong, color: colors.primaryText },
    adicionalHeader: { flexDirection: 'row', alignItems: 'center', marginTop: spacing.lg, marginBottom: spacing.sm },
    adicionalTitle: { ...typography.caption, color: colors.foreground, marginLeft: spacing.sm },
    modalCard: {
      backgroundColor: colors.muted,
      borderRadius: radius.md,
      padding: spacing.lg,
    },
    modalRow: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: spacing.xs },
    modalLabel: { ...typography.caption, color: colors.mutedForeground },
    modalValue: {
      ...typography.caption,
      color: colors.foreground,
      flex: 1,
      textAlign: 'right',
      marginLeft: spacing.lg,
    },
    modalHint: { ...typography.caption, color: colors.mutedForeground, marginTop: spacing.lg },
    modalActions: { flexDirection: 'row', marginTop: spacing.lg },
  });
}
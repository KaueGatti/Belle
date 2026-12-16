import { STORAGE_KEYS, loadItem, saveItem } from './storage';
import { horaParaMin } from './format';
import type {
  Agendamento,
  Conta,
  Fechamento,
  PacoteVendido,
  RelatorioFechamento,
  ResolucaoFechamento,
} from '../types/entities';

export interface ConfigFechamento {
  hora: string; // 'HH:mm' — horário em que o dia é fechado
  intervaloMin: number; // lembrete insistente enquanto houver pendência
}

export const HORA_FECHAMENTO_PADRAO = '20:00';
export const INTERVALO_LEMBRETE_PADRAO = 30;
export const HORA_LEMBRETE_MANHA = 8;
export const INTERVALO_MIN_MINUTOS = 10;
export const INTERVALO_MAX_MINUTOS = 240;
const ANTECEDENCIA_FECHAMENTO = 6 * 60; // fechamento até 06:00 pertence ao dia anterior
const JANELA_RELATORIOS = 30; // dias olhados para trás ao procurar relatório em aberto

function pad(valor: number) {
  return String(valor).padStart(2, '0');
}

export function horaFechamentoValida(hora: string): boolean {
  if (!/^\d{2}:\d{2}$/.test(hora)) return false;
  const minutos = horaParaMin(hora);
  return minutos >= 0 && minutos <= 24 * 60 - 1;
}

export function normalizarConfig(config: Partial<ConfigFechamento> | null | undefined): ConfigFechamento {
  const hora = config?.hora && horaFechamentoValida(config.hora) ? config.hora : HORA_FECHAMENTO_PADRAO;
  const intervalo = Number(config?.intervaloMin);
  return {
    hora,
    intervaloMin:
      Number.isFinite(intervalo) && intervalo >= INTERVALO_MIN_MINUTOS && intervalo <= INTERVALO_MAX_MINUTOS
        ? Math.round(intervalo)
        : INTERVALO_LEMBRETE_PADRAO,
  };
}

export async function loadConfigFechamento(): Promise<ConfigFechamento> {
  const [hora, intervalo] = await Promise.all([
    loadItem<string>(STORAGE_KEYS.FECHAMENTO_HORA, HORA_FECHAMENTO_PADRAO),
    loadItem<number>(STORAGE_KEYS.FECHAMENTO_INTERVALO, INTERVALO_LEMBRETE_PADRAO),
  ]);
  return normalizarConfig({ hora, intervaloMin: intervalo });
}

export async function saveConfigFechamento(config: ConfigFechamento): Promise<void> {
  const normalizada = normalizarConfig(config);
  await Promise.all([
    saveItem(STORAGE_KEYS.FECHAMENTO_HORA, normalizada.hora),
    saveItem(STORAGE_KEYS.FECHAMENTO_INTERVALO, normalizada.intervaloMin),
  ]);
}

export function isoDeData(data: Date): string {
  return `${data.getFullYear()}-${pad(data.getMonth() + 1)}-${pad(data.getDate())}`;
}

export function isoDeTimestamp(timestamp: number): string {
  return isoDeData(new Date(timestamp));
}

export function addDiasISO(iso: string, dias: number): string {
  const [ano, mes, dia] = iso.split('-').map(Number);
  const data = new Date(ano, (mes || 1) - 1, dia || 1);
  data.setDate(data.getDate() + dias);
  return isoDeData(data);
}

export function dataHoraAgendamento(agendamento: Agendamento): Date | null {
  if (!agendamento.data || !agendamento.hora) return null;
  const [ano, mes, dia] = agendamento.data.split('-').map(Number);
  const minutos = horaParaMin(agendamento.hora);
  if (!ano || !mes || !dia || Number.isNaN(minutos)) return null;
  return new Date(ano, mes - 1, dia, Math.floor(minutos / 60), minutos % 60, 0, 0);
}

export interface UltimoFechamento {
  dia: string;
  instante: Date;
}

// Dia mais recente que já foi fechado, considerando o horário configurado.
// Fechamentos marcados para a madrugada (até 06:00) fecham o dia anterior.
export function ultimoFechamento(agora: Date, hora: string): UltimoFechamento {
  const minutos = horaParaMin(horaFechamentoValida(hora) ? hora : HORA_FECHAMENTO_PADRAO);
  const hoje = isoDeData(agora);
  const [ano, mes, dia] = hoje.split('-').map(Number);

  let instante = new Date(ano, mes - 1, dia, Math.floor(minutos / 60), minutos % 60, 0, 0);
  let diaFechado = hoje;

  if (instante.getTime() > agora.getTime()) {
    diaFechado = addDiasISO(hoje, -1);
    instante = new Date(instante.getTime() - 24 * 60 * 60 * 1000);
  }

  if (minutos <= ANTECEDENCIA_FECHAMENTO) {
    diaFechado = addDiasISO(diaFechado, -1);
  }

  return { dia: diaFechado, instante };
}

export interface EstadoFechamento {
  fechadoAte: string;
  instante: Date;
  pendencias: Agendamento[];
  bloqueantes: Agendamento[];
  bloqueado: boolean;
  diasPendentes: string[];
}

// Pendência = agendamento com status 'agendado' cujo horário já passou.
export function pendenciasDe(agendamentos: Agendamento[], agora: Date): Agendamento[] {
  return agendamentos
    .filter((agendamento) => {
      if (agendamento.status !== 'agendado') return false;
      const quando = dataHoraAgendamento(agendamento);
      return Boolean(quando && quando.getTime() < agora.getTime());
    })
    .sort((a, b) => `${a.data} ${a.hora}`.localeCompare(`${b.data} ${b.hora}`));
}

export function estadoFechamento(
  agendamentos: Agendamento[],
  config: ConfigFechamento,
  agora: Date
): EstadoFechamento {
  const { dia, instante } = ultimoFechamento(agora, config.hora);
  const pendencias = pendenciasDe(agendamentos, agora);
  const bloqueantes = pendencias.filter((agendamento) => agendamento.data <= dia);
  const dias = Array.from(new Set(bloqueantes.map((agendamento) => agendamento.data))).sort();

  return {
    fechadoAte: dia,
    instante,
    pendencias,
    bloqueantes,
    bloqueado: bloqueantes.length > 0,
    diasPendentes: dias,
  };
}

export function agruparPendenciasPorDia(pendencias: Agendamento[]) {
  const grupos: Record<string, Agendamento[]> = {};
  pendencias.forEach((agendamento) => {
    if (!grupos[agendamento.data]) grupos[agendamento.data] = [];
    grupos[agendamento.data].push(agendamento);
  });
  return Object.keys(grupos)
    .sort()
    .map((dia) => ({ dia, itens: grupos[dia] }));
}

function soma(valores: number[]) {
  return valores.reduce((total, valor) => total + valor, 0);
}

export function relatorioDoDia(
  dia: string,
  agendamentos: Agendamento[],
  contas: Conta[],
  pacotesVendidos: PacoteVendido[],
  resolucoes: ResolucaoFechamento[]
): RelatorioFechamento {
  const doDia = agendamentos.filter((agendamento) => agendamento.data === dia);
  const remarcados = resolucoes.filter((r) => r.acao === 'remarcou').length;

  const ganhos = soma(
    contas
      .filter((c) => c.tipo === 'receber' && c.status === 'quitado' && c.dataPagamento === dia)
      .map((c) => Number(c.valorPago || c.valor || 0))
  );

  const gastos = soma(
    contas
      .filter((c) => c.tipo === 'pagar' && c.status === 'quitado' && c.dataPagamento === dia)
      .map((c) => Number(c.valorPago || c.valor || 0))
  );

  const vendasPacote = pacotesVendidos.filter((venda) => venda.vendidoEm === dia).length;
  const vendasAvulsas = contas.filter(
    (c) =>
      c.tipo === 'receber' &&
      !c.agendamentoId &&
      !c.pacoteVendaId &&
      isoDeTimestamp(Number(c.createdAt || 0)) === dia
  ).length;

  return {
    dia,
    ganhos,
    gastos,
    vendas: vendasPacote + vendasAvulsas,
    concluidos: doDia.filter((a) => a.status === 'concluido').length,
    cancelados: doDia.filter((a) => a.status === 'cancelado').length,
    faltas: doDia.filter((a) => a.status === 'faltou').length,
    remarcados,
    agendamentos: doDia.length,
  };
}

// Dias fechados que ainda não tiveram relatório gerado, do mais antigo ao mais novo:
// o último dia fechado + os dias antigos que ainda têm pendência acumulada.
// (Evita despejar um relatório por dia de todo o histórico na primeira abertura.)
export function diasSemRelatorio(
  agendamentos: Agendamento[],
  contas: Conta[],
  pacotesVendidos: PacoteVendido[],
  fechamentos: Fechamento[],
  config: ConfigFechamento,
  agora: Date
): string[] {
  const { dia: fechadoAte } = ultimoFechamento(agora, config.hora);
  const limite = addDiasISO(fechadoAte, -JANELA_RELATORIOS);

  const comDados = new Set<string>();
  agendamentos.forEach((a) => {
    if (a.data) comDados.add(a.data);
  });
  contas.forEach((c) => {
    if (c.dataPagamento) comDados.add(c.dataPagamento);
  });
  pacotesVendidos.forEach((v) => {
    if (v.vendidoEm) comDados.add(v.vendidoEm);
  });

  const gerados = new Set(fechamentos.filter((f) => f.geradoEm).map((f) => f.dia));
  const candidatos = new Set<string>();

  if (comDados.has(fechadoAte)) candidatos.add(fechadoAte);
  pendenciasDe(agendamentos, agora).forEach((pendencia) => {
    if (pendencia.data <= fechadoAte && comDados.has(pendencia.data)) {
      candidatos.add(pendencia.data);
    }
  });

  return Array.from(candidatos)
    .filter((dia) => dia >= limite && !gerados.has(dia))
    .sort();
}

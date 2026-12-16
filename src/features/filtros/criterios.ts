import type { CriteriosFiltro } from '../../types/entities';

// Critérios das telas, guardados como strings para caber inteiros no
// `CriteriosFiltro` (Record serializável) do filtro salvo e do espelho na nuvem.

export interface CriteriosAgenda {
  status: string[];
  clienteId: string | null;
  servicoId: string | null;
  pacoteVendaId: string | null;
}

export const AGENDA_VAZIO: CriteriosAgenda = {
  status: [],
  clienteId: null,
  servicoId: null,
  pacoteVendaId: null,
};

function texto(valor: CriteriosFiltro[string]): string | null {
  return typeof valor === 'string' && valor ? valor : null;
}

function lista(valor: CriteriosFiltro[string]): string[] {
  return Array.isArray(valor) ? valor.filter((v): v is string => typeof v === 'string') : [];
}

export function agendaDeCriterios(raw: CriteriosFiltro | null | undefined): CriteriosAgenda {
  if (!raw) return { ...AGENDA_VAZIO };
  return {
    status: lista(raw.status),
    clienteId: texto(raw.clienteId),
    servicoId: texto(raw.servicoId),
    pacoteVendaId: texto(raw.pacoteVendaId),
  };
}

export function criteriosDeAgenda(c: CriteriosAgenda): CriteriosFiltro {
  return {
    status: c.status,
    clienteId: c.clienteId,
    servicoId: c.servicoId,
    pacoteVendaId: c.pacoteVendaId,
  };
}

export function agendaTemFiltro(c: CriteriosAgenda): boolean {
  return c.status.length > 0 || Boolean(c.clienteId || c.servicoId || c.pacoteVendaId);
}

export interface PeriodoCriterio {
  key: string;
  start: string;
  end: string;
}

export type AgruparFinanceiro = 'dia' | 'mes';

export interface CriteriosFinanceiro {
  status: string[];
  clienteId: string | null;
  centroCustoId: string | null;
  periodo: PeriodoCriterio | null;
  agrupar: AgruparFinanceiro;
}

export const FINANCEIRO_VAZIO: CriteriosFinanceiro = {
  status: [],
  clienteId: null,
  centroCustoId: null,
  periodo: null,
  agrupar: 'dia',
};

export function financeiroDeCriterios(
  raw: CriteriosFiltro | null | undefined
): CriteriosFinanceiro {
  if (!raw) return { ...FINANCEIRO_VAZIO };
  const key = texto(raw.periodoKey);
  const inicio = texto(raw.periodoInicio);
  const fim = texto(raw.periodoFim);
  const agrupar = raw.agrupar === 'mes' ? 'mes' : 'dia';
  return {
    status: lista(raw.status),
    clienteId: texto(raw.clienteId),
    centroCustoId: texto(raw.centroCustoId),
    periodo: key && inicio && fim ? { key, start: inicio, end: fim } : null,
    agrupar,
  };
}

export function criteriosDeFinanceiro(c: CriteriosFinanceiro): CriteriosFiltro {
  return {
    status: c.status,
    clienteId: c.clienteId,
    centroCustoId: c.centroCustoId,
    periodoKey: c.periodo?.key ?? null,
    periodoInicio: c.periodo?.start ?? null,
    periodoFim: c.periodo?.end ?? null,
    agrupar: c.agrupar,
  };
}

export function financeiroTemFiltro(c: CriteriosFinanceiro): boolean {
  return c.status.length > 0 || Boolean(c.clienteId || c.centroCustoId || c.periodo);
}

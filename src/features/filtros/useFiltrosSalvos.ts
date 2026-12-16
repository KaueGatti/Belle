import { useCallback, useMemo } from 'react';
import { useData } from '../../context/DataContext';
import type { CriteriosFiltro, FiltroEscopo, FiltroSalvo } from '../../types/entities';

export interface UseFiltrosSalvos {
  salvos: FiltroSalvo[];
  padrao: FiltroSalvo | null;
  salvar: (nome: string, criterios: CriteriosFiltro) => FiltroSalvo;
  atualizar: (id: string, criterios: CriteriosFiltro) => void;
  renomear: (id: string, nome: string) => void;
  excluir: (id: string) => void;
  definirPadrao: (id: string) => void;
}

export function useFiltrosSalvos(escopo: FiltroEscopo): UseFiltrosSalvos {
  const { filtrosSalvos, addFiltroSalvo, updateFiltroSalvo, deleteFiltroSalvo, definirFiltroPadrao } =
    useData();

  const salvos = useMemo(
    () =>
      filtrosSalvos
        .filter((f) => f.escopo === escopo)
        .sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR')),
    [filtrosSalvos, escopo]
  );

  const padrao = useMemo(() => salvos.find((f) => f.padrao) ?? null, [salvos]);

  const salvar = useCallback(
    (nome: string, criterios: CriteriosFiltro) =>
      addFiltroSalvo({ escopo, nome: nome.trim(), criterios, padrao: salvos.length === 0 }),
    [addFiltroSalvo, escopo, salvos.length]
  );

  const atualizar = useCallback(
    (id: string, criterios: CriteriosFiltro) => updateFiltroSalvo(id, { criterios }),
    [updateFiltroSalvo]
  );

  const renomear = useCallback(
    (id: string, nome: string) => updateFiltroSalvo(id, { nome: nome.trim() }),
    [updateFiltroSalvo]
  );

  const excluir = useCallback((id: string) => deleteFiltroSalvo(id), [deleteFiltroSalvo]);

  const definirPadrao = useCallback(
    (id: string) => definirFiltroPadrao(id),
    [definirFiltroPadrao]
  );

  return { salvos, padrao, salvar, atualizar, renomear, excluir, definirPadrao };
}

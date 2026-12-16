export type AgendamentoStatus = 'agendado' | 'concluido' | 'cancelado' | 'faltou';
export type ContaTipo = 'pagar' | 'receber';
export type ContaStatus = 'pendente' | 'quitado';
export type CentroCustoTipo = 'receita' | 'despesa' | 'ambos';
export type FormaPagamento = 'dinheiro' | 'pix' | 'cartao' | 'transferencia' | 'outro';

export interface ProdutoItem {
  produtoId: string;
  qtd: number;
}

export interface Produto {
  id: string;
  nome: string;
  preco: number;
  estoque: number;
  createdAt: number;
  updatedAt?: number;
}

export interface Cliente {
  id: string;
  nome: string;
  telefone?: string;
  email?: string;
  observacoes?: string;
  notes?: string;
  createdAt: number;
  updatedAt?: number;
}

// servicos: ids dos serviços atuais; servico: texto legado (agendamentos antigos)
export interface Agendamento {
  id: string;
  clienteId: string;
  data: string; // 'YYYY-MM-DD'
  hora: string; // 'HH:mm'
  servicos?: string[];
  servicosQtd?: Record<string, number>; // id do serviço -> quantidade
  produtos?: ProdutoItem[]; // produtos vendidos no agendamento
  adicional?: number; // valor extra livre (R$)
  desconto?: number; // valor absoluto do desconto (R$)
  tipoDesconto?: 'percent' | 'fixed'; // tipo do desconto (porcentagem ou valor fixo)
  servico?: string;
  valor: number;
  sinal?: number;
  status: AgendamentoStatus;
  sorteio?: boolean;
  formaPagamento?: FormaPagamento | null; // confirmada ao concluir (ou no fechamento do dia)
  duracao?: number; // em minutos
  observacoes?: string;
  pacoteVendaId?: string | null; // legado: um único pacote (mantido = 1º de usosPacote ao salvar)
  usosPacote?: UsoPacote[]; // múltiplos pacotes por agendamento (formato novo)
  createdAt: number;
  updatedAt?: number;
}

export interface Conta {
  id: string;
  tipo: ContaTipo;
  descricao: string;
  valor: number;
  vencimento: string; // 'YYYY-MM-DD'
  centroCustoId?: string | null;
  clienteId?: string | null;
  agendamentoId?: string | null;
  pacoteVendaId?: string | null;
  status: ContaStatus;
  valorPago: number;
  dataPagamento?: string | null;
  createdAt: number;
  updatedAt?: number;
}

export interface CentroCusto {
  id: string;
  nome: string;
  tipo: CentroCustoTipo;
  descricao?: string;
  createdAt: number;
  updatedAt?: number;
}

export interface Servico {
  id: string;
  nome: string;
  preco: number;
  duracao: number; // em minutos
  createdAt: number;
  updatedAt?: number;
}

export interface PacoteItem {
  servicoId: string;
  qtd: number; // em Pacote é a quantidade vendida; em PacoteVendido é o saldo restante
}

// Itens de um pacote vendido que serão usados em um agendamento.
// servicosQtd = { id do serviço -> quantidade consumida deste pacote }
export interface UsoPacote {
  pacoteVendaId: string;
  servicosQtd: Record<string, number>;
}

export interface Pacote {
  id: string;
  nome: string;
  valor: number;
  servicos: PacoteItem[];
  createdAt: number;
  updatedAt?: number;
}

export interface PacoteVendido {
  id: string;
  pacoteId: string | null; // null = pacote personalizado (montado na venda)
  nome?: string; // nome do pacote personalizado (quando pacoteId é null)
  clienteId: string;
  vendidoEm: string; // 'YYYY-MM-DD'
  valor: number;
  desconto: number;
  servicos: PacoteItem[];
  createdAt: number;
  updatedAt?: number;
}

// Bloco de horário indisponível (compromisso pessoal da profissional)
export interface Compromisso {
  id: string;
  titulo: string;
  data: string; // 'YYYY-MM-DD'
  horaInicio: string; // 'HH:mm'
  horaFim: string; // 'HH:mm'
  observacoes?: string;
  createdAt: number;
  updatedAt?: number;
}

// Filtro salvo (Agenda/Financeiro). `criterios` é o estado dos filtros da tela,
// serializado para caber no espelho da nuvem sem depender do formato de cada tela.
export type FiltroEscopo = 'agenda' | 'financeiro';
export type CriteriosFiltro = Record<string, string | string[] | null | undefined>;

export interface FiltroSalvo {
  id: string;
  escopo: FiltroEscopo;
  nome: string;
  criterios: CriteriosFiltro;
  padrao: boolean;
  createdAt: number;
  updatedAt?: number;
}

export type AcaoResolucao = 'concluiu' | 'remarcou' | 'cancelou' | 'faltou' | 'corrigiu';

// Auditoria de cada ação feita ao resolver uma pendência do fechamento.
export interface ResolucaoFechamento {
  id: string;
  agendamentoId: string;
  clienteNome: string;
  data: string; // dia original do agendamento
  acao: AcaoResolucao;
  detalhe?: string;
  feitoEm: number;
}

export interface RelatorioFechamento {
  dia: string;
  ganhos: number;
  gastos: number;
  vendas: number;
  concluidos: number;
  cancelados: number;
  faltas: number;
  remarcados: number;
  agendamentos: number;
}

// Um dia fechado: relatório do dia + auditoria das resoluções.
export interface Fechamento {
  id: string;
  dia: string;
  relatorio: RelatorioFechamento;
  resolucoes: ResolucaoFechamento[];
  geradoEm: number | null;
  createdAt: number;
  updatedAt?: number;
}

export interface DadosApp {
  clientes: Cliente[];
  agendamentos: Agendamento[];
  contas: Conta[];
  centrosCusto: CentroCusto[];
  servicos: Servico[];
  pacotes: Pacote[];
  pacotesVendidos: PacoteVendido[];
  produtos: Produto[];
  compromissos: Compromisso[];
  filtrosSalvos: FiltroSalvo[];
  fechamentos: Fechamento[];
}

export interface BackupSnapshot {
  versao: number;
  exportadoEm: string;
  dados: DadosApp;
}

// Registro espelhado no Supabase (tabela `registros`)
export interface RegistroRemoto {
  id: string;
  entidade: string;
  dados: unknown;
  updated_at: number | string;
  user_id?: string;
}

export interface Tombstone {
  entidade: string;
  id: string;
  deletedAt: number;
}

export interface SyncMeta {
  lastSyncAt: number | null;
  tombstones: Tombstone[];
}
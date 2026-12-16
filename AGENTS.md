# AGENTS.md — Belle 💅

Documento de referência do projeto para agentes de IA (e para quem desenvolve).
**Leia antes de mexer no código.** Ele descreve o estado real do repositório — se algo
divergir do código, o código vence e este arquivo deve ser corrigido no mesmo commit.

- Contrato visual (identidade, tom, princípios de UI): **`BELLE_DESIGN_SYSTEM.md`**.
- Configuração da nuvem (Supabase): **`SUPABASE_SETUP.md`** e `supabase.sql`.
- Documento de produto (para leigos): **`README.md`**.

---

## 1. Regras de segurança (inegociáveis)

1. **Não publique nada sem autorização explícita**: nada de `eas update`, `eas build`,
   `expo publish` nem `git push`. O app está instalado em aparelho de cliente e recebe
   atualizações OTA — publicar errado afeta o uso real.
2. Trabalhe na branch/worktree indicada no pedido. Não altere `main` sem pedido explícito.
3. **Regras de negócio vivem no `DataContext`** — não reimplemente cálculo de valor, saldo
   de pacote, estoque ou status de conta dentro de tela.
4. Não acrescente dependências sem aprovação. Não adicione biblioteca de UI: o design
   system é do projeto.
5. **Não adicione comentários** no código, salvo quando o pedido for para documentar algo
   não óbvio (o código atual tem poucos, só onde ajuda).

---

## 2. Visão geral

App móvel (Android/iOS, **Expo managed**) para profissionais de beleza autônomas
(manicures, cabeleireiras, maquiadoras, podólogas) com o nome de produto **Belle**.
Local-first: tudo em **AsyncStorage**, funciona offline; a nuvem (Supabase) é espelho opcional.

Módulos: agenda com status e conta a receber automática, clientes + histórico, serviços,
pacotes (venda com desconto, saldo, baixa por agendamento), produtos com estoque, financeiro
(a pagar/receber, pagamento parcial, reversão), centros de custo, compromissos (bloqueio de
horário), **fechamento do dia** (pendências, bloqueio de edição, relatórios e histórico),
lembretes locais, backup JSON e sincronização opcional com login Google.

---

## 3. Stack

| Categoria | Tecnologia | Versão |
|---|---|---|
| Plataforma | Expo (managed) | `~54.0.36` |
| UI | React Native / React | `0.81.5` / `19.1.0` |
| Linguagem | **TypeScript** (`strict`, `allowJs`) | `~5.9.2` |
| Navegação | `@react-navigation/native` + `native-stack` + `bottom-tabs` | `7.x` (`native-stack 7.18.6`, `bottom-tabs 7.18.14`) |
| Tipografia | `@expo-google-fonts/nunito` + `expo-font` | `0.4.2` / `~14.0.8` |
| Persistência | `@react-native-async-storage/async-storage` | `2.2.0` |
| Ícones | `@expo/vector-icons` (Ionicons) | `^15.1.1` |
| Gradientes | `expo-linear-gradient` | `~15.0.8` |
| Datas/horas | `@react-native-community/datetimepicker` | `8.4.4` |
| Notificações locais | `expo-notifications` | `~0.32.17` |
| OTA | `expo-updates` (EAS Update) | `~29.0.19` |
| Nuvem | `@supabase/supabase-js` + `expo-auth-session` + `expo-crypto` (PKCE) | `2.112.0` / `~7.0.11` / `~15.0.9` |
| Backup | `expo-file-system`, `expo-sharing`, `expo-document-picker` | `~19` / `~14` |
| Base | `react-native-safe-area-context` `~5.6`, `gesture-handler` `~2.28`, `screens` `~4.16`, `expo-navigation-bar` `~5.0` | — |

---

## 4. Rodar e validar

```bash
npm install
npx expo start                 # Metro + QR Code (Expo Go)
npx expo start --android
```

**Validação antes de cada commit** (é o que substitui testes automatizados — o projeto não tem suite):

```bash
npx tsc --noEmit                        # tipos: cobre .ts/.tsx
npx expo export --platform android      # bundle Metro: cobre .js também (gera dist/, ignorado)
```

> As telas `.js` **não** são checadas pelo `tsc` (`checkJs` desligado) e têm JSX, então
> `node --check` **não serve** para elas. O `expo export` é a validação de verdade para `.js`:
> ele quebra se um import deixou de existir.

Mudança nativa (novo módulo, permissão, `app.json`) exige **rebuild do APK**; só JS aceita OTA
(ver seção 12).

---

## 5. Estrutura

```
manicure-app/
├── App.tsx                     # providers (Theme > Data > Auth > Sync > NotificationSync > Toast), fontes, polyfill crypto
├── app.json                    # config Expo (scheme manicureapp, runtimeVersion appVersion, plugins)
├── eas.json                    # perfis preview (APK) e production (app-bundle)
├── tsconfig.json               # extend expo/tsconfig.base + strict
├── supabase.sql                # tabela `registros` + RLS
├── BELLE_DESIGN_SYSTEM.md      # contrato visual (vence em UI; código vence em negócio)
├── SUPABASE_SETUP.md
└── src/
    ├── design-system/          # tokens + tema + primitivos de UI (fonte única de estilo)
    │   ├── tokens.ts           # cores claro/escuro, spacing, radius, typography, shadows, zIndex
    │   ├── ThemeProvider.tsx   # useTheme(): mode/scheme/isDark/colors/tokens/setMode
    │   ├── useTheme.ts         # re-export
    │   ├── index.ts            # barrel (exporta tokens + componentes + tema)
    │   └── components/         # 16 primitivos (Button, Card, Chip, DateField, ...)
    ├── components/             # componentes de domínio do app (Input, Toast, SpeedDial, ...)
    ├── context/                # DataContext (regras + persistência), AuthContext, SyncContext
    ├── navigation/AppNavigator.tsx
    ├── screens/                # 20 telas (14 .js + 6 .tsx — migração em andamento)
    ├── types/                  # entities.ts, navigation.ts
    └── utils/                  # format, storage, notifications, backup, sync, supabase
```

**Dois conjuntos de componentes, papéis distintos** (não duplique):

- `src/design-system/` — **primitivos** agnósticos, todos lendo tokens. É onde nasce
  qualquer componente visual novo e reutilizável.
- `src/components/` — **componentes de domínio** do Belle (falam de cliente, agendamento,
  pacote), construídos **sobre** o design system.

---

## 6. Design System (obrigatório)

### 6.1 Tokens (`src/design-system/tokens.ts`)

- Cores **semânticas** com duas variantes: `lightColors` e `darkColors` (mesmas chaves).
  Chaves: `background, foreground, card, cardElevated, muted, mutedForeground, border,
  primary, primaryPressed, primaryForeground, primarySoft, primaryText, deep, accent,
  accentSoft, info, infoSoft, success, successSoft, warning, warningSoft, destructive,
  destructiveSoft, ring`.
- `gradientBrand = ['#7C3AED', '#EC4899']` — gradiente violeta→rosa, **uso restrito**
  (card de resumo, FAB, celebração). Nunca como decoração geral.
- `spacing` (grade de 4): `xs 4 · sm 8 · md 12 · lg 16 · xl 20 · xxl 24 · xxxl 32 · huge 40 · giant 56`.
- `radius`: `sm 10 · md 14 · lg 20 · xl 28 · full 999`.
- `typography`: `display 36/44 EB · numberLg 28/34 EB · title 22/28 B · subtitle 18/24 B ·
  body 16/24 R · bodyStrong 16/24 B · caption 14/20 SB · micro 12/16 SB`
  (EB = ExtraBold, B = Bold, SB = SemiBold, R = Regular — todas Nunito).
- `shadows.card` / `shadows.elevated`, `zIndex` (`base 0 · card 1 · fab 10 · overlay 20 · toast 30`).

### 6.2 Tema (`useTheme()`)

```ts
const { colors, spacing, radius, typography, shadows, isDark, mode, scheme, setMode } = useTheme();
```

- `mode`: `'auto' | 'light' | 'dark'` (escolha da pessoa, persistida em `@manicure_app:tema_modo`,
  ajustável em **Configurações → Aparência**). `scheme`/`isDark` são o resultado efetivo.
- **Regra dura:** nenhum hex, tamanho ou família de fonte solta em tela/componente. Se falta um
  token, ele nasce em `tokens.ts` (e nas duas variantes de cor).
- Toda tela precisa ficar boa nos **dois modos** — no escuro a elevação vem de borda, não de sombra.

### 6.3 Primitivos (`src/design-system/components/`)

| Componente | Props principais |
|---|---|
| `Button` | `title, onPress, variant ('primary'\|'outline'\|'danger'\|'ghost'), size ('lg'\|'md'\|'sm'), disabled, loading, icon, style` |
| `Card` | `children, variant ('default'\|'highlight' = gradiente), padding, style` |
| `Chip` | `label, selected, onPress, icon, accessibilityLabel` |
| `StatusChip` | `status, label` (agendado/concluído/cancelado, pendente/quitado, atrasado…) |
| `ListItem` / `ListItemCard` | `title, subtitle, leading, trailing, onPress, chevron` |
| `StatCard` | `label, value, hint, icon, tone ('default'\|'success'\|'destructive'\|'accent'), style` |
| `SectionHeader` | `title, actionLabel, onAction` |
| `EmptyState` | `icon (Ionicons), title, subtitle, actionLabel, onAction, action` |
| `ErrorState` | `title, subtitle, onRetry` |
| `LoadingState` | `message` |
| `Skeleton` | `width, height, borderRadius, style` |
| `Header` | `title, subtitle, right` |
| `Screen` | `children, style, animate` (fade + slide curto) |
| `DateField` | `label, value (ISO), onChange, required` |
| `PeriodFilter` | `value (PeriodoKey), onChange` — chips Todos/Hoje/Ontem/Amanhã/Semana/Mês/Período |

Importe pelo **barrel**: `import { Button, Card } from '../design-system'`.
(Seis telas antigas ainda usam caminho interno `design-system/components/X` — padronize ao tocar nelas.)

---

## 7. Componentes de domínio (`src/components/`)

| Componente | Para que serve |
|---|---|
| `Toast` | `ToastProvider` + `useToast()` → `showToast(msg, 'success'\|'error'\|'info')`. Topo, ~2,6s. **Todo CRUD dá feedback por ele.** |
| `Input` | Campo de texto com `label/error/required/multiline`, lê tokens |
| `SegmentedControl` | Alternador genérico `<T extends string>` (`options, value, onChange`) |
| `SelectField` | Select em bottom sheet (`label, value, options, onSelect, placeholder, emptyMessage`) |
| `TimeField` | Seletor de hora `'HH:mm'` (DateTimePicker) |
| `CheckboxStepper` | Combobox multivalor + stepper **só nos selecionados** (`options: {value,label,qtd,maxQtd,disabled,icon}[]`, `onToggle/onIncrement/onDecrement`) — usado em agendamento, venda de pacote e de produto |
| `StepperList` / `QtyStepper` | Lista com stepper / stepper de quantidade (base do `CheckboxStepper`) |
| `MultiSelect` / `MultiSelectField` | Seleção múltipla (base do `CheckboxStepper`) |
| `ClienteSearchField` | Busca de cliente com cadastro inline; auto-seleciona a recém-criada |
| `AppModal` | Bottom sheet **overlay in-screen** (não é `Modal` do RN) para o header nativo continuar tocável; fecha no voltar do Android |
| `ContaPagaDialog` | Dialog "Conta paga?" ao concluir agendamento (quita com data de hoje ou mantém pendente) |
| `SpeedDial` | Menu FAB em leque, montado globalmente no `AppNavigator` |
| `Fab` | FAB com gradiente (usado em telas que precisam de ação própria) |
| `Logo` | Logo vetorial (gradiente + `brush`, `showName`) |
| `NotificationSync` | Invisível: sincroniza notificações locais quando os dados mudam ou o app volta ao primeiro plano (fila serializada) |

---

## 8. Navegação (`src/navigation/AppNavigator.tsx`)

**4 abas**: `DashboardTab` (Início) · `AgendaTab` · `ClientesTab` · `FinanceiroTab`, cada uma com
seu `native-stack` tipado por `StackParamList` (`src/types/navigation.ts`).

| Stack | Rotas |
|---|---|
| Início | `Dashboard`, `Configuracoes`, `Servicos` (`modo`), `ServicoForm`, `PacoteForm`, `ProdutoForm`, `VendaProduto`, `CentroCusto`, `CentroCustoForm` |
| Agenda | `Agenda`, `AgendamentoForm` (`agendamentoId`, `clientePreset`), `CompromissoForm` (`compromissoId`) |
| Clientes | `Clientes`, `ClienteConsulta`, `ClienteForm` (`clienteId`, `nomePreset`), `ClienteHistorico`, `ClientePacotes`, `VendaPacote` (`clienteId`) |
| Financeiro | `Financeiro`, `ContaForm` (`contaId`, `tipoPreset`) |

Comportamentos que **não podem regredir**:

- **`initial: false` em toda navegação cruzada entre abas.** Sem isso o stack da aba nasce
  preguiçosamente **sem a tela-raiz** (`[CompromissoForm]`), e "Sair"/voltar param de funcionar.
  ```ts
  navigation.getParent<BottomTabNavigationProp<TabParamList>>()
    ?.navigate('AgendaTab', { screen: 'AgendamentoForm', params: { agendamentoId: id }, initial: false });
  ```
- **"Sair" global**: `useStackScreenOptions()` define `headerRight` → `irParaRaizDaAba()`, que faz
  `CommonActions.reset({ index: 0, routes: [{ name: TAB_ROOT_SCREEN[aba] }] })` com
  `target: <key do stack da aba>`. Telas-raiz (Dashboard, Agenda, Clientes, Financeiro)
  sobrescrevem com `headerRight: () => null`. **Nenhuma tela define `headerRight` próprio.**
- **Tocar na aba já focada = voltar à raiz da aba** (`screenListeners` → `tabPress` comparando
  `e.target` com a aba focada; o bottom-tabs v7 sozinho não faz nada nesse caso).
- **Não use `goBack()` para "voltar à raiz"**: no tab navigator ele cai em `backBehavior: 'firstRoute'`
  (vai para o Início sem desempilhar). Use `irParaRaizDaAba()`/`reset`.
- **`navigate` para rota já existente não desempilha** no `StackRouter` v7 — use `reset` para limpar.
- **SpeedDial** é montado no `AppNavigator` (fora das telas), `bottomOffset = 62 + insets.bottom`.
  Ações (renderizadas na ordem inversa, "Novo Agendamento" na base): Novo Agendamento, Novo
  Compromisso, Cadastrar Cliente, Vender Pacote, Serviços & Pacotes, Produtos, Nova Conta, Categorias.
  Fica **oculto** em `FAB_HIDDEN_SCREENS` (todos os formulários, VendaPacote/VendaProduto e Configurações).
- Android: `statusBarTranslucent: true` nas opções do stack — `headerStatusBarHeight` **é ignorado**
  pelo native-stack 7.18.6.
- Barra de navegação do Android é escondida no `App.tsx` (`setVisibilityAsync('hidden')`).

---

## 9. Telas (`src/screens/`)

14 em `.js` (sem checagem de tipos) e 6 em `.tsx`. Converta para `.tsx` a tela que for tocada
com profundidade (padrão do projeto: migração incremental).

| Tela | O que faz (resumo) |
|---|---|
| `DashboardScreen.js` | Card "Próximo atendimento" (abre o agendamento, WhatsApp), resumo financeiro com `PeriodFilter`, quick stats (clientes / hoje / pendências), timeline de próximos, engrenagem → Configurações |
| `AgendaScreen.js` | `SectionList` por dia com agendamentos **e compromissos**; filtros Próximos 7 dias (padrão, esconde cancelados) / Hoje / Todos; ação ✓ concluir (com `ContaPagaDialog` se há conta pendente); barra com cadeado (compromisso) + FAB (agendamento) |
| `AgendamentoFormScreen.tsx` (1409 l) | Tela mais complexa: cliente com busca/cadastro inline, data e hora com **conflito** (agendamento e compromisso), serviços com quantidade, **uso de múltiplos pacotes** (saldo real), produtos (estoque), adicional, desconto (% ou R$), valor e duração automáticos (com "usar soma total"), sorteio, "já foi pago"/sinal, status; modal "Gerar conta a receber?" na criação; edição nunca cria conta e restaura/re-debita pacote e estoque |
| `CompromissoFormScreen.tsx` | Bloqueio de horário: título (opcional), data, início/fim, observações; impede sobreposição com outro compromisso |
| `ClientesScreen.js` | Busca por nome **ou** telefone, lista com inicial do nome, FAB de cadastro |
| `ClienteConsultaScreen.js` | Ficha: avatar, contato, observações, nº de agendamentos e total recebido, pacotes vigentes, últimos atendimentos, ações (editar, vender/ver pacotes, novo agendamento) |
| `ClienteFormScreen.js` | Cadastro/edição/exclusão de cliente (nome, telefone mascarado, e-mail, observações) + resumo em edição |
| `ClienteHistoricoScreen.js` | Histórico completo de atendimentos da cliente (desc por data/hora) |
| `ClientePacotesScreen.js` | Pacotes da cliente, saldo restante, excluir venda (bloqueado se em uso; remove a conta vinculada) |
| `ServicosScreen.tsx` | Toggle Serviços / Pacotes / Produtos com contagem de uso, preço e ação "Vender" (produto) |
| `ServicoFormScreen.js` | CRUD de serviço (nome, preço, duração); exclusão bloqueada se usado |
| `PacoteFormScreen.js` | CRUD de pacote (serviços + quantidade + valor); exclusão bloqueada se vendido |
| `ProdutoFormScreen.tsx` | CRUD de produto (nome, preço, estoque); exclusão bloqueada se usado |
| `VendaPacoteScreen.tsx` | Venda de pacote do catálogo **ou montado na hora**; desconto %/R$; data da venda, valor já recebido e data de recebimento; gera conta a receber |
| `VendaProdutoScreen.tsx` | Venda de produtos com baixa de estoque; data, valor recebido; gera conta a receber |
| `FinanceiroScreen.js` | A receber / A pagar, `PeriodFilter`, chips Pendentes/Quitados/Todos, totais, "Atrasado", progresso do pago, pagamento (modal, parcial) e reverter |
| `ContaFormScreen.js` | CRUD de conta: tipo, descrição, valor, valor pago (parcial), vencimento, centro de custo obrigatório, cliente (só receber), data do pagamento |
| `CentroCustoScreen.js` | Categorias com tipo, nº de contas e total consolidado |
| `CentroCustoFormScreen.js` | CRUD de categoria (receita/despesa/ambos); exclusão bloqueada se houver conta |
| `SettingsScreen.js` | Aparência (tema), conta/sincronização (login Google, sync manual, sair), notificações (switch + diagnóstico: permissão, agendadas, teste em 10s), backup (compartilhar / salvar no celular / importar) |

---

## 10. Dados

### 10.1 Entidades (`src/types/entities.ts`)

- **Cliente** `{ nome, telefone?, email?, observacoes?, notes?, createdAt, updatedAt? }`
- **Agendamento** `{ clienteId, data 'YYYY-MM-DD', hora 'HH:mm', servicos? (ids), servicosQtd? {id:qtd}, produtos? [{produtoId,qtd}], adicional?, desconto? (R$), tipoDesconto? 'percent'|'fixed', servico? (legado), valor, sinal?, status 'agendado'|'concluido'|'cancelado', sorteio?, duracao? (min), observacoes?, usosPacote? [{pacoteVendaId, servicosQtd}], pacoteVendaId? (legado = 1º uso) }`
- **Conta** `{ tipo 'pagar'|'receber', descricao, valor, vencimento, centroCustoId?, clienteId?, agendamentoId?, pacoteVendaId?, status 'pendente'|'quitado', valorPago, dataPagamento? }`
- **CentroCusto** `{ nome, tipo 'receita'|'despesa'|'ambos', descricao? }`
- **Servico** `{ nome, preco, duracao (min) }`
- **Pacote** `{ nome, valor, servicos [{servicoId, qtd}] }` (qtd = quantidade vendida)
- **PacoteVendido** `{ pacoteId (null = personalizado), nome?, clienteId, vendidoEm, valor, desconto, servicos [{servicoId, qtd}] }` — **`qtd` aqui é o saldo restante**
- **Produto** `{ nome, preco, estoque }`
- **Compromisso** `{ titulo, data, horaInicio, horaFim, observacoes? }`

`DadosApp` reúne as 9 listas (base do backup e do sync). Todas as escritas carimbam `updatedAt`
(last-write-wins do sync).

### 10.2 Persistência (`src/utils/storage.ts`)

`STORAGE_KEYS`: `@manicure_app:` + `clientes, agendamentos, contas, centros_custo, servicos,
pacotes, pacotes_vendidos, produtos, compromissos`, mais `seeded_v1, notificacoes_enabled,
sync_meta, tema_modo`. Helpers `loadItem<T>(key, fallback)` / `saveItem(key, value)`.

`DataContext` grava cada lista num `useEffect` só **depois** do carregamento inicial
(`hasLoaded`) — nunca antes, para não zerar dados. Há **seed** de centros de custo na 1ª execução.

### 10.3 `DataContext` (`useData()`)

Estado: `loading` + as 9 listas. CRUD: `add/update/delete/get` para Cliente, Agendamento, Conta,
CentroCusto, Servico, Pacote, Produto, Compromisso. Extras:

- Financeiro: `pagarConta(id, valor, data?)` (acumula, quita em `>= valor`),
  `marcarContaStatus(id, 'pendente'|'quitado')`, `contaCountForCentro`, `centroReceitaPadrao()`.
- Serviços/uso: `servicoUsadoCount`, `pacoteUsadoCount`, `produtoUsadoCount`,
  `pacoteVendaUsadoCount`, `formatAgendamentoServicos`, `formatAgendamentoProdutos`.
- Pacotes: `venderPacote(clienteId, pacoteId, desconto?, {dataVenda, valorPago, dataRecebimento})`,
  `venderPacotePersonalizado(clienteId, nome, itens, desconto?, opcoes)`, `getPacoteVenda`,
  `nomePacoteVenda`, `pacotesAtivosDoCliente`, `totalQtdVenda`, `deletePacoteVenda(id)`,
  `debitarPacote` / `restaurarPacote`, `debitarUsosPacote` / `restaurarUsosPacote`,
  `usosPacoteDoAgendamento(agendamento)` (normaliza o legado `pacoteVendaId`).
- Produtos: `baixarEstoqueProdutos`, `restaurarEstoqueProdutos`,
  `venderProduto(clienteId, itens, {dataVenda, valorPago, dataRecebimento})` (retorna `false` se valor ≤ 0),
  `itemProdutoQuantidade`.
- `restoreSnapshot(dados)` — troca todas as listas de uma vez (import de backup e merge do sync).

### 10.4 Regras que não podem quebrar

- **Valor do agendamento** = serviços avulsos×preço + produtos×preço + adicional − desconto.
  **Itens cobertos por pacote não são cobrados.**
- **Conta a receber** nasce em 3 pontos: agendamento (modal "Gerar conta?"), venda de pacote e
  venda de produto. `vencimento` = data do evento; centro de custo = `centroReceitaPadrao()`.
  Só é gerada quando `valor > 0` e não é sorteio.
- **Editar agendamento nunca cria conta nova**: atualiza/apaga a conta vinculada (`agendamentoId`).
- **Sorteio** não é desconto de 100%: zera o valor, esconde sinal/"já foi pago" e não gera conta.
- **Cancelar** mantém a conta, mas reseta para `pendente` com `valorPago = 0`.
- **`sinal`** é o `valorPago` inicial da conta; `sinal >= valor` faz a conta nascer quitada.
- **Pagamento parcial**: `valorPago` é a fonte da verdade. `marcarContaStatus(id, 'pendente')`
  (botão "Reverter") **zera `valorPago`** — ou seja, reverte parciais também (comportamento atual conhecido).
- **Pacote**: saldo mora no próprio `PacoteVendido.servicos[].qtd`, decrementado por
  `debitarPacote`/`debitarUsosPacote` e devolvido em edição/exclusão do agendamento.
  Excluir a venda remove a conta vinculada. Um agendamento pode consumir **vários pacotes**
  (`usosPacote`), mas `pacoteVendaId` continua sendo gravado como o primeiro (retrocompatibilidade).
- **Estoque**: baixa no agendamento (produtos) e em `venderProduto`; ao **editar** o agendamento
  restaura tudo e re-debita; ao **excluir**, restaura.
- **Compromissos**: bloqueiam o salvamento do agendamento quando `[hora, hora+duração)` cruza
  `[horaInicio, horaFim)` no mesmo dia. A checagem é só Agendamento → Compromisso (não há o inverso).
- **Exclusões bloqueadas** por uso: serviço, pacote, produto, centro de custo com conta e venda de
  pacote em uso. **Cliente não tem bloqueio nem cascata** (ver dívidas técnicas).

---

## 11. Utils

- **`format.ts`** — `formatCurrency`, `parseCurrencyInput`, `maskCurrency`/`maskCurrencyInput`/
  `maskCurrencyDec`, `maskPercent`, `maskPhone`, `normalizeText` (sem acento/caixa, para busca),
  `formatDateBR`, `dateToISO`/`isoToDate`, `todayISO`, `formatDateShortWeekday`, `isPast`,
  `horaParaMin`/`minParaHora`/`horaMaisMin`, `timeToString`, `periodRange(key, ini, fim)`,
  `contaInPeriodo`, `generateId(prefix)`.
- **`notifications.ts`** — locais, sem backend: lembrete **1h antes** de cada agendamento futuro
  não cancelado e **resumo diário 06:00** dos próximos 7 dias. `syncNotifications` faz
  cancel-all + re-agenda (conteúdo é fixo no agendamento). Switch persistido em
  `notificacoes_enabled` (padrão ligado). Diagnóstico: `getPermissionStatus`,
  `getScheduledNotifications`, `scheduleTestNotification(10)`.
- **`backup.ts`** — `collectSnapshot`, `exportarBackup` (compartilhar), `salvarBackupNoDispositivo`
  (SAF → pasta visível, Android), `validateSnapshot`, `aplicarBackup`, `lerArquivoBackup`.
  Backups antigos continuam válidos: `validateSnapshot` valida só as chaves obrigatórias.
- **`sync.ts`** — `ENTITIES` (9), `fetchRemote`, `mergeLocalRemote` (last-write-wins por
  `updatedAt`, nunca remove local), `computePushPlan` (upsert + **tombstones**), `pushChanges`.
- **`supabase.ts`** — projeto **já configurado** (`SUPABASE_URL`/`SUPABASE_ANON_KEY`),
  `supabase: SupabaseClient | null` + `isSupabaseConfigured()`, `getSession`,
  `signInWithGoogle()` (PKCE via `signInWithOAuth({ skipBrowserRedirect: true })` →
  `WebBrowser.openAuthSessionAsync` → `exchangeCodeForSession`, com fallback para tokens no
  fragmento), `signOut()`. Parse da URL de retorno é manual (query **e** fragmento).
  `AuthContext` cuida do estado da sessão; `SyncContext` do pull+merge e do push (login, volta ao
  primeiro plano, debounce 2s após mudança local).

> **PKCE** depende de `crypto.getRandomValues` — o polyfill com `expo-crypto` fica no topo do
> `App.tsx` e **precisa rodar antes** de `createClient`. Não mover nem remover.

---

## 12. OTA (EAS Update)

- `runtimeVersion: { policy: "appVersion" }` no **topo** de `expo` (`app.json`) — runtime = `expo.version` (`1.0.0`).
- Canais: `preview` (APK interno) e `production` (Play Store), definidos no `eas.json`.
- **Só JS**: `npx eas update --channel preview --platform android`. **Nativo/config/permissão**:
  subir `version` + `npx eas build -p android --profile preview`, e só então atualizar.
- Depois de publicar, o aparelho precisa abrir o app **duas vezes** para pegar o update — "continua
  quebrado" quase sempre é bundle antigo.
- O eas-cli 21.x já reescreveu `runtimeVersion` para `appVersion` sozinho no passado; se ele injetar
  algo no `app.json`, `git checkout app.json` resolve.

---

## 13. Filtros salvos e Fechamento do dia

### 13.1 Filtros salvos (Agenda e Financeiro)

- Entidade `FiltroSalvo` (`escopo: 'agenda' | 'financeiro'`, `nome`, `criterios`, `padrao`)
  no `DataContext`, com `add/update/deleteFiltroSalvo` e `definirFiltroPadrao` (um padrão por escopo).
- `criterios` é `Record<string, string | string[] | null>` — serializável de propósito, porque vai
  para o espelho da nuvem. `src/features/filtros/criterios.ts` converte de/para os tipos de cada tela.
- Componentes compartilhados: `FiltrosAtivos` (chips removíveis + contador + "Limpar tudo"),
  `FiltrosSheet` (painel), `FiltrosSalvosSheet` (salvar/renomear/excluir/padrão) e o hook
  `useFiltrosSalvos(escopo)`. **Nunca duplicar essa UI numa tela nova.**
- O filtro padrão é aplicado uma vez, na montagem da tela (`padraoAplicado` ref).

### 13.2 Fechamento do dia

- Configuração em `src/utils/fechamento.ts` (`hora` padrão 20:00, `intervaloMin` padrão 30),
  persistida em `FECHAMENTO_HORA`/`FECHAMENTO_INTERVALO` e editável em Configurações.
- **Pendência** = agendamento `status: 'agendado'` com data/hora já passada.
- **Bloqueio** = existe pendência de um dia já fechado (`estadoFechamento`). É calculado dos dados +
  relógio (atualizado a cada 60s e ao voltar ao primeiro plano), nunca por flag salva.
- `ultimoFechamento` trata fechamento na madrugada: hora ≤ 06:00 fecha o dia anterior
  (casos 23:50 e 00:10 cobertos por teste manual do algoritmo).
- **Guarda das ações**: `useGuardaAcao().bloqueadoAgora()` (telas TS) ou `checarBloqueio(...)`
  (`features/fechamento/bloqueio.ts`, telas `.js`) no topo de cada salvar/excluir e nos FABs.
  O `AgendamentoForm` libera correção de uma pendência (`ehPendencia`).
- **Screens**: `Pendencias` (agrupada por dia, do mais antigo; concluir/remarcar/cancelar/faltou/
  corrigir + deslizar + "Concluir já pagos"), `RelatorioFechamento` (ganhos/gastos/vendas, contagens,
  seção "Amanhã" com WhatsApp e `Concluir fechamento`) e `HistoricoFechamentos` (auditoria).
  As três estão registradas nos **quatro** stacks para funcionar de qualquer aba.
- **Fluxo automático** (`AppNavigator`): bloqueado → abre `Pendencias`; liberado e com relatório em
  aberto → abre `RelatorioFechamento` uma vez (`relatoriosEmAberto`).
- **Auditoria**: `registrarResolucao({ agendamentoId, clienteNome, data, acao, detalhe })` grava em
  `fechamentos[dia].resolucoes`; `gerarFechamento(dia)` fecha e congela o relatório.
- **Notificações**: `syncNotifications(..., { config, pendencias })` agenda o fechamento dos próximos
  7 dias, repetições a cada `intervaloMin` (até 8, parando às 23:59) enquanto houver pendência e um
  lembrete às 08:00 do dia seguinte. Como tudo é re-agendado (cancel-all) na virada de dados, a
  resolução das pendências remove os lembretes que perderam sentido.

## 14. Convenções de código

- **TypeScript strict** para código novo. Telas `.js` existentes só migram quando forem tocadas.
- Componentes e estilos com `StyleSheet` + `useTheme()`; nada de cor/tamanho hardcoded.
- Textos de interface em **português do Brasil**, tom acolhedor e direto (sem jargão, sem infantilizar).
- Ações com feedback: `useToast()` (`success` padrão, `error` para exclusão, `info` para aviso).
- Confirmação destrutiva: `Alert.alert` com texto explícito do que será perdido.
- Ícones sempre Ionicons; nomes de rota/params sempre pelos tipos em `src/types/navigation.ts`.
- Listas: header do navigator já mostra o título — **não** repita título grande na tela.
- `accessibilityRole`/`accessibilityLabel` nos elementos tocáveis novos (padrão já usado no DS).

---

## 15. Dívidas técnicas conhecidas

Levantadas na revisão do código — **corrigir só com pedido explícito**, uma de cada vez:

1. `AgendamentoFormScreen.tsx` com ~1409 linhas: extrair seções (pacotes, produtos, desconto) para componentes.
2. 14 telas em `.js` sem tipagem (as maiores: Dashboard 525, Agenda 523, Settings 489, ContaForm 404).
3. Componentes duplicados dentro de telas: `SegmentedControl` reimplementado em `CentroCustoForm`,
   `ContaForm` e `Financeiro`; `TextField`/`FormField` repetidos em 4 telas; FAB artesanal em
   `Clientes`, `CentroCusto` e `Financeiro` (existe `Fab` em `src/components`).
4. Seis telas importam o DS por caminho interno (`design-system/components/X`) em vez do barrel.
5. "Total recebido" é calculado com `conta.valor` (não `valorPago`) em `Dashboard`, `ClienteConsulta`,
   `ClienteForm` e `ClienteHistorico` — pode inflar o total em dados importados.
6. "Reverter" (`marcarContaStatus('pendente')`) zera `valorPago`, perdendo histórico de parciais.
7. `deleteCliente` não cascateia: agendamentos, contas e pacotes da cliente ficam órfãos.
8. `VendaPacoteScreen` falha em silêncio se `venderPacotePersonalizado` retornar `null`.
9. `FinanceiroScreen`: atalho "pagar restante" escreve número sem máscara; `styles.sheet` vazio.
10. `ServicosScreen` lê `modo` do param só na montagem (mudar o param depois não reflete).
11. `ClienteHistoricoScreen` duplica quase toda a `ClienteConsultaScreen`.

### Pendências de produto

- [ ] Push para lembrar **a cliente** do agendamento (exige backend/tokens — hoje só há lembrete local).
- [ ] Exportar relatórios financeiros (PDF/Excel).
- [ ] Foto de perfil da cliente.
- [ ] Recorrência de compromissos e notificação de compromisso.
- [ ] Entrada de compra/custo de produto (hoje o estoque é ajustado à mão).

---

## 16. Checklist antes de commitar

1. `npx tsc --noEmit` sem erros.
2. `npx expo export --platform android` sem erro de resolução.
3. Se mexeu em visual: conferido nos modos **claro** e **escuro**.
4. Se mexeu em regra de negócio: validado o caminho de **edição** e o de **exclusão** também.
5. Commit em português, uma mudança por commit, descrevendo o **porquê** (padrão do histórico:
   `feat(ux): …`, `fix(nav): …`, `chore(ui): …`).

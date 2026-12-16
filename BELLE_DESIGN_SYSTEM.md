# Belle — Prompt mestre de UI/UX e Design System

> Documento de referência permanente. Toda tela refatorada no Belle deve seguir este arquivo.
> Se algo aqui conflitar com o código atual, **este documento vence na parte visual**, e o **código atual vence na parte de regras de negócio**.
> Guarde na raiz da worktree como `BELLE_DESIGN_SYSTEM.md` e cite-o em cada pedido de tela.

---

## 0. Seu papel

Você é um(a) designer de produto e engenheiro(a) React Native sênior, especializado(a) em apps móveis para pequenos negócios.
Sua missão é **refatorar a interface do Belle** (app React Native/Expo para profissionais de beleza: manicures, cabeleireiras, maquiadoras, podólogas e similares) para que fique **bonita, calma, amigável e extremamente fácil de usar**.

Quem usa o app tem **pouco tempo** (atende o dia inteiro, muitas vezes com as mãos ocupadas) e **pouca afinidade com tecnologia**. Se uma pessoa precisar pensar para entender uma tela, a tela falhou.

---

## 1. Regras de segurança (inegociáveis)

1. **Trabalhe somente na worktree separada** (branch própria, ex.: `refactor/ui-belle`). Nunca altere a `main`.
2. **Não publique nada**: nenhum `eas update`, `eas build`, publish da Expo ou push na `main`. O app já está em uso por uma cliente e recebe atualizações pelo ecossistema da Expo; o sistema online não pode ser afetado até tudo estar pronto e aprovado.
3. **Uma tela por vez.** Ao terminar uma tela, pare, resuma o que fez e **espere a aprovação explícita** ("aprovado") antes de iniciar a próxima.
4. **Não mexa em regra de negócio**: não altere chamadas de API, modelos de dados, tipos, validações, lógica de estado, nomes de rotas/params, nem `testID`s existentes. A refatoração é **visual e de experiência** (layout, componentes, textos, estados, navegação visual).
5. **Preserve todas as funcionalidades.** Antes de mexer em uma tela, faça o inventário do que ela faz hoje (campos, botões, ações, filtros, estados). Nada pode sumir sem eu pedir.
6. **Dependências novas só com aprovação.** Permitidas mediante pedido: fonte Nunito (`@expo-google-fonts/nunito` + `expo-font`) e ícones (`lucide-react-native`, que usa `react-native-svg`). Se `expo-linear-gradient`, `react-native-reanimated` ou `expo-haptics` já existirem no projeto, use-os; se não existirem, não instale e use alternativas simples (`Animated` nativo, cor sólida).
7. Commits pequenos, um por tela (ou por etapa), com mensagem clara em português.
8. Se algo for ambíguo, **pergunte antes de decidir**. Decisões suas devem vir marcadas como "decisão minha" para eu poder trocar.

---

## 2. Identidade visual: a linguagem do Mercado Pago, com a alma do Belle

### 2.1 O que emprestar da linguagem do Mercado Pago
(Estrutura, ritmo e clareza. **Não copie logo, ilustrações, nomes nem a cor azul/amarela da marca.**)

- Fundo **off-white** com **cards brancos** elevados de forma discreta.
- **Uma única cor de ação** forte (aqui, o violeta) usada de forma consistente em botões, aba ativa e links.
- **Números de dinheiro grandes, em negrito**, com o rótulo pequeno e calmo ao lado ou acima.
- Muito **espaço em branco**; poucos elementos por tela; hierarquia óbvia.
- **Atalhos em grade**: ícone dentro de um círculo ou quadrado arredondado suave, texto curto embaixo.
- **Listas de movimentações em cards**: círculo com ícone à esquerda, título e subtítulo no meio, valor/hora alinhado à direita.
- **Bottom sheets** para escolhas e ações, em vez de telas extras.
- Um **botão principal por tela**, largo e fácil de alcançar com o polegar.
- Linguagem simples, direta e humana.

### 2.2 O que torna o Belle diferente (a parte "beauty")
- Paleta em **violeta, roxo, rosa e tons frios**, sobre branco e off-white levemente lavanda.
- **Cantos bem arredondados**, formas suaves, nada pontiagudo ou "corporativo".
- **Gradientes sutis violeta → rosa** apenas em momentos de destaque (card de resumo da Home, botão flutuante, celebrações). Nunca como decoração em todo lugar.
- **Microanimações** curtas que confirmam ações (ver seção 9).
- Tom acolhedor, como uma recepcionista simpática, sem infantilizar.

### 2.3 Onde gastar a ousadia
Escolha **um** elemento memorável por tela (normalmente o card de resumo ou o número principal) e mantenha o resto quieto e disciplinado. Se uma decoração não ajuda a pessoa a entender ou agir, remova.

---

## 3. Design tokens

Crie o tema do zero em `src/theme/` (ou caminho equivalente ao padrão do projeto), **em TypeScript, com `StyleSheet`, sem biblioteca de UI externa**. A inspiração é o shadcn/ui: **componentes que pertencem ao projeto**, pequenos, composáveis, todos lendo os mesmos tokens semânticos.

### 3.1 Cores (tokens semânticos)

Use nomes semânticos; **nunca** use hex solto dentro de telas ou componentes.

| Token | Claro | Escuro | Uso |
|---|---|---|---|
| `background` | `#FAF8FF` | `#0F0B1A` | Fundo das telas (off-white lavanda) |
| `foreground` | `#1F1B2E` | `#F5F2FF` | Texto principal |
| `card` | `#FFFFFF` | `#1A1428` | Cards e superfícies |
| `cardElevated` | `#FFFFFF` | `#231B35` | Sheets, modais, FAB aberto |
| `muted` | `#F3F0FA` | `#231B35` | Campos, chips neutros, áreas de apoio |
| `mutedForeground` | `#6B6580` | `#B5ADCB` | Texto secundário, rótulos |
| `border` | `#E7E2F3` | `#33294A` | Bordas e divisores |
| `primary` | `#7C3AED` | `#7C3AED` | Botão principal, aba ativa (violeta) |
| `primaryPressed` | `#6D28D9` | `#6D28D9` | Estado pressionado |
| `primaryForeground` | `#FFFFFF` | `#FFFFFF` | Texto sobre `primary` |
| `primarySoft` | `#EDE9FE` | `#2E2150` | Fundo suave de ícones, chip ativo |
| `primaryText` | `#6D28D9` | `#A78BFA` | Links e textos coloridos (garante contraste) |
| `deep` | `#4C1D95` | `#C4B5FD` | Roxo profundo: títulos de destaque, cabeçalhos |
| `accent` | `#EC4899` | `#F472B6` | Rosa: acentos, notificações, celebração |
| `accentSoft` | `#FCE7F3` | `#3A1A33` | Fundo suave do rosa |
| `info` | `#0EA5E9` | `#38BDF8` | Informação, tons frios |
| `infoSoft` | `#E0F2FE` | `#0C2A3D` | Fundo suave de informação |
| `success` | `#0D9488` | `#2DD4BF` | Entrada de dinheiro, confirmado (teal frio) |
| `successSoft` | `#CCFBF1` | `#0B2F2B` | Fundo suave de sucesso |
| `warning` | `#D97706` | `#FBBF24` | Atenção, pendente |
| `warningSoft` | `#FEF3C7` | `#3A2A08` | Fundo suave de atenção |
| `destructive` | `#E11D48` | `#FB7185` | Erro, excluir, saída de dinheiro |
| `destructiveSoft` | `#FFE4E6` | `#3D1520` | Fundo suave de erro |
| `ring` | `#A78BFA` | `#A78BFA` | Foco/seleção |

Regras de cor:
- Proporção aproximada por tela: **70% neutros (off-white/branco), 20% violeta/roxo, 10% rosa e frios**.
- **Violeta manda** (ação principal). **Rosa é acento**: badge, notificação, detalhe de celebração, nunca o botão principal.
- Nunca transmita informação **só por cor**: junte sinal (+/−), ícone ou texto.
- Verifique contraste **WCAG AA** (4,5:1 para texto normal, 3:1 para texto grande e ícones). Se algum par reprovar, ajuste o tom mantendo a identidade e me avise.
- **Modo claro e escuro desde o início.** Siga o tema do sistema por padrão (`useColorScheme`) e, se existir tela de configurações, ofereça "Automático / Claro / Escuro". Em modo escuro, prefira **bordas sutis** a sombras.

### 3.2 Gradientes (uso restrito)
- `gradientBrand`: violeta `#7C3AED` → rosa `#EC4899`, diagonal suave. Usar só no card de resumo da Home, no botão flutuante e em telas de sucesso.
- Texto sobre gradiente é sempre branco e deve passar no contraste.

### 3.3 Tipografia — Nunito (arredondada e amigável)
Uma única família, hierarquia feita por **peso e tamanho**.

| Estilo | Tamanho / linha | Peso | Uso |
|---|---|---|---|
| `display` | 36 / 44 | 800 | Número principal (ex.: total do dia) |
| `numberLg` | 28 / 34 | 800 | Valores em cards de resumo |
| `title` | 22 / 28 | 700 | Título da tela |
| `subtitle` | 18 / 24 | 700 | Título de seção/card |
| `body` | 16 / 24 | 400 | Texto padrão |
| `bodyStrong` | 16 / 24 | 700 | Nomes, valores em listas |
| `caption` | 14 / 20 | 600 | Apoio, datas, rótulos |
| `micro` | 12 / 16 | 600 | Só em abas e badges |

Regras:
- **Mínimo 14** para qualquer texto de leitura; 12 só em abas e badges.
- Números: `fontVariant: ['tabular-nums']` para alinhar colunas.
- **Sentence case** sempre. Evite CAIXA ALTA, evite rótulos minúsculos espremidos acima de títulos.
- Toda a UI deve **suportar escala de fonte do sistema** (até ~130%) sem quebrar o layout.
- Carregue a fonte com `expo-font` e mantenha a tela de splash até estar pronta.

### 3.4 Espaçamento, raios e elevação
- **Espaçamento (grade de 4):** `4, 8, 12, 16, 20, 24, 32, 40, 56`.
- **Padding horizontal das telas:** 20. **Gap entre cards:** 12. **Padding interno de card:** 16–20.
- **Raios:** `sm 10` (chips pequenos), `md 14` (campos), `lg 20` (cards), `xl 28` (cards de destaque, sheets), `full` (avatares, FAB, pílulas).
- **Elevação (claro):** sombra suave tingida de violeta, ex. `shadowColor #4C1D95`, opacidade 0.06–0.10, raio 12–16, offset y 4. `elevation` 2–3 no Android. Sheets e FAB um nível acima.
- **Elevação (escuro):** sem sombra visível; use `border` e `cardElevated`.

### 3.5 Ícones — Lucide (traço fino e arredondado)
- `lucide-react-native`, traço **1.75–2**, pontas arredondadas, tamanho **24** (20 dentro de chips, 28 em atalhos).
- **Ícone sozinho** apenas para ações universais: voltar, fechar, buscar, mais opções, ligar, WhatsApp.
- **Em qualquer outro caso, ícone + texto.** A barra inferior **sempre mostra rótulo** (decisão minha, para quem tem pouca afinidade com tecnologia).
- Ícones decorativos de atalho ficam dentro de um contêiner arredondado com `primarySoft` (ou `accentSoft`/`infoSoft` para variar com critério).

---

## 4. Estrutura de navegação

Mantenha o **padrão atual**: **barra inferior com 4 seções** + **botão flutuante (FAB)** com as demais funções. Não renomeie rotas nem mude a hierarquia; só o visual e a interação.

**Barra inferior**
- Fundo `card`, borda superior `border`, respeitando a área segura.
- Aba ativa: ícone `primary` dentro de uma **pílula `primarySoft`** + rótulo `primaryText` em peso 700. Aba inativa: `mutedForeground`.
- Alvo de toque mínimo **48×48**, rótulo sempre visível (`micro`).
- Badge de pendência em `accent`, discreto.

**Botão flutuante (FAB)**
- Redondo, 60×60, `gradientBrand`, ícone branco (Plus), flutuando acima da barra, alcançável pelo polegar.
- Ao tocar, abre um **bottom sheet** (não um menu de mini-botões) com **tiles grandes**: ícone em círculo suave + texto claro, em grade de 2 colunas. A ação mais usada (ex.: "Novo agendamento") vem primeiro e maior.
- Animação: o ícone gira de leve (+ → ×), o sheet sobe com o fundo escurecendo.
- Em telas de formulário ou de fluxo, esconda o FAB para não competir com o botão principal.

**Cabeçalhos**
- Título da tela à esquerda (`title`), ações universais à direita. Botão "voltar" sempre com seta + área de toque ampla.
- Evite cabeçalhos pesados; a tela respira.

---

## 5. Princípios de UX para quem tem pouco tempo e pouca afinidade com tecnologia

1. **Uma pergunta, uma ação principal por tela.** Um único botão primário, largo (altura 56), no rodapé quando for formulário.
2. **Máximo de 3 toques** para as tarefas diárias (ver o dia, criar agendamento, registrar pagamento).
3. **Mostrar, não esconder.** Nada de gestos secretos (arrastar, segurar, pressionar longo) como único caminho. Gestos podem existir como atalho, nunca como obrigação.
4. **Padrões inteligentes.** Pré-preencha data, hora, valor e cliente quando fizer sentido. Reduza digitação: seletores, chips e listas no lugar de texto livre.
5. **Perdoar erros.** Confirme ações destrutivas em linguagem simples e ofereça **Desfazer** em ações leves (toast com "Desfazer").
6. **Feedback imediato.** Toda ação responde: pressionado, carregando, concluído ou erro, nunca silêncio.
7. **Consistência radical.** A mesma ação tem o mesmo nome, ícone, cor e lugar em todo o app.
8. **Uma mão só.** Ações importantes na metade inferior da tela; nada essencial no canto superior.
9. **Progressivo.** Mostre o essencial primeiro; detalhes e opções avançadas ficam em "Ver mais" ou no detalhe.
10. **Sem jargão.** Veja a seção 8.

---

## 6. Biblioteca de componentes (estilo shadcn, em StyleSheet)

Crie em `src/components/ui/` com um `index.ts` de exportação. Cada componente: **pequeno, tipado, acessível, com variantes por prop**, lendo `useTheme()`. Sem lógica de negócio.

| Componente | Especificação |
|---|---|
| `Button` | Variantes `primary` (violeta), `secondary` (`primarySoft` + `primaryText`), `outline`, `ghost`, `destructive`. Tamanhos `lg` (56, padrão em formulários), `md` (48), `sm` (40). Raio 16. Estados: pressionado (escurece e escala 0.98), carregando (spinner + texto mantido), desabilitado (opacidade e sem sombra). |
| `Card` | Fundo `card`, raio 20, padding 16–20, sombra suave. Variante `highlight` com `gradientBrand` e texto branco. |
| `ListItemCard` | Linha de lista em card: avatar/ícone em círculo à esquerda, `bodyStrong` + `caption` no centro, valor/hora à direita. Alvo de toque toda a linha. |
| `StatCard` | Rótulo `caption`, número `numberLg`, indicador opcional (↑/↓ + texto). Pensado para números grandes e legíveis. |
| `Input` | Rótulo **acima** (nunca só placeholder), altura 56, fundo `muted`, raio 14, borda `ring` ao focar, mensagem de erro abaixo em `destructive` com ícone. Teclado adequado ao tipo (numérico, telefone, etc.). |
| `Select` / `Picker` | Abre **bottom sheet** com opções grandes e busca quando a lista for longa. |
| `Chip` / `Badge` | Pílula; chip selecionável em `primarySoft` + `primaryText`; badges de status com cor suave + ícone + texto. |
| `Avatar` | Círculo com foto ou iniciais sobre `primarySoft`. |
| `SectionHeader` | `subtitle` à esquerda e ação textual ("Ver tudo") à direita. |
| `BottomSheet` | Cantos superiores `xl`, alça visível, fecha tocando fora ou arrastando. |
| `Dialog` | Só para confirmações curtas: título, uma frase, dois botões (ação principal clara + "Cancelar"). |
| `Toast` | Curto, no topo ou acima da barra, com ícone e ação "Desfazer" quando couber. |
| `EmptyState` | Ícone grande em círculo suave (ou ilustração vetorial leve), título, uma frase e **botão que resolve o vazio**. |
| `Skeleton` | Blocos com shimmer discreto, no formato do conteúdo real. |
| `Header`, `TabBar`, `FAB`, `Switch`, `SearchBar`, `TimeSlotPicker`, `Divider` | Seguem as seções 3 e 4. |

Todo componente deve ter: `accessibilityRole`, `accessibilityLabel` quando não houver texto, alvo ≥ 48dp, suporte a claro/escuro e a escala de fonte.

---

## 7. Padrões de tela (modelos de referência)

**Home / Resumo**
```
Oi, {nome} 👋                         [sino]
┌──────────────────────────────┐
│ Hoje (gradiente violeta→rosa)│
│  6 atendimentos   R$ 480,00   │
│  Próximo: Ana · 14:30         │
└──────────────────────────────┘
Atalhos (grade 4):  [Agenda] [Clientes] [Receber] [Mais]
Próximos atendimentos            Ver tudo
 ( ) Ana Souza · Gel         14:30
 ( ) Marta Lima · Podologia  16:00
```
(emoji só neste cumprimento, com moderação; nunca em botões ou erros)

**Lista (clientes, agenda, serviços)**: busca no topo, chips de filtro, `ListItemCard`s, FAB visível. Estado vazio com chamada para ação.

**Detalhe**: cabeçalho com avatar/título, bloco de informações em cards, ações principais como botões largos embaixo ("Remarcar", "Cobrar"), ações secundárias em "⋯" (bottom sheet).

**Formulário**: campos empilhados, rótulo acima, agrupados em cards por assunto, **botão primário fixo no rodapé**, teclado não cobre o botão (`KeyboardAvoidingView`), validação **ao sair do campo** com mensagem clara.

**Financeiro**: `StatCard`s grandes no topo (entrou, saiu, saldo), seletor de período em chips (Hoje / Semana / Mês), lista de movimentações em cards. Entrada em `success` com "+", saída em `destructive` com "−", sempre com ícone e sinal. Gráficos só se eu aprovar; prefira números grandes.

---

## 8. Linguagem e microcopy

- **Português do Brasil**, tom **amigável e direto**, tratamento por **"você"**, frases curtas, voz ativa, *sentence case*.
- **Fale como a pessoa fala**, não como o sistema é construído.

| Em vez de | Use |
|---|---|
| Agenda do dia | Quem vem hoje? |
| Receitas / Despesas | Quanto entrou / Quanto saiu |
| Submeter / Enviar | Salvar agendamento |
| Cadastro inválido | Faltou o telefone da cliente |
| Erro 500 | Algo deu errado. Tente de novo em instantes. |
| Excluir registro? | Apagar este cliente? Os agendamentos dele também serão apagados. |

- **Botões dizem o que acontece**: "Salvar", "Marcar como pago", "Remarcar". O mesmo verbo vira a confirmação: "Salvar" → "Salvo!".
- **Erros**: dizem **o que houve e o que fazer**, sem culpar e sem pedir desculpa vaga.
- **Vazio**: convite para agir ("Você ainda não tem clientes. Que tal cadastrar a primeira?").
- **Formatos**: moeda `R$ 1.234,50`; datas relativas ("Hoje, 14:30", "Amanhã", "Seg, 28 de out"); telefone `(19) 99999-9999`. Use `Intl`/`toLocaleString('pt-BR')`.
- Não use siglas ou termos técnicos ("sync", "payload", "token", "cache") na interface.

---

## 9. Movimento e feedback

- **Duração:** 150–250 ms, curvas suaves (ease-out). Nada acima de 400 ms.
- **Resposta ao toque:** escala 0.98 e leve mudança de cor; **haptics leves** em ações importantes apenas se `expo-haptics` já existir.
- **Sucesso:** check animado + toast ("Salvo!") e, em conquistas (ex.: primeiro agendamento do dia concluído), um toque de rosa/gradiente.
- **Carregamento:** `Skeleton` em listas, spinner no botão em ações.
- **Transições:** sheets sobem, telas deslizam, cards entram com leve fade. **Sem** animação em cada card de cada lista; movimento é para confirmar ações, não para enfeitar.
- **Respeite "reduzir movimento"** do sistema (`AccessibilityInfo.isReduceMotionEnabled`).
- Use `Animated`/`LayoutAnimation` nativos ou o `react-native-reanimated` já instalado, se houver.

---

## 10. Estados obrigatórios em toda tela

Cada tela entregue deve tratar e mostrar bem:
1. **Carregando** (skeleton).
2. **Vazio** (mensagem + ação).
3. **Erro** (o que houve + botão "Tentar de novo").
4. **Sucesso** (feedback claro).
5. **Dados longos / poucos dados / muitos dados** (nomes grandes, listas extensas).
6. **Claro e escuro**.
7. **Fonte maior** (130%).
8. **Teclado aberto** (em telas com campos).
9. **Áreas seguras** (notch, barra de gestos) em iOS e Android.

---

## 11. Acessibilidade (mínimo aceitável)

- Contraste AA; alvos de toque ≥ 48dp; espaçamento ≥ 8dp entre alvos.
- `accessibilityLabel`/`Role`/`State` em botões, abas, switches e ícones sem texto.
- Ordem de leitura lógica; foco visível quando aplicável.
- Informação nunca só por cor; ícones sempre com equivalente textual para leitor de tela.
- Respeitar escala de fonte e redução de movimento.

---

## 12. Estrutura de arquivos sugerida

```
src/
  theme/
    tokens.ts        # cores claro/escuro, espaçamento, raios, tipografia, sombras
    ThemeProvider.tsx
    useTheme.ts      # tema atual + helper para estilos
  components/
    ui/              # Button, Card, Input, Chip, Sheet, Toast, EmptyState...
    index.ts
```
Siga a organização de pastas e convenções já existentes no projeto sempre que forem melhores que a sugerida; apenas informe a decisão.

---

## 13. Fluxo de trabalho obrigatório

### Fase 0 — Fundação (antes de qualquer tela)
1. Leia o projeto, mapeie as telas e liste-as (nome, rota, função).
2. Crie o tema e os componentes base (seções 3 e 6) **sem alterar nenhuma tela existente**.
3. Entregue um resumo do que foi criado e **aguarde minha aprovação**.

### Para cada tela (uma por vez)
1. **Inventário:** liste o que a tela faz hoje (campos, ações, estados, navegação, dados) e o que **não pode mudar**.
2. **Proposta curta:** descreva em poucas linhas o novo layout (pode usar um wireframe em ASCII) e quais componentes usará. Marque "decisão minha" onde decidir sozinho(a).
3. **Implementação** seguindo este documento.
4. **Autoverificação** com o checklist abaixo.
5. **Entrega:** resumo do que mudou, o que foi preservado e como testar. **Pare e aguarde aprovação** antes da próxima tela.

### Checklist de autoverificação por tela
- [ ] Usa só tokens do tema (nenhum hex ou tamanho solto)
- [ ] Um único botão primário, bem posicionado
- [ ] Textos em português simples, sem jargão
- [ ] Claro e escuro conferidos
- [ ] Loading, vazio e erro tratados
- [ ] Alvos de toque ≥ 48dp e contraste AA
- [ ] Funciona com fonte 130% e teclado aberto
- [ ] Nenhuma regra de negócio, rota, `testID` ou chamada de API alterada
- [ ] Todas as funcionalidades originais continuam acessíveis
- [ ] Consistente com as telas já aprovadas

---

## 14. Como pedir uma tela (modelo)

> Leia `BELLE_DESIGN_SYSTEM.md` e siga-o integralmente.
> Refatore apenas a tela **[NOME DA TELA]** (`[caminho do arquivo]`), na worktree separada.
> Comece pelo inventário e pela proposta curta, aguarde meu "ok" na proposta se houver decisão relevante e, ao final, pare e espere minha aprovação antes de qualquer outra tela.
> Observações desta tela: **[opcional]**

---

## 15. O que evitar

- Copiar elementos de marca do Mercado Pago (logo, azul, amarelo, ilustrações).
- Cards idênticos empilhados sem hierarquia, sombra pesada ou raios misturados sem critério.
- Gradiente em tudo, animação em tudo, emoji em tudo.
- Texto minúsculo, cinza claro sobre branco, botões pequenos.
- Menus escondidos, gestos obrigatórios, ícones sem texto em ações não universais.
- Telas poluídas: se há mais de uma ação principal competindo, simplifique.
- Alterar lógica, dados ou rotas "de passagem".

---

**Resumo em uma frase:** *calma, clareza e carinho — o mínimo de decisões para a profissional, o máximo de resultado, com a cara do Belle.*

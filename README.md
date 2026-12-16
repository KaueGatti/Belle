# Belle 💅

Aplicativo para profissionais de beleza autônomas (manicures, nail designers, cabeleireiras,
maquiadoras, podólogas) cuidarem da agenda, das clientes e do dinheiro — feito para ser usado
com uma mão só, entre um atendimento e outro.

Funciona **offline**: tudo fica salvo no próprio aparelho. Ter uma conta na nuvem é opcional e
serve apenas para espelhar os dados e recuperá-los em outro celular.

---

## O que dá para fazer

### Agenda
- Agendamentos por dia, com **Próximos 7 dias**, **Hoje** e **Todos**.
- Cada atendimento tem cliente, serviços (com quantidade), produtos usados, adicional, desconto
  (% ou R$), valor, duração e status: **Agendado**, **Concluído** ou **Cancelado**.
- O valor é calculado sozinho e pode ser ajustado. Dá para marcar sinal / "já foi pago".
- **Concluir** um atendimento pergunta "Conta paga?" e quita a conta na hora, se for o caso.
- **Compromissos**: bloqueie um horário (médico, almoço, escola do filho) e o app não deixa
  agendar cliente em cima.
- Aviso de **conflito de horário** (dois atendimentos na mesma faixa) e de horário bloqueado.
- **Lembretes no celular**: resumo da agenda às 06:00 e um aviso 1 hora antes de cada atendimento.

### Clientes
- Cadastro com telefone, e-mail e observações (alergias, preferências, histórico).
- Busca por nome ou telefone e uma ficha com resumo de atendimentos, total recebido e pacotes vigentes.
- Histórico completo de atendimentos por cliente.

### Serviços, pacotes e produtos
- **Serviços** com preço e duração.
- **Pacotes** (ex.: 4 mãos + 2 pés) vendidos com ou sem desconto — do catálogo ou montados na hora.
  O app controla o **saldo** e baixa automaticamente quando o atendimento usa o pacote.
- **Produtos** com estoque, baixa automática no atendimento ou na venda.

### Financeiro
- Contas **a receber** e **a pagar**, com vencimento, centro de custo e cliente opcional.
- **Pagamento parcial**, status pendente/quitado, aviso de atraso e reversão.
- Filtros por período (hoje, ontem, amanhã, semana, mês ou intervalo) e por status.
- **Centros de custo** para categorizar receitas e despesas.

### Início
- Próximo atendimento em destaque (com atalho para o WhatsApp da cliente).
- Resumo do que há para receber, para pagar e o saldo — filtrado pelo período escolhido.
- Atalhos: clientes, atendimentos de hoje e pendências financeiras.

### Ajustes
- **Aparência**: tema automático (segue o celular), claro ou escuro.
- **Backup**: compartilhar, salvar uma cópia no celular (ex.: Downloads) e importar depois.
- **Conta e sincronização**: entrar com Google para espelhar os dados na nuvem (opcional).
- **Notificações**: ligar/desligar e testar.

---

## Como rodar

Pré-requisitos: **Node.js 18+**, npm e o app **Expo Go** no celular (ou um emulador Android/iOS).

```bash
npm install
npx expo start
```

Escaneie o QR Code com o Expo Go (Android) ou com a câmera (iOS). No terminal, `a` abre o
emulador Android, `i` o simulador iOS e `w` a versão web (experimental).

### Verificações rápidas

```bash
npx tsc --noEmit                        # tipos
npx expo export --platform android      # confere o bundle (gera dist/)
```

---

## Estrutura

```
manicure-app/
├── App.tsx                 # providers, fontes e tela de carregamento
├── app.json                # configuração do Expo
├── src/
│   ├── design-system/      # tokens, tema claro/escuro e componentes básicos
│   ├── components/         # componentes do app (campos, toast, menu flutuante...)
│   ├── context/            # dados e regras (DataContext), login e sincronização
│   ├── navigation/         # 4 abas e as pilhas de telas
│   ├── screens/            # telas
│   ├── types/              # modelos e rotas tipadas
│   └── utils/              # formatação, notificações, backup, nuvem
├── supabase.sql            # tabela usada pela sincronização
└── AGENTS.md               # documentação técnica de referência
```

## Documentação

- **`AGENTS.md`** — arquitetura, regras de negócio e convenções (referência técnica).
- **`BELLE_DESIGN_SYSTEM.md`** — identidade visual e princípios de interface.
- **`SUPABASE_SETUP.md`** — como configurar a sincronização em nuvem.

## Atualizações do app

Correções de tela e lógica chegam por atualização **OTA** (EAS Update), sem reinstalar o APK.
Mudanças nativas (permissões, novo módulo, configuração) exigem gerar um APK novo. Os comandos
e o passo a passo estão em `AGENTS.md` (seções "Rodar e validar" e "OTA").

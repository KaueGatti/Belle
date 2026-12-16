import React, { useEffect, useRef, useState } from 'react';
import { View, Text, TouchableOpacity, Platform } from 'react-native';
import { NavigationContainer, createNavigationContainerRef, CommonActions } from '@react-navigation/native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../design-system';
import type { NativeStackNavigationOptions } from '@react-navigation/native-stack';
import type { TabParamList, StackParamList } from '../types/navigation';

import DashboardScreen from '../screens/DashboardScreen';
import SettingsScreen from '../screens/SettingsScreen';
import ClientesScreen from '../screens/ClientesScreen';
import ClienteFormScreen from '../screens/ClienteFormScreen';
import ClienteConsultaScreen from '../screens/ClienteConsultaScreen';
import ClienteHistoricoScreen from '../screens/ClienteHistoricoScreen';
import ClientePacotesScreen from '../screens/ClientePacotesScreen';
import VendaPacoteScreen from '../screens/VendaPacoteScreen';
import AgendaScreen from '../screens/AgendaScreen';
import AgendamentoFormScreen from '../screens/AgendamentoFormScreen';
import CompromissoFormScreen from '../screens/CompromissoFormScreen';
import FinanceiroScreen from '../screens/FinanceiroScreen';
import ContaFormScreen from '../screens/ContaFormScreen';
import CentroCustoScreen from '../screens/CentroCustoScreen';
import CentroCustoFormScreen from '../screens/CentroCustoFormScreen';
import ServicosScreen from '../screens/ServicosScreen';
import ServicoFormScreen from '../screens/ServicoFormScreen';
import PacoteFormScreen from '../screens/PacoteFormScreen';
import ProdutoFormScreen from '../screens/ProdutoFormScreen';
import VendaProdutoScreen from '../screens/VendaProdutoScreen';
import SpeedDial, { type SpeedDialAction } from '../components/SpeedDial';
import PendenciasScreen from '../screens/PendenciasScreen';
import RelatorioFechamentoScreen from '../screens/RelatorioFechamentoScreen';
import HistoricoFechamentosScreen from '../screens/HistoricoFechamentosScreen';
import { useData } from '../context/DataContext';
import { useToast } from '../components/Toast';

const Tab = createBottomTabNavigator<TabParamList>();
const Stack = createNativeStackNavigator<StackParamList>();
const navigationRef = createNavigationContainerRef<TabParamList>();

// Tela-raiz de cada aba (destino do botão "Sair" global)
const TAB_ROOT_SCREEN: Partial<Record<keyof TabParamList, keyof StackParamList>> = {
  DashboardTab: 'Dashboard',
  AgendaTab: 'Agenda',
  ClientesTab: 'Clientes',
  FinanceiroTab: 'Financeiro',
};

// Volta para a tela-raiz do stack da aba atualmente focada. Usado pelo botão
// "Sair" e pelo clique na aba já focada. O reset com target garante que sobre
// apenas a raiz, mesmo se o stack foi criado sem a tela-raiz (navegação cruzada).
function irParaRaizDaAba() {
  if (!navigationRef.isReady()) return;
  const rootState = navigationRef.getRootState();
  const route = rootState?.routes?.[rootState?.index ?? -1];
  if (!route) return;
  const tabName = route.name as keyof TabParamList;
  const rootScreen = TAB_ROOT_SCREEN[tabName];
  const stackKey = (route as { state?: { key?: string } })?.state?.key;
  if (stackKey && rootScreen) {
    navigationRef.dispatch({
      ...CommonActions.reset({ index: 0, routes: [{ name: rootScreen }] }),
      target: stackKey,
    });
  } else if (rootScreen) {
    navigationRef.dispatch(CommonActions.navigate({ name: tabName, params: { screen: rootScreen } }));
  }
}

// Telas de fluxo/formulário onde o menu flutuante (FAB) fica oculto para não
// cobrir os botões de ação do rodapé ("Salvar", "Seguir sem conta", etc.).
const FAB_HIDDEN_SCREENS = new Set<string>([
  'AgendamentoForm',
  'CompromissoForm',
  'Pendencias',
  'RelatorioFechamento',
  'HistoricoFechamentos',
  'ClienteForm',
  'ServicoForm',
  'PacoteForm',
  'ProdutoForm',
  'ContaForm',
  'CentroCustoForm',
  'VendaPacote',
  'VendaProduto',
  'Configuracoes',
]);

function useFabHidden() {
  const [hidden, setHidden] = useState(false);
  useEffect(() => {
    const update = () => {
      const route = navigationRef.getCurrentRoute?.();
      setHidden(Boolean(route?.name && FAB_HIDDEN_SCREENS.has(route.name)));
    };
    if (navigationRef.isReady()) update();
    return navigationRef.addListener('state', update);
  }, []);
  return hidden;
}

function useStackScreenOptions(): NativeStackNavigationOptions {
  const { colors, typography } = useTheme();
  return {
    headerStyle: { backgroundColor: colors.card },
    headerTintColor: colors.foreground,
    headerTitleStyle: {
      color: colors.foreground,
      fontFamily: typography.subtitle.fontFamily,
      fontWeight: '700',
    },
    headerShadowVisible: false,
    ...(Platform.OS === 'android' ? { statusBarTranslucent: true } : {}),
    contentStyle: { backgroundColor: colors.background },
    headerRight: () => (
      <TouchableOpacity onPress={irParaRaizDaAba} hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}>
        <Text style={{ color: colors.primaryText, fontFamily: typography.caption.fontFamily, fontSize: typography.caption.fontSize, fontWeight: '700' }}>
          Sair
        </Text>
      </TouchableOpacity>
    ),
  };
}

function HomeSpeedDial({ bottomOffset = 0 }: { bottomOffset?: number }) {
  const { fechamento } = useData();
  const { showToast } = useToast();

  // Com o fechamento em aberto nada é criado: a pessoa é levada às pendências.
  function protegida(acao: () => void) {
    if (!fechamento.bloqueado) {
      acao();
      return;
    }
    showToast('Fechamento em aberto: resolva as pendências para criar', 'error');
    navigationRef.navigate('DashboardTab', { screen: 'Pendencias', initial: false });
  }

  // initial: false = ao criar o stack da aba preguiçosamente, mantém a
  // tela-raiz da aba na base (sem isso "Sair"/voltar quebram).
  const actions: SpeedDialAction[] = [
    {
      key: 'novo-agendamento',
      icon: 'calendar',
      label: 'Novo Agendamento',
      onPress: () =>
        protegida(() =>
          navigationRef.navigate('AgendaTab', { screen: 'AgendamentoForm', params: { agendamentoId: null }, initial: false })
        ),
    },
    {
      key: 'novo-compromisso',
      icon: 'lock-closed',
      label: 'Novo Compromisso',
      onPress: () =>
        protegida(() =>
          navigationRef.navigate('AgendaTab', { screen: 'CompromissoForm', params: { compromissoId: null }, initial: false })
        ),
    },
    {
      key: 'cadastrar-cliente',
      icon: 'person-add',
      label: 'Cadastrar Cliente',
      onPress: () =>
        protegida(() =>
          navigationRef.navigate('ClientesTab', { screen: 'ClienteForm', params: { clienteId: null }, initial: false })
        ),
    },
    {
      key: 'vender-pacote',
      icon: 'gift',
      label: 'Vender Pacote',
      onPress: () =>
        protegida(() =>
          navigationRef.navigate('ClientesTab', { screen: 'VendaPacote', params: { clienteId: null }, initial: false })
        ),
    },
    {
      key: 'servicos',
      icon: 'cut',
      label: 'Serviços & Pacotes',
      onPress: () =>
        protegida(() =>
          navigationRef.navigate('DashboardTab', { screen: 'Servicos', params: { modo: 'servicos' }, initial: false })
        ),
    },
    {
      key: 'produtos',
      icon: 'bag-handle',
      label: 'Produtos',
      onPress: () =>
        protegida(() =>
          navigationRef.navigate('DashboardTab', { screen: 'Servicos', params: { modo: 'produtos' }, initial: false })
        ),
    },
    {
      key: 'nova-conta',
      icon: 'wallet',
      label: 'Nova Conta',
      onPress: () =>
        protegida(() =>
          navigationRef.navigate('FinanceiroTab', { screen: 'ContaForm', params: { contaId: null }, initial: false })
        ),
    },
    {
      key: 'categorias',
      icon: 'pricetags',
      label: 'Categorias',
      onPress: () =>
        protegida(() => navigationRef.navigate('DashboardTab', { screen: 'CentroCusto', initial: false })),
    },
  ];

  return <SpeedDial actions={actions} bottomOffset={bottomOffset} />;
}

function DashboardStack() {
  const stackScreenOptions = useStackScreenOptions();
  return (
    <Stack.Navigator screenOptions={stackScreenOptions}>
      <Stack.Screen name="Dashboard" component={DashboardScreen} options={{ title: 'Início', headerRight: () => null }} />
      <Stack.Screen name="Configuracoes" component={SettingsScreen} options={{ title: 'Configurações' }} />
      <Stack.Screen name="Servicos" component={ServicosScreen} options={{ title: 'Serviços & Pacotes' }} />
      <Stack.Screen name="ServicoForm" component={ServicoFormScreen} />
      <Stack.Screen name="PacoteForm" component={PacoteFormScreen} />
      <Stack.Screen name="ProdutoForm" component={ProdutoFormScreen} />
      <Stack.Screen name="VendaProduto" component={VendaProdutoScreen} options={{ title: 'Vender Produtos' }} />
      <Stack.Screen name="CentroCusto" component={CentroCustoScreen} options={{ title: 'Centro de Custo' }} />
      <Stack.Screen name="CentroCustoForm" component={CentroCustoFormScreen} />
      <Stack.Screen name="Pendencias" component={PendenciasScreen} options={{ title: 'Pendências' }} />
      <Stack.Screen
        name="RelatorioFechamento"
        component={RelatorioFechamentoScreen}
        options={{ title: 'Fechamento do dia' }}
      />
      <Stack.Screen
        name="HistoricoFechamentos"
        component={HistoricoFechamentosScreen}
        options={{ title: 'Histórico de fechamentos' }}
      />
    </Stack.Navigator>
  );
}

function AgendaStack() {
  const stackScreenOptions = useStackScreenOptions();
  return (
    <Stack.Navigator screenOptions={stackScreenOptions}>
      <Stack.Screen name="Agenda" component={AgendaScreen} options={{ title: 'Agenda', headerRight: () => null }} />
      <Stack.Screen name="AgendamentoForm" component={AgendamentoFormScreen} />
      <Stack.Screen
        name="CompromissoForm"
        component={CompromissoFormScreen}
        options={{ title: 'Novo Compromisso' }}
      />
            <Stack.Screen name="Configuracoes" component={SettingsScreen} options={{ title: 'Configurações' }} />
      <Stack.Screen name="Pendencias" component={PendenciasScreen} options={{ title: 'Pendências' }} />
      <Stack.Screen
        name="RelatorioFechamento"
        component={RelatorioFechamentoScreen}
        options={{ title: 'Fechamento do dia' }}
      />
      <Stack.Screen
        name="HistoricoFechamentos"
        component={HistoricoFechamentosScreen}
        options={{ title: 'Histórico de fechamentos' }}
      />
    </Stack.Navigator>
  );
}

function ClientesStack() {
  const stackScreenOptions = useStackScreenOptions();
  return (
    <Stack.Navigator screenOptions={stackScreenOptions}>
      <Stack.Screen name="Clientes" component={ClientesScreen} options={{ title: 'Clientes', headerRight: () => null }} />
      <Stack.Screen name="ClienteConsulta" component={ClienteConsultaScreen} options={{ title: 'Cliente' }} />
      <Stack.Screen name="ClienteForm" component={ClienteFormScreen} />
      <Stack.Screen name="ClienteHistorico" component={ClienteHistoricoScreen} />
      <Stack.Screen name="ClientePacotes" component={ClientePacotesScreen} />
      <Stack.Screen name="VendaPacote" component={VendaPacoteScreen} />
            <Stack.Screen name="Configuracoes" component={SettingsScreen} options={{ title: 'Configurações' }} />
      <Stack.Screen name="Pendencias" component={PendenciasScreen} options={{ title: 'Pendências' }} />
      <Stack.Screen
        name="RelatorioFechamento"
        component={RelatorioFechamentoScreen}
        options={{ title: 'Fechamento do dia' }}
      />
      <Stack.Screen
        name="HistoricoFechamentos"
        component={HistoricoFechamentosScreen}
        options={{ title: 'Histórico de fechamentos' }}
      />
    </Stack.Navigator>
  );
}

function FinanceiroStack() {
  const stackScreenOptions = useStackScreenOptions();
  return (
    <Stack.Navigator screenOptions={stackScreenOptions}>
      <Stack.Screen name="Financeiro" component={FinanceiroScreen} options={{ title: 'Financeiro', headerRight: () => null }} />
      <Stack.Screen name="ContaForm" component={ContaFormScreen} />
            <Stack.Screen name="Configuracoes" component={SettingsScreen} options={{ title: 'Configurações' }} />
      <Stack.Screen name="Pendencias" component={PendenciasScreen} options={{ title: 'Pendências' }} />
      <Stack.Screen
        name="RelatorioFechamento"
        component={RelatorioFechamentoScreen}
        options={{ title: 'Fechamento do dia' }}
      />
      <Stack.Screen
        name="HistoricoFechamentos"
        component={HistoricoFechamentosScreen}
        options={{ title: 'Histórico de fechamentos' }}
      />
    </Stack.Navigator>
  );
}

const ICONS: Record<string, keyof typeof Ionicons.glyphMap> = {
  DashboardTab: 'home',
  AgendaTab: 'calendar',
  ClientesTab: 'people',
  FinanceiroTab: 'wallet',
};

export default function AppNavigator() {
  const insets = useSafeAreaInsets();
  const { colors, typography } = useTheme();
  const fabHidden = useFabHidden();
  const tabBarHeight = 62 + insets.bottom;
  const { fechamento, relatoriosEmAberto } = useData();
  const [pronto, setPronto] = useState(false);
  const avisouBloqueio = useRef(false);
  const relatorioMostrado = useRef<string | null>(null);

  // Fluxo de fechamento: bloqueado abre as pendências; liberado, o relatório do
  // dia aparece uma única vez (na primeira abertura depois da resolução).
  useEffect(() => {
    if (!pronto || !navigationRef.isReady()) return;

    if (fechamento.bloqueado) {
      if (avisouBloqueio.current) return;
      avisouBloqueio.current = true;
      navigationRef.navigate('DashboardTab', { screen: 'Pendencias', initial: false });
      return;
    }

    avisouBloqueio.current = false;
    const dia = relatoriosEmAberto[0];
    if (dia && relatorioMostrado.current !== dia) {
      relatorioMostrado.current = dia;
      navigationRef.navigate('DashboardTab', {
        screen: 'RelatorioFechamento',
        params: { dia },
        initial: false,
      });
    }
  }, [pronto, fechamento.bloqueado, relatoriosEmAberto]);

  return (
    <NavigationContainer ref={navigationRef} onReady={() => setPronto(true)}>
      <View style={{ flex: 1 }}>
        <Tab.Navigator
          screenListeners={({ route }) => ({
            tabPress: (e) => {
              if (e.target !== route.key) return;
              if (!navigationRef.isReady()) return;
              const rootState = navigationRef.getRootState();
              const focusedTab = rootState?.routes?.[rootState?.index ?? -1];
              if (focusedTab?.key === route.key) {
                irParaRaizDaAba();
              }
            },
          })}
          screenOptions={({ route }) => ({
            headerShown: false,
            tabBarActiveTintColor: colors.primary,
            tabBarInactiveTintColor: colors.mutedForeground,
            tabBarStyle: {
              backgroundColor: colors.card,
              borderTopColor: colors.border,
              height: tabBarHeight,
              paddingBottom: 8 + insets.bottom,
              paddingTop: 6,
            },
            tabBarLabelStyle: {
              fontFamily: typography.micro.fontFamily,
              fontSize: typography.micro.fontSize,
              fontWeight: '600',
            },
            tabBarIcon: ({ color, size, focused }) => (
              <Ionicons
                name={`${ICONS[route.name]}${focused ? '' : '-outline'}` as keyof typeof Ionicons.glyphMap}
                size={size - 2}
                color={color}
              />
            ),
          })}
        >
          <Tab.Screen name="DashboardTab" component={DashboardStack} options={{ title: 'Início' }} />
          <Tab.Screen name="AgendaTab" component={AgendaStack} options={{ title: 'Agenda' }} />
          <Tab.Screen name="ClientesTab" component={ClientesStack} options={{ title: 'Clientes' }} />
          <Tab.Screen name="FinanceiroTab" component={FinanceiroStack} options={{ title: 'Financeiro' }} />
        </Tab.Navigator>
        {!fabHidden && <HomeSpeedDial bottomOffset={tabBarHeight} />}
      </View>
    </NavigationContainer>
  );
}
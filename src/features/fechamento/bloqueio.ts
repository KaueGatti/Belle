import type { NavigationProp } from '@react-navigation/native';
import type { StackParamList } from '../../types/navigation';

type Navegacao = NavigationProp<StackParamList>;
type Avisar = (mensagem: string, tipo?: 'success' | 'error' | 'info') => void;

// Chamada no início de um salvamento: devolve true quando a ação foi barrada
// (fechamento em aberto) e já leva a pessoa para a tela de pendências.
export function checarBloqueio(bloqueado: boolean, navigation: Navegacao, avisar: Avisar): boolean {
  if (!bloqueado) return false;
  avisar('Fechamento em aberto: resolva as pendências para editar', 'error');
  navigation.navigate('Pendencias');
  return true;
}

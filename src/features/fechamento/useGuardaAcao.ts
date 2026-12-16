import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useData } from '../../context/DataContext';
import { useToast } from '../../components/Toast';
import type { StackParamList } from '../../types/navigation';

// Ação de criação/edição passa pelo fechamento: quando o dia está bloqueado,
// nada é executado e a pessoa é levada para a tela de pendências.
export function useGuardaAcao() {
  const { fechamento } = useData();
  const { showToast } = useToast();
  const navigation = useNavigation<NativeStackNavigationProp<StackParamList>>();
  const bloqueado = fechamento.bloqueado;

  // Uso típico no topo de um salvar: `if (bloqueadoAgora()) return;`
  function bloqueadoAgora(): boolean {
    if (!bloqueado) return false;
    showToast('Fechamento em aberto: resolva as pendências para editar', 'error');
    navigation.navigate('Pendencias');
    return true;
  }

  function executar(acao: () => void): boolean {
    if (!bloqueado) {
      acao();
      return true;
    }
    showToast('Fechamento em aberto: resolva as pendências para editar', 'error');
    navigation.navigate('Pendencias');
    return false;
  }

  return { bloqueado, bloqueadoAgora, executar };
}

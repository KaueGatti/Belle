import { Alert, Linking } from 'react-native';

export function numeroWhatsApp(telefone?: string | null): string | null {
  const digitos = String(telefone || '').replace(/\D/g, '');
  if (digitos.length === 10 || digitos.length === 11) return `55${digitos}`;
  if (digitos.startsWith('55') && (digitos.length === 12 || digitos.length === 13)) {
    return digitos;
  }
  return null;
}

export async function abrirWhatsApp(
  telefone: string | null | undefined,
  mensagem: string
): Promise<boolean> {
  const numero = numeroWhatsApp(telefone);
  if (!numero) return false;
  try {
    await Linking.openURL(`https://wa.me/${numero}?text=${encodeURIComponent(mensagem)}`);
    return true;
  } catch {
    Alert.alert(
      'Não foi possível abrir o WhatsApp',
      'Verifique se o WhatsApp está instalado e tente novamente.'
    );
    return false;
  }
}

import React, { type ReactNode } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { useTheme } from '../ThemeProvider';

interface ScreenProps {
  children?: ReactNode;
  style?: StyleProp<ViewStyle>;
  /** Anima a entrada da tela (fade + slide curto). */
  animate?: boolean;
}

/** Casca de tela: fundo do tema, área segura e status bar coerente. */
export default function Screen({ children, style, animate = true }: ScreenProps) {
  const { colors, isDark } = useTheme();

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.background }]} edges={['left', 'right']}>
      <StatusBar style={isDark ? 'light' : 'dark'} />
      <View style={[styles.container, { backgroundColor: colors.background }, style]}>{children}</View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  container: { flex: 1 },
});

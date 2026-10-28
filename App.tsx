import React, { useEffect } from 'react';
import { View, ActivityIndicator, StyleSheet, Platform } from 'react-native';
import * as Crypto from 'expo-crypto';
import { GestureHandlerRootView } from 'react-native-gesture-handler';

if (typeof global.crypto === 'undefined' || !global.crypto.getRandomValues) {
  global.crypto = { ...(global.crypto || {}), getRandomValues: Crypto.getRandomValues as unknown as typeof globalThis.crypto.getRandomValues };
}
import { SafeAreaProvider } from 'react-native-safe-area-context';
import * as NavigationBar from 'expo-navigation-bar';

import {
  Nunito_400Regular,
  Nunito_600SemiBold,
  Nunito_700Bold,
  Nunito_800ExtraBold,
  useFonts,
} from '@expo-google-fonts/nunito';

import { DataProvider, useData } from './src/context/DataContext';
import { AuthProvider } from './src/context/AuthContext';
import { SyncProvider } from './src/context/SyncContext';
import { ToastProvider } from './src/components/Toast';
import NotificationSync from './src/components/NotificationSync';
import Logo from './src/components/Logo';
import AppNavigator from './src/navigation/AppNavigator';
import { ThemeProvider, useTheme } from './src/design-system/ThemeProvider';

function Root() {
  const { loading } = useData();
  const { colors, typography } = useTheme();

  if (loading) {
    return (
      <View style={[styles.loading, { backgroundColor: colors.background }]}>
        <Logo
          size={88}
          showName
          nameColor={colors.primaryText}
          nameFontFamily={typography.subtitle.fontFamily}
        />
        <ActivityIndicator size="small" color={colors.primary} style={{ marginTop: 24 }} />
      </View>
    );
  }

  return <AppNavigator />;
}

export default function App() {
  // Fonte do Design System (Nunito). A tela de splash fica até a fonte ficar pronta.
  const [fontsLoaded] = useFonts({
    Nunito_400Regular,
    Nunito_600SemiBold,
    Nunito_700Bold,
    Nunito_800ExtraBold,
  });

  useEffect(() => {
    if (Platform.OS === 'android') {
      NavigationBar.setVisibilityAsync('hidden').catch(() => {});
      NavigationBar.setBehaviorAsync('inset-swipe').catch(() => {});
    }
  }, []);

  if (!fontsLoaded) {
    return (
      <View style={[styles.loading, { backgroundColor: '#FAF8FF' }]}>
        <Logo size={88} showName />
        <ActivityIndicator size="small" color="#7C3AED" style={{ marginTop: 24 }} />
      </View>
    );
  }

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <ThemeProvider>
          <DataProvider>
            <AuthProvider>
              <SyncProvider>
                <NotificationSync />
                <ToastProvider>
                  <Root />
                </ToastProvider>
              </SyncProvider>
            </AuthProvider>
          </DataProvider>
        </ThemeProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  loading: { flex: 1, alignItems: 'center', justifyContent: 'center' },
});

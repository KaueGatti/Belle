import React, { useRef, useState } from 'react';
import { Modal, View, Text, TouchableOpacity, Pressable, StyleSheet, Animated, ScrollView, useWindowDimensions } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../design-system';

export interface SpeedDialAction {
  key: string;
  icon: keyof typeof Ionicons.glyphMap;
  label: string;
  onPress: () => void;
}

interface SpeedDialProps {
  actions: SpeedDialAction[];
  bottomOffset?: number;
}

// Botão de menu flutuante (esquerda): ao tocar, abre um painel compressível com scroll
// listando as ações (ordem do array = de baixo para cima). Estilizado no design do app.
export default function SpeedDial({ actions, bottomOffset = 0 }: SpeedDialProps) {
  const { colors, gradientBrand, radius, spacing, typography } = useTheme();
  const [open, setOpen] = useState(false);
  const { height } = useWindowDimensions();
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const itemsAnim = useRef(new Animated.Value(0)).current;

  function openMenu() {
    setOpen(true);
    Animated.parallel([
      Animated.timing(fadeAnim, { toValue: 1, duration: 160, useNativeDriver: true }),
      Animated.spring(itemsAnim, { toValue: 1, speed: 18, bounciness: 6, useNativeDriver: true }),
    ]).start();
  }

  function closeMenu() {
    Animated.timing(fadeAnim, { toValue: 0, duration: 120, useNativeDriver: true }).start(() => setOpen(false));
    itemsAnim.setValue(0);
  }

  function handleAction(action: SpeedDialAction) {
    closeMenu();
    action.onPress();
  }

  return (
    <>
      <Modal visible={open} transparent animationType="none" onRequestClose={closeMenu}>
        <Pressable style={[styles.backdrop, { backgroundColor: `${colors.foreground}73` }]} onPress={closeMenu}>
          <Animated.View style={[styles.overlay, { opacity: fadeAnim }]}>
            <Animated.View
              style={[
                styles.panel,
                {
                  paddingBottom: bottomOffset + spacing.xxxl,
                  paddingLeft: spacing.xxl,
                  maxHeight: height * 0.88,
                },
              ]}
            >
              <ScrollView
                style={styles.scrollView}
                showsVerticalScrollIndicator={false}
                contentContainerStyle={styles.scroll}
              >
                {[...actions].reverse().map((action, i) => {
                  const delay = (actions.length - i) * 30;
                  return (
                    <Animated.View
                      key={action.key}
                      style={[
                        styles.itemWrap,
                        {
                          opacity: itemsAnim,
                          transform: [
                            { translateY: itemsAnim.interpolate({ inputRange: [0, 1], outputRange: [18 + delay, 0] }) },
                          ],
                        },
                      ]}
                    >
                      <TouchableOpacity
                        style={[styles.actionRow, { marginBottom: spacing.md }]}
                        onPress={() => handleAction(action)}
                        activeOpacity={0.85}
                      >
                        <View
                          style={[
                            styles.actionIconWrap,
                            {
                              backgroundColor: colors.card,
                              borderRadius: radius.full,
                              marginRight: spacing.sm,
                            },
                          ]}
                        >
                          <Ionicons name={action.icon} size={spacing.xl} color={colors.primary} />
                        </View>
                        <View
                          style={[
                            styles.actionLabel,
                            {
                              backgroundColor: colors.card,
                              borderRadius: radius.full,
                              paddingHorizontal: spacing.md,
                              paddingVertical: spacing.sm,
                            },
                          ]}
                        >
                          <Text
                            style={[
                              styles.actionText,
                              typography.caption,
                              { color: colors.foreground },
                            ]}
                          >
                            {action.label}
                          </Text>
                        </View>
                      </TouchableOpacity>
                    </Animated.View>
                  );
                })}
              </ScrollView>
            </Animated.View>
          </Animated.View>
        </Pressable>
      </Modal>

      <Animated.View style={[styles.fabWrap, { bottom: bottomOffset + spacing.xl }]}>
        <TouchableOpacity
          accessibilityRole="button"
          accessibilityLabel={open ? 'Fechar menu de ações' : 'Abrir menu de ações'}
          activeOpacity={0.9}
          onPress={open ? closeMenu : openMenu}
          style={{ borderRadius: radius.full }}
        >
          <LinearGradient
            colors={gradientBrand}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={[styles.fab, { borderRadius: radius.full }]}
          >
            <Ionicons name={open ? 'close' : 'menu'} size={spacing.xxl} color={colors.primaryForeground} />
          </LinearGradient>
        </TouchableOpacity>
      </Animated.View>
    </>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1 },
  overlay: { flex: 1, justifyContent: 'flex-end' },
  panel: {
    justifyContent: 'flex-end',
    paddingRight: 20,
  },
  scroll: { justifyContent: 'flex-end', alignItems: 'flex-start' },
  scrollView: { flexShrink: 1 },
  itemWrap: { alignSelf: 'flex-start' },
  actionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
  },
  actionIconWrap: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOpacity: 0.18,
    shadowOffset: { width: 0, height: 2 },
    shadowRadius: 6,
    elevation: 4,
  },
  actionLabel: {
    shadowColor: '#000',
    shadowOpacity: 0.18,
    shadowOffset: { width: 0, height: 2 },
    shadowRadius: 6,
    elevation: 4,
  },
  actionText: { fontWeight: '700' },
  fabWrap: {
    position: 'absolute',
    left: 20,
    zIndex: 50,
    shadowColor: '#000',
    shadowOpacity: 0.28,
    shadowOffset: { width: 0, height: 5 },
    shadowRadius: 10,
    elevation: 8,
  },
  fab: {
    width: 58,
    height: 58,
    alignItems: 'center',
    justifyContent: 'center',
  },
});

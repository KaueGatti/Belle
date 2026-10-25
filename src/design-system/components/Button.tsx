import React, { useRef, type ReactNode } from 'react';
import {
  ActivityIndicator,
  Animated,
  Pressable,
  StyleSheet,
  Text,
  View,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import { useTheme } from '../ThemeProvider';

export type ButtonVariant = 'primary' | 'secondary' | 'outline' | 'ghost' | 'destructive';
export type ButtonSize = 'lg' | 'md' | 'sm';

interface ButtonProps {
  title: string;
  onPress?: () => void;
  variant?: ButtonVariant;
  size?: ButtonSize;
  disabled?: boolean;
  loading?: boolean;
  icon?: ReactNode;
  fullWidth?: boolean;
  style?: StyleProp<ViewStyle>;
  accessibilityLabel?: string;
  accessibilityHint?: string;
}

export default function Button({
  title,
  onPress,
  variant = 'primary',
  size = 'lg',
  disabled = false,
  loading = false,
  icon,
  fullWidth = true,
  style,
  accessibilityLabel,
  accessibilityHint,
}: ButtonProps) {
  const { colors, radius, spacing, typography } = useTheme();
  const scale = useRef(new Animated.Value(1)).current;

  const heights: Record<ButtonSize, number> = { lg: 56, md: 48, sm: 40 };
  const fontSizes: Record<ButtonSize, number> = { lg: 16, md: 15, sm: 14 };

  const palette: Record<
    ButtonVariant,
    { bg: string; fg: string; border: string; pressedBg: string }
  > = {
    primary: {
      bg: colors.primary,
      fg: colors.primaryForeground,
      border: colors.primary,
      pressedBg: colors.primaryPressed,
    },
    secondary: {
      bg: colors.primarySoft,
      fg: colors.primaryText,
      border: colors.primarySoft,
      pressedBg: colors.primarySoft,
    },
    outline: {
      bg: 'transparent',
      fg: colors.primaryText,
      border: colors.border,
      pressedBg: colors.muted,
    },
    ghost: {
      bg: 'transparent',
      fg: colors.primaryText,
      border: 'transparent',
      pressedBg: colors.muted,
    },
    destructive: {
      bg: colors.destructive,
      fg: colors.primaryForeground,
      border: colors.destructive,
      pressedBg: colors.destructive,
    },
  };

  const v = palette[variant] ?? palette.primary;
  const isDisabled = disabled || loading;

  function handlePressIn() {
    Animated.spring(scale, {
      toValue: 0.98,
      speed: 40,
      bounciness: 0,
      useNativeDriver: true,
    }).start();
  }

  function handlePressOut() {
    Animated.spring(scale, { toValue: 1, speed: 40, bounciness: 0, useNativeDriver: true }).start();
  }

  return (
    <Animated.View
      style={[
        { transform: [{ scale }] },
        fullWidth && styles.fullWidth,
        style,
      ]}
    >
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={accessibilityLabel ?? title}
        accessibilityHint={accessibilityHint}
        accessibilityState={{ disabled: isDisabled, busy: loading }}
        disabled={isDisabled}
        onPress={onPress}
        onPressIn={handlePressIn}
        onPressOut={handlePressOut}
        style={({ pressed }) => [
        styles.base,
        {
          minHeight: heights[size],
          borderRadius: radius.md + 2,
          backgroundColor: pressed ? v.pressedBg : v.bg,
          borderColor: v.border,
          paddingHorizontal: spacing.lg,
        },
        isDisabled && styles.disabled,
      ]}
      >
        {loading ? (
          <ActivityIndicator size="small" color={v.fg} />
        ) : (
          <View style={styles.content}>
            {icon ? <View style={styles.icon}>{icon}</View> : null}
            <Text
              numberOfLines={2}
              style={[
            styles.text,
            { color: v.fg, fontSize: fontSizes[size], fontFamily: typography.bodyStrong.fontFamily },
          ]}
            >
              {title}
            </Text>
          </View>
        )}
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  fullWidth: { width: '100%' },
  base: {
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
  },
  content: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  icon: { marginRight: 8 },
  text: {
    fontWeight: '700',
    textAlign: 'center',
  },
  disabled: { opacity: 0.5 },
});

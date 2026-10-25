import React, { type ReactNode } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { useTheme } from '../ThemeProvider';

interface HeaderProps {
  title: string;
  subtitle?: string;
  right?: ReactNode;
}

export default function Header({ title, subtitle, right }: HeaderProps) {
  const { colors, spacing, typography } = useTheme();

  return (
    <View style={styles.wrapper}>
      <View style={styles.row}>
        <View style={styles.left}>
          <Text
            style={[
              styles.title,
              { color: colors.foreground, fontFamily: typography.title.fontFamily },
            ]}
          >
            {title}
          </Text>
          {subtitle ? (
            <Text
              style={[
                styles.subtitle,
                { color: colors.mutedForeground, fontFamily: typography.caption.fontFamily },
              ]}
            >
              {subtitle}
            </Text>
          ) : null}
        </View>
        {right ? <View style={styles.right}>{right}</View> : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: { paddingTop: 8, paddingBottom: 8 },
  row: { flexDirection: 'row', alignItems: 'center' },
  left: { flex: 1 },
  title: { fontSize: 22, fontWeight: '700' },
  subtitle: { fontSize: 14, fontWeight: '600', marginTop: 2 },
  right: { marginLeft: 8 },
});
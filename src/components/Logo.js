import React from 'react';
import { View, Image, Text, StyleSheet } from 'react-native';

const LOGO_ASPECT = 366 / 400;

/**
 * @param {{
 *   size?: number;
 *   showName?: boolean;
 *   nameColor?: string;
 *   nameFontFamily?: string;
 * }} props
 */
export default function Logo({
  size = 72,
  showName = false,
  nameColor = '#6D28D9',
  nameFontFamily = undefined,
}) {
  const width = size * LOGO_ASPECT;
  return (
    <View style={{ alignItems: 'center' }}>
      <Image
        source={require('../../assets/logo.png')}
        style={{ width, height: size }}
        resizeMode="contain"
      />
      {showName ? (
        <Text style={[styles.nome, { color: nameColor, fontFamily: nameFontFamily }]}>Belle</Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  nome: { marginTop: 8, fontSize: 18, fontWeight: '800' },
});

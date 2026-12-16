import React, { useMemo, useState } from 'react';
import { FlatList, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { EmptyState, Screen, useTheme } from '../design-system';
import { useData } from '../context/DataContext';
import { checarBloqueio } from '../features/fechamento/bloqueio';
import { useToast } from '../components/Toast';

export default function ClientesScreen({ navigation }) {
  const { clientes, fechamento } = useData();
  const { showToast } = useToast();
  const { colors, radius, shadows, spacing, typography } = useTheme();
  const [busca, setBusca] = useState('');

  const filtrados = useMemo(() => {
    const termo = busca.trim().toLowerCase();
    const lista = [...clientes].sort((a, b) => a.nome.localeCompare(b.nome));
    if (!termo) return lista;
    return lista.filter(
      (c) => c.nome.toLowerCase().includes(termo) || (c.telefone || '').includes(termo)
    );
  }, [clientes, busca]);

  return (
    <Screen>
      <View style={[styles.header, { paddingHorizontal: spacing.lg, paddingTop: spacing.sm }]}>
        <View
          style={[
            styles.search,
            {
              backgroundColor: colors.card,
              borderColor: colors.border,
              borderRadius: radius.md,
              paddingHorizontal: spacing.md,
            },
          ]}
        >
          <Ionicons name="search-outline" size={20} color={colors.mutedForeground} />
          <TextInput
            accessibilityLabel="Buscar por nome ou telefone"
            value={busca}
            onChangeText={setBusca}
            placeholder="Buscar por nome ou telefone"
            placeholderTextColor={colors.mutedForeground}
            style={[styles.searchInput, typography.body, { color: colors.foreground }]}
          />
        </View>
      </View>

      <FlatList
        data={filtrados}
        keyExtractor={(item) => item.id}
        contentContainerStyle={{ padding: spacing.lg, paddingBottom: spacing.giant }}
        showsVerticalScrollIndicator={false}
        ListEmptyComponent={
          <EmptyState
            icon="people-outline"
            title={busca ? 'Nenhum cliente encontrado' : 'Nenhum cliente cadastrado'}
            subtitle={busca ? 'Tente buscar por outro nome' : 'Toque no botão + para cadastrar sua primeira cliente'}
          />
        }
        renderItem={({ item }) => (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`Abrir cliente ${item.nome}`}
            style={({ pressed }) => [
              styles.item,
              {
                backgroundColor: pressed ? colors.muted : colors.card,
                borderColor: colors.border,
                borderRadius: radius.lg,
                padding: spacing.lg,
                marginBottom: spacing.sm,
              },
            ]}
            onPress={() => navigation.navigate('ClienteConsulta', { clienteId: item.id })}
          >
            <View style={[styles.avatar, { backgroundColor: colors.primarySoft, borderRadius: radius.full }]}>
              <Text style={[styles.avatarText, typography.subtitle, { color: colors.primaryText }]}>
                {item.nome.charAt(0).toUpperCase()}
              </Text>
            </View>
            <View style={[styles.itemBody, { marginLeft: spacing.md }]}>
              <Text style={[styles.nome, typography.bodyStrong, { color: colors.foreground }]}>{item.nome}</Text>
              {item.telefone ? (
                <Text style={[styles.telefone, typography.caption, { color: colors.mutedForeground }]}>
                  {item.telefone}
                </Text>
              ) : null}
            </View>
            <Ionicons name="chevron-forward" size={20} color={colors.mutedForeground} />
          </Pressable>
        )}
      />

      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Cadastrar cliente"
        onPress={() => {
          if (checarBloqueio(fechamento.bloqueado, navigation, showToast)) return;
          navigation.navigate('ClienteForm', { clienteId: null });
        }}
        style={({ pressed }) => [
          styles.fab,
          shadows.elevated,
          {
            backgroundColor: pressed ? colors.primaryPressed : colors.primary,
            borderRadius: radius.full,
            right: spacing.xl,
            bottom: spacing.xl,
          },
        ]}
      >
        <Ionicons name="add" size={28} color={colors.primaryForeground} />
      </Pressable>
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: { paddingBottom: 4 },
  search: { minHeight: 48, borderWidth: 1, flexDirection: 'row', alignItems: 'center', gap: 8 },
  searchInput: { flex: 1, minHeight: 48, paddingVertical: 0 },
  item: { flexDirection: 'row', alignItems: 'center', borderWidth: 1 },
  avatar: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  avatarText: { fontWeight: '800' },
  itemBody: { flex: 1 },
  nome: { fontWeight: '700' },
  telefone: { marginTop: 2 },
  fab: {
    position: 'absolute',
    width: 58,
    height: 58,
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 8,
  },
});

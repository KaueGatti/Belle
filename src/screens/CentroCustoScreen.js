import React, { useMemo } from 'react';
import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { EmptyState, ListItemCard, Screen, useTheme } from '../design-system';
import { useData } from '../context/DataContext';
import { formatCurrency } from '../utils/format';
import { checarBloqueio } from '../features/fechamento/bloqueio';
import { useToast } from '../components/Toast';

const TIPO_LABEL = { receita: 'Receita', despesa: 'Despesa', ambos: 'Receita e Despesa' };

export default function CentroCustoScreen({ navigation }) {
  const { colors, radius, spacing, typography } = useTheme();
  const { centrosCusto, contas, fechamento } = useData();
  const { showToast } = useToast();

  const lista = useMemo(() => {
    return centrosCusto
      .slice()
      .sort((a, b) => a.nome.localeCompare(b.nome))
      .map((cc) => {
        const contasDoCentro = contas.filter((c) => c.centroCustoId === cc.id);
        const total = contasDoCentro.reduce((sum, c) => sum + Number(c.valor || 0), 0);
        return { ...cc, quantidade: contasDoCentro.length, total };
      });
  }, [centrosCusto, contas]);

  const tipoCores = {
    receita: { fg: colors.success, bg: colors.successSoft },
    despesa: { fg: colors.destructive, bg: colors.destructiveSoft },
    ambos: { fg: colors.info, bg: colors.infoSoft },
  };

  return (
    <Screen>
      <FlatList
        data={lista}
        keyExtractor={(item) => item.id}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ padding: spacing.lg, paddingBottom: 100 }}
        ListHeaderComponent={
          <Text style={[styles.subtitle, { color: colors.mutedForeground, fontFamily: typography.caption.fontFamily, marginBottom: spacing.lg }]}>
            Organize suas receitas e despesas por categoria
          </Text>
        }
        ListEmptyComponent={
          <EmptyState
            icon="pricetags-outline"
            title="Nenhum centro de custo"
            subtitle="Toque no botão + para criar categorias como Serviços, Produtos, Aluguel..."
          />
        }
        renderItem={({ item }) => {
          const tone = tipoCores[item.tipo] || tipoCores.ambos;
          return (
            <View style={{ marginBottom: spacing.md }}>
              <ListItemCard
                title={item.nome}
                subtitle={`${TIPO_LABEL[item.tipo]} • ${item.quantidade} conta${item.quantidade === 1 ? '' : 's'}`}
                leading={
                  <View style={[styles.icone, { backgroundColor: tone.bg, borderRadius: radius.full }]}>
                    <Ionicons name="pricetag-outline" size={20} color={tone.fg} />
                  </View>
                }
                trailing={
                  <Text style={[styles.total, { color: colors.foreground, fontFamily: typography.bodyStrong.fontFamily }]}>
                    {formatCurrency(item.total)}
                  </Text>
                }
                onPress={() => navigation.navigate('CentroCustoForm', { centroCustoId: item.id })}
              />
            </View>
          );
        }}
      />
      <FloatingActionButton
        onPress={() => {
          if (checarBloqueio(fechamento.bloqueado, navigation, showToast)) return;
          navigation.navigate('CentroCustoForm', { centroCustoId: null });
        }}
      />
    </Screen>
  );
}

function FloatingActionButton({ onPress }) {
  const { colors, radius, spacing } = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel="Adicionar centro de custo"
      onPress={onPress}
      style={({ pressed }) => [
        styles.fab,
        {
          backgroundColor: pressed ? colors.primaryPressed : colors.primary,
          borderRadius: radius.full,
          right: spacing.xl,
          bottom: spacing.xxl,
        },
      ]}
    >
      <Ionicons name="add" size={28} color={colors.primaryForeground} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  icone: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  total: { fontSize: 15, fontWeight: '700' },
  subtitle: { fontSize: 14, fontWeight: '600' },
  fab: {
    position: 'absolute',
    width: 56,
    height: 56,
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 5,
  },
});

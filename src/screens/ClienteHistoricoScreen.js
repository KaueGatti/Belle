import React, { useLayoutEffect, useMemo } from 'react';
import { View, Text, FlatList, Pressable, StyleSheet } from 'react-native';
import { Button, Card, EmptyState, Screen, StatusChip, useTheme } from '../design-system';
import { useData } from '../context/DataContext';
import { formatCurrency, formatDateShortWeekday } from '../utils/format';

export default function ClienteHistoricoScreen({ route, navigation }) {
  const { clienteId } = route.params || {};
  const { getCliente, agendamentos, contas, formatAgendamentoServicos } = useData();
  const { colors, radius, spacing, typography } = useTheme();
  const cliente = getCliente(clienteId);

  useLayoutEffect(() => {
    navigation.setOptions({ title: cliente ? `Histórico de ${cliente.nome.split(' ')[0]}` : 'Histórico' });
  }, [navigation, cliente]);

  const historico = useMemo(() => {
    return agendamentos
      .filter((a) => a.clienteId === clienteId)
      .sort((a, b) => (b.data + b.hora).localeCompare(a.data + a.hora));
  }, [agendamentos, clienteId]);

  const totalRecebido = useMemo(
    () =>
      contas
        .filter((c) => c.clienteId === clienteId && c.tipo === 'receber' && c.status === 'quitado')
        .reduce((sum, c) => sum + Number(c.valor || 0), 0),
    [contas, clienteId]
  );

  if (!cliente) {
    return (
      <Screen>
        <EmptyState icon="person-outline" title="Cliente não encontrado" subtitle="Este cliente pode ter sido removido" />
      </Screen>
    );
  }

  return (
    <Screen>
      <FlatList
        data={historico}
        keyExtractor={(item) => item.id}
        contentContainerStyle={{ padding: spacing.lg, paddingBottom: spacing.giant }}
        showsVerticalScrollIndicator={false}
        ListHeaderComponent={
          <>
            <Card style={{ marginBottom: spacing.lg }}>
              <View style={styles.resumo}>
                <View style={styles.resumoItem}>
                  <Text style={[styles.resumoValor, typography.numberLg, { color: colors.primaryText }]}>
                    {historico.length}
                  </Text>
                  <Text style={[styles.resumoLabel, typography.caption, { color: colors.mutedForeground }]}>Agendamentos</Text>
                </View>
                <View style={styles.resumoItem}>
                  <Text style={[styles.resumoValor, typography.numberLg, { color: colors.success }]}>
                    {formatCurrency(totalRecebido)}
                  </Text>
                  <Text style={[styles.resumoLabel, typography.caption, { color: colors.mutedForeground }]}>Total recebido</Text>
                </View>
              </View>
            </Card>
            <Button
              title="Novo Agendamento"
              onPress={() =>
                navigation.navigate('AgendaTab', {
                  screen: 'AgendamentoForm',
                  params: { agendamentoId: null, clientePreset: cliente.id },
                  initial: false,
                })
              }
              style={{ marginBottom: spacing.lg }}
            />
          </>
        }
        ListEmptyComponent={
          <EmptyState
            icon="calendar-outline"
            title="Nenhum agendamento"
            subtitle="Crie um novo agendamento para esta cliente"
          />
        }
        renderItem={({ item: a }) => (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`Abrir agendamento de ${formatDateShortWeekday(a.data)} às ${a.hora}`}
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
            onPress={() =>
              navigation.navigate('AgendaTab', { screen: 'AgendamentoForm', params: { agendamentoId: a.id }, initial: false })
            }
          >
            <View style={styles.itemBody}>
              <Text style={[styles.itemData, typography.bodyStrong, { color: colors.foreground }]}>
                {formatDateShortWeekday(a.data)} às {a.hora}
              </Text>
              <Text style={[styles.itemServico, typography.caption, { color: colors.mutedForeground, marginTop: spacing.xs }]}>
                {formatAgendamentoServicos(a)}
              </Text>
              {a.observacoes ? (
                <Text style={[styles.itemObs, typography.caption, { color: colors.mutedForeground, marginTop: spacing.xs }]}>
                  {a.observacoes}
                </Text>
              ) : null}
            </View>
            <View style={[styles.itemAside, { marginLeft: spacing.md }]}>
              <Text style={[styles.itemValor, typography.bodyStrong, { color: colors.foreground, marginBottom: spacing.xs }]}>
                {formatCurrency(a.valor)}
              </Text>
              <StatusChip status={a.status} />
            </View>
          </Pressable>
        )}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  resumo: { flexDirection: 'row', justifyContent: 'space-around' },
  resumoItem: { alignItems: 'center', flex: 1 },
  resumoValor: { fontWeight: '800' },
  resumoLabel: { marginTop: 2 },
  item: { flexDirection: 'row', alignItems: 'center', borderWidth: 1 },
  itemBody: { flex: 1 },
  itemAside: { alignItems: 'flex-end' },
  itemData: { fontWeight: '700' },
  itemObs: { fontStyle: 'italic' },
});

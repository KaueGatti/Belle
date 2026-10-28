import React, { useLayoutEffect, useMemo } from 'react';
import { View, Text, FlatList, Pressable, Alert, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Button, Card, EmptyState, Screen, useTheme } from '../design-system';
import { useToast } from '../components/Toast';
import { useData } from '../context/DataContext';
import { formatCurrency, formatDateBR } from '../utils/format';

export default function ClientePacotesScreen({ route, navigation }) {
  const { clienteId } = route.params || {};
  const {
    getCliente,
    servicos,
    pacotesVendidos,
    totalQtdVenda,
    nomePacoteVenda,
    pacoteVendaUsadoCount,
    deletePacoteVenda,
  } = useData();
  const { showToast } = useToast();
  const { colors, radius, spacing, typography } = useTheme();
  const cliente = getCliente(clienteId);

  useLayoutEffect(() => {
    navigation.setOptions({ title: cliente ? `Pacotes de ${cliente.nome.split(' ')[0]}` : 'Pacotes' });
  }, [navigation, cliente]);

  const vendas = useMemo(() => {
    return pacotesVendidos
      .filter((v) => v.clienteId === clienteId)
      .sort((a, b) => String(b.vendidoEm).localeCompare(String(a.vendidoEm)));
  }, [pacotesVendidos, clienteId]);

  function resumoVenda(venda) {
    return (venda.servicos || [])
      .map((s) => {
        const serv = servicos.find((x) => x.id === s.servicoId);
        const nome = serv?.nome || 'Serviço removido';
        return Number(s.qtd) > 0 ? `${nome} (${s.qtd})` : null;
      })
      .filter(Boolean)
      .join(' • ');
  }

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
        data={vendas}
        keyExtractor={(item) => item.id}
        contentContainerStyle={{ padding: spacing.lg, paddingBottom: spacing.giant }}
        showsVerticalScrollIndicator={false}
        ListHeaderComponent={
          <Button
            title="Vender Pacote"
            icon={<Ionicons name="add" size={18} color={colors.primaryForeground} />}
            onPress={() => navigation.navigate('VendaPacote', { clienteId: cliente.id })}
            style={{ marginBottom: spacing.lg }}
          />
        }
        ListEmptyComponent={
          <EmptyState
            icon="grid-outline"
            title="Nenhum pacote contratado"
            subtitle="Venda um pacote para esta cliente para que ela tenha saldo de serviços"
          />
        }
        renderItem={({ item: venda }) => {
          const restante = totalQtdVenda(venda);
          const ativo = restante > 0;
          const usadoCount = pacoteVendaUsadoCount(venda.id);
          const podeExcluir = usadoCount === 0;
          function excluirVenda() {
            Alert.alert(
              'Excluir pacote',
              `Deseja excluir o pacote "${nomePacoteVenda(venda)}" vendido para ${cliente.nome}? A conta a receber vinculada também será removida. Esta ação não pode ser desfeita.`,
              [
                { text: 'Cancelar', style: 'cancel' },
                {
                  text: 'Excluir',
                  style: 'destructive',
                  onPress: () => {
                    deletePacoteVenda(venda.id);
                    showToast('Pacote excluído', 'error');
                  },
                },
              ]
            );
          }
          return (
            <Card style={[styles.card, { marginBottom: spacing.md }]}>
              <View style={styles.cardHeader}>
                <View style={styles.cardBody}>
                  <Text style={[styles.nome, typography.bodyStrong, { color: colors.foreground }]}>
                    {nomePacoteVenda(venda)}
                  </Text>
                  <Text style={[styles.meta, typography.caption, { color: colors.mutedForeground, marginTop: spacing.xs }]}>
                    Vendido em {formatDateBR(venda.vendidoEm)}
                  </Text>
                </View>
                <View
                  style={[
                    styles.badge,
                    {
                      backgroundColor: ativo ? colors.successSoft : colors.muted,
                      borderRadius: radius.full,
                    },
                  ]}
                >
                  <Text style={[styles.badgeText, typography.micro, { color: ativo ? colors.success : colors.mutedForeground }]}>
                    {ativo ? `${restante} restante(s)` : 'Esgotado'}
                  </Text>
                </View>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={`Excluir pacote ${nomePacoteVenda(venda)}`}
                  accessibilityState={{ disabled: !podeExcluir }}
                  onPress={podeExcluir ? excluirVenda : null}
                  style={[
                    styles.deleteBtn,
                    {
                      backgroundColor: podeExcluir ? colors.destructiveSoft : colors.muted,
                      borderRadius: radius.full,
                      marginLeft: spacing.sm,
                    },
                  ]}
                  disabled={!podeExcluir}
                >
                  <Ionicons
                    name="trash-outline"
                    size={16}
                    color={podeExcluir ? colors.destructive : colors.mutedForeground}
                  />
                </Pressable>
              </View>
              <View style={[styles.listaItens, { marginTop: spacing.md, paddingTop: spacing.md, borderTopColor: colors.border }]}>
                {resumoVenda(venda) ? (
                  <Text style={[styles.itens, typography.body, { color: colors.foreground }]}>{resumoVenda(venda)}</Text>
                ) : (
                  <Text style={[styles.itensVazio, typography.body, { color: colors.mutedForeground }]}>
                    Todos os serviços foram utilizados
                  </Text>
                )}
              </View>
              <View style={[styles.cardFooter, { marginTop: spacing.md }]}>
                <Text style={[styles.valor, typography.bodyStrong, { color: colors.primaryText }]}>
                  {formatCurrency(venda.valor)}
                </Text>
                {!podeExcluir ? (
                  <Text style={[styles.usadoText, typography.micro, { color: colors.mutedForeground }]}>
                    Em uso em {usadoCount} agendamento{usadoCount === 1 ? '' : 's'}
                  </Text>
                ) : null}
              </View>
            </Card>
          );
        }}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  card: {},
  cardHeader: { flexDirection: 'row', alignItems: 'center' },
  cardBody: { flex: 1 },
  nome: { fontWeight: '700' },
  meta: {},
  badge: { paddingHorizontal: 10, paddingVertical: 4 },
  badgeText: { fontWeight: '700' },
  deleteBtn: { width: 34, height: 34, alignItems: 'center', justifyContent: 'center' },
  listaItens: { borderTopWidth: 1 },
  itens: { lineHeight: 22 },
  itensVazio: { fontStyle: 'italic' },
  cardFooter: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  valor: { fontWeight: '700' },
  usadoText: { fontWeight: '600' },
});

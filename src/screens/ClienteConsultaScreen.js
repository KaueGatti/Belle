import React, { useLayoutEffect, useMemo } from 'react';
import { View, Text, ScrollView, Pressable, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Button, Card, EmptyState, Screen, StatusChip, useTheme } from '../design-system';
import { useData } from '../context/DataContext';
import { formatCurrency, formatDateBR, formatDateShortWeekday } from '../utils/format';

export default function ClienteConsultaScreen({ route, navigation }) {
  const { clienteId } = route.params || {};
  const {
    getCliente,
    agendamentos,
    contas,
    formatAgendamentoServicos,
    pacotesAtivosDoCliente,
    getPacote,
    totalQtdVenda,
  } = useData();
  const { colors, radius, spacing, typography } = useTheme();
  const cliente = getCliente(clienteId);

  useLayoutEffect(() => {
    navigation.setOptions({ title: cliente ? cliente.nome : 'Cliente' });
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

  const pacotesVigentes = useMemo(
    () => (clienteId ? pacotesAtivosDoCliente(clienteId) : []),
    [clienteId, pacotesAtivosDoCliente]
  );

  if (!cliente) {
    return (
      <Screen>
        <EmptyState
          icon="person-outline"
          title="Cliente não encontrado"
          subtitle="Este cliente pode ter sido removido"
        />
      </Screen>
    );
  }

  const infos = [
    { icon: 'call-outline', value: cliente.telefone },
    { icon: 'mail-outline', value: cliente.email },
  ].filter((i) => i.value);

  return (
    <Screen>
      <ScrollView
        contentContainerStyle={{ padding: spacing.lg, paddingBottom: spacing.giant }}
        showsVerticalScrollIndicator={false}
      >
        <Card>
          <View style={styles.profileCard}>
            <View style={[styles.avatar, { backgroundColor: colors.primarySoft, borderRadius: radius.full }]}>
            <Text style={[styles.avatarText, typography.subtitle, { color: colors.primaryText }]}>
              {cliente.nome.charAt(0).toUpperCase()}
            </Text>
          </View>
            <View style={[styles.profileBody, { marginLeft: spacing.md }]}>
              <Text style={[styles.nome, typography.subtitle, { color: colors.foreground, marginBottom: spacing.xs }]}>{cliente.nome}</Text>
              {infos.map((i) => (
                <View key={i.icon} style={styles.infoRow}>
                  <Ionicons name={i.icon} size={14} color={colors.mutedForeground} />
                  <Text style={[styles.infoText, typography.caption, { color: colors.mutedForeground }]}>{i.value}</Text>
                </View>
              ))}
            </View>
          </View>
        </Card>

        {cliente.observacoes ? (
          <Card style={[styles.obsCard, { marginTop: spacing.md, backgroundColor: colors.muted }]}>
            <Text style={[styles.obsTitle, typography.caption, { color: colors.mutedForeground, marginBottom: spacing.xs }]}>Observações</Text>
            <Text style={[styles.obsText, typography.body, { color: colors.foreground }]}>{cliente.observacoes}</Text>
          </Card>
        ) : null}

        <View style={[styles.statsRow, { gap: spacing.sm, marginTop: spacing.md }]}>
          <Card style={styles.statCard}>
            <Text style={[styles.statValor, typography.numberLg, { color: colors.primaryText }]}>{historico.length}</Text>
            <Text style={[styles.statLabel, typography.caption, { color: colors.mutedForeground }]}>Agendamentos</Text>
          </Card>
          <Card style={styles.statCard}>
            <Text style={[styles.statValor, typography.numberLg, { color: colors.success }]}>
              {formatCurrency(totalRecebido)}
            </Text>
            <Text style={[styles.statLabel, typography.caption, { color: colors.mutedForeground }]}>Total recebido</Text>
          </Card>
        </View>

        <Button
          title="Editar Cliente"
          variant="outline"
          icon={<Ionicons name="create-outline" size={16} color={colors.primaryText} />}
          onPress={() => navigation.navigate('ClienteForm', { clienteId: cliente.id })}
          style={{ marginTop: spacing.md }}
        />

        <Text style={[styles.sectionTitle, typography.subtitle, { color: colors.foreground, marginTop: spacing.xl, marginBottom: spacing.sm }]}>
          Pacote vigente
        </Text>
        {pacotesVigentes.length === 0 ? (
          <View style={[styles.semPacote, { backgroundColor: colors.muted, borderRadius: radius.lg, padding: spacing.lg }]}>
            <Text style={[styles.semPacoteText, typography.body, { color: colors.mutedForeground }]}>
              Esta cliente não possui pacote com saldo disponível. Venda um pacote para acumular serviços.
            </Text>
          </View>
        ) : (
          pacotesVigentes.map((v) => {
            const pacote = getPacote(v.pacoteId);
            const restante = totalQtdVenda(v);
            return (
              <View
                key={v.id}
                style={[
                  styles.pacoteCard,
                  {
                    backgroundColor: colors.successSoft,
                    borderColor: colors.successSoft,
                    borderRadius: radius.lg,
                    padding: spacing.lg,
                    marginBottom: spacing.sm,
                  },
                ]}
              >
                <View style={styles.pacoteBody}>
                  <Text style={[styles.pacoteNome, typography.bodyStrong, { color: colors.foreground }]}>
                    {pacote?.nome || 'Pacote'}
                  </Text>
                  <Text style={[styles.pacoteMeta, typography.caption, { color: colors.mutedForeground }]}>
                    {restante} serviço{restante === 1 ? '' : 's'} restante{restante === 1 ? '' : 's'} · comprado em{' '}
                    {formatDateBR(v.vendidoEm)}
                  </Text>
                </View>
                <View style={[styles.pacoteBadge, { backgroundColor: colors.card, borderRadius: radius.full }]}>
                  <Text style={[styles.pacoteBadgeText, typography.micro, { color: colors.success }]}>Em uso</Text>
                </View>
              </View>
            );
          })
        )}
        <View style={[styles.pacoteActions, { gap: spacing.sm, marginBottom: spacing.sm }]}>
          <Button
            title="Vender Pacote"
            variant="outline"
            style={{ flex: 1 }}
            onPress={() => navigation.navigate('VendaPacote', { clienteId: cliente.id })}
          />
          <Button
            title="Ver Pacotes"
            variant="outline"
            style={{ flex: 1 }}
            onPress={() => navigation.navigate('ClientePacotes', { clienteId: cliente.id })}
          />
        </View>

        <Text style={[styles.sectionTitle, typography.subtitle, { color: colors.foreground, marginTop: spacing.xl, marginBottom: spacing.sm }]}>
          Histórico de agendamentos
        </Text>
        {historico.length === 0 ? (
          <EmptyState
            icon="calendar-outline"
            title="Nenhum agendamento"
            subtitle="Crie um novo agendamento para esta cliente"
          />
        ) : (
          historico.map((a) => (
            <Pressable
              key={a.id}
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
              </View>
              <View style={[styles.itemAside, { marginLeft: spacing.md }]}>
                <Text style={[styles.itemValor, typography.bodyStrong, { color: colors.foreground, marginBottom: spacing.xs }]}>
                  {formatCurrency(a.valor)}
                </Text>
                <StatusChip status={a.status} />
              </View>
            </Pressable>
          ))
        )}

        <Button
          title="Ver histórico completo"
          variant="ghost"
          onPress={() => navigation.navigate('ClienteHistorico', { clienteId: cliente.id })}
          style={{ marginTop: spacing.sm }}
        />

        <Button
          title="Novo Agendamento"
          icon={<Ionicons name="add" size={18} color={colors.primaryForeground} />}
          onPress={() =>
            navigation.navigate('AgendaTab', {
              screen: 'AgendamentoForm',
              params: { agendamentoId: null, clientePreset: cliente.id },
              initial: false,
            })
          }
          style={{ marginTop: spacing.sm }}
        />
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  profileCard: { flexDirection: 'row', alignItems: 'center' },
  profileBody: { flex: 1 },
  avatar: { width: 56, height: 56, alignItems: 'center', justifyContent: 'center' },
  avatarText: { fontWeight: '800' },
  nome: { fontWeight: '700' },
  infoRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 3 },
  obsCard: {},
  obsTitle: { fontWeight: '700' },
  obsText: { lineHeight: 22 },
  statsRow: { flexDirection: 'row' },
  statCard: { flex: 1 },
  statValor: { fontWeight: '800' },
  sectionTitle: { fontWeight: '700' },
  item: { flexDirection: 'row', alignItems: 'center', borderWidth: 1 },
  itemBody: { flex: 1 },
  itemAside: { alignItems: 'flex-end' },
  itemData: { fontWeight: '700' },
  semPacote: {},
  semPacoteText: { lineHeight: 22 },
  pacoteCard: { flexDirection: 'row', alignItems: 'center' },
  pacoteBody: { flex: 1 },
  pacoteNome: { fontWeight: '700' },
  pacoteMeta: { marginTop: 2 },
  pacoteBadge: { paddingHorizontal: 10, paddingVertical: 4 },
  pacoteBadgeText: { fontWeight: '700' },
  pacoteActions: { flexDirection: 'row' },
});

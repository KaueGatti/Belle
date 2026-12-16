import React, { useLayoutEffect, useMemo, useState } from 'react';
import { View, Text, ScrollView, Alert, StyleSheet, TextInput } from 'react-native';
import { Button, Card, Screen, useTheme } from '../design-system';
import { useToast } from '../components/Toast';
import { useData } from '../context/DataContext';
import { formatCurrency, maskPhone } from '../utils/format';
import { checarBloqueio } from '../features/fechamento/bloqueio';

function FormField({ label, value, onChangeText, placeholder, error, multiline, keyboardType, required }) {
  const { colors, radius, spacing, typography } = useTheme();
  return (
    <View style={{ marginBottom: spacing.md }}>
      {label ? (
        <Text style={[styles.fieldLabel, typography.caption, { color: colors.mutedForeground, marginBottom: spacing.xs }]}>
          {label}
          {required ? <Text style={{ color: colors.destructive }}> *</Text> : null}
        </Text>
      ) : null}
      <TextInput
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={colors.mutedForeground}
        multiline={multiline}
        keyboardType={keyboardType}
        style={[
          styles.input,
          typography.body,
          {
            backgroundColor: colors.card,
            borderColor: error ? colors.destructive : colors.border,
            borderRadius: radius.md,
            color: colors.foreground,
            paddingHorizontal: spacing.md,
          },
          multiline ? { height: 96, textAlignVertical: 'top', paddingTop: spacing.md } : null,
        ]}
      />
      {error ? (
        <Text style={[styles.fieldError, typography.micro, { color: colors.destructive, marginTop: spacing.xs }]}>
          {error}
        </Text>
      ) : null}
    </View>
  );
}

export default function ClienteFormScreen({ route, navigation }) {
  const { clienteId, nomePreset } = route.params || {};
  const { getCliente, addCliente, updateCliente, deleteCliente, agendamentos, contas, fechamento } = useData();
  const { colors, spacing, typography } = useTheme();
  const { showToast } = useToast();
  const existente = clienteId ? getCliente(clienteId) : null;

  const [nome, setNome] = useState(existente?.nome || nomePreset || '');
  const [telefone, setTelefone] = useState(existente?.telefone ? maskPhone(existente.telefone) : '');
  const [email, setEmail] = useState(existente?.email || '');
  const [observacoes, setObservacoes] = useState(existente?.observacoes || '');
  const [erroNome, setErroNome] = useState('');

  useLayoutEffect(() => {
    navigation.setOptions({ title: existente ? 'Editar Cliente' : 'Nova Cliente' });
  }, [navigation, existente]);

  const resumo = useMemo(() => {
    if (!clienteId) return null;
    const ags = agendamentos.filter((a) => a.clienteId === clienteId);
    const totalRecebido = contas
      .filter((c) => c.clienteId === clienteId && c.tipo === 'receber' && c.status === 'quitado')
      .reduce((sum, c) => sum + Number(c.valor || 0), 0);
    return { totalAgendamentos: ags.length, totalRecebido };
  }, [clienteId, agendamentos, contas]);

  function handleSalvar() {
    if (checarBloqueio(fechamento.bloqueado, navigation, showToast)) return;
    if (!nome.trim()) {
      setErroNome('Informe o nome da cliente');
      return;
    }
    const dados = { nome: nome.trim(), telefone: telefone.trim(), email: email.trim(), observacoes: observacoes.trim() };
    if (existente) {
      updateCliente(existente.id, dados);
    } else {
      addCliente(dados);
    }
    showToast(existente ? 'Cliente atualizada' : 'Cliente cadastrada');
    navigation.goBack();
  }

  function handleExcluir() {
    if (checarBloqueio(fechamento.bloqueado, navigation, showToast)) return;
    Alert.alert('Excluir cliente', `Deseja excluir "${existente.nome}"? Esta ação não pode ser desfeita.`, [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Excluir',
        style: 'destructive',
        onPress: () => {
          deleteCliente(existente.id);
          showToast('Cliente excluída', 'error');
          navigation.goBack();
        },
      },
    ]);
  }

  return (
    <Screen>
      <ScrollView
        contentContainerStyle={{ padding: spacing.lg, paddingBottom: spacing.giant }}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        {resumo ? (
          <Card style={{ marginBottom: spacing.lg }}>
            <View style={styles.resumo}>
              <View style={styles.resumoItem}>
                <Text style={[styles.resumoValor, typography.numberLg, { color: colors.primaryText }]}>
                  {resumo.totalAgendamentos}
                </Text>
                <Text style={[styles.resumoLabel, typography.caption, { color: colors.mutedForeground }]}>Agendamentos</Text>
              </View>
              <View style={styles.resumoItem}>
                <Text style={[styles.resumoValor, typography.numberLg, { color: colors.success }]}>
                  {formatCurrency(resumo.totalRecebido)}
                </Text>
                <Text style={[styles.resumoLabel, typography.caption, { color: colors.mutedForeground }]}>Total recebido</Text>
              </View>
            </View>
          </Card>
        ) : null}

        <FormField
          label="Nome"
          required
          value={nome}
          onChangeText={(t) => {
            setNome(t);
            if (t.trim()) setErroNome('');
          }}
          placeholder="Nome completo"
          error={erroNome}
        />
        <FormField
          label="Telefone"
          value={telefone}
          onChangeText={(t) => setTelefone(maskPhone(t))}
          placeholder="(00) 00000-0000"
          keyboardType="phone-pad"
        />
        <FormField label="E-mail" value={email} onChangeText={setEmail} placeholder="opcional" keyboardType="email-address" />
        <FormField
          label="Observações"
          value={observacoes}
          onChangeText={setObservacoes}
          placeholder="Preferências, alergias, histórico..."
          multiline
        />

        <Button title="Salvar" onPress={handleSalvar} style={{ marginTop: spacing.sm }} />
        {existente ? (
          <Button title="Excluir Cliente" variant="destructive" onPress={handleExcluir} style={{ marginTop: spacing.sm }} />
        ) : null}
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  fieldLabel: { fontWeight: '600' },
  input: { borderWidth: 1, minHeight: 48, paddingVertical: 12 },
  fieldError: { fontWeight: '600' },
  resumo: { flexDirection: 'row', justifyContent: 'space-around' },
  resumoItem: { alignItems: 'center', flex: 1 },
  resumoValor: { fontWeight: '800' },
  resumoLabel: { marginTop: 2 },
});

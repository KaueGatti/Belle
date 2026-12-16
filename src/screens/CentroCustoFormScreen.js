import React, { useLayoutEffect, useState } from 'react';
import { Alert, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { Button, Screen, useTheme } from '../design-system';
import { useToast } from '../components/Toast';
import { useData } from '../context/DataContext';
import { checarBloqueio } from '../features/fechamento/bloqueio';

export default function CentroCustoFormScreen({ route, navigation }) {
  const { centroCustoId } = route.params || {};
  const { getCentroCusto, addCentroCusto, updateCentroCusto, deleteCentroCusto, contaCountForCentro, fechamento } = useData();
  const { showToast } = useToast();
  const { spacing } = useTheme();
  const existente = centroCustoId ? getCentroCusto(centroCustoId) : null;

  const [nome, setNome] = useState(existente?.nome || '');
  const [tipo, setTipo] = useState(existente?.tipo || 'despesa');
  const [descricao, setDescricao] = useState(existente?.descricao || '');
  const [erroNome, setErroNome] = useState('');

  useLayoutEffect(() => {
    navigation.setOptions({ title: existente ? 'Editar Centro de Custo' : 'Novo Centro de Custo' });
  }, [navigation, existente]);

  function handleSalvar() {
    if (checarBloqueio(fechamento.bloqueado, navigation, showToast)) return;
    if (!nome.trim()) {
      setErroNome('Informe o nome do centro de custo');
      return;
    }
    const dados = { nome: nome.trim(), tipo, descricao: descricao.trim() };
    if (existente) {
      updateCentroCusto(existente.id, dados);
    } else {
      addCentroCusto(dados);
    }
    showToast(existente ? 'Categoria atualizada' : 'Categoria cadastrada');
    navigation.goBack();
  }

  function handleExcluir() {
    if (checarBloqueio(fechamento.bloqueado, navigation, showToast)) return;
    const qtd = contaCountForCentro(existente.id);
    if (qtd > 0) {
      Alert.alert(
        'Não é possível excluir',
        `Existem ${qtd} conta(s) vinculada(s) a este centro de custo. Reatribua ou exclua essas contas antes de remover a categoria.`
      );
      return;
    }
    Alert.alert('Excluir centro de custo', `Deseja excluir "${existente.nome}"?`, [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Excluir',
        style: 'destructive',
        onPress: () => {
          deleteCentroCusto(existente.id);
          showToast('Categoria excluída', 'error');
          navigation.goBack();
        },
      },
    ]);
  }

  return (
    <Screen>
      <ScrollView
        contentContainerStyle={{ padding: spacing.lg, paddingBottom: spacing.giant }}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <TextField
          label="Nome"
          required
          value={nome}
          onChangeText={(t) => {
            setNome(t);
            if (t.trim()) setErroNome('');
          }}
          placeholder="Ex: Produtos e Materiais"
          error={erroNome}
        />

        <FieldLabel text="Tipo" />
        <SegmentedControl
          options={[
            { label: 'Receita', value: 'receita' },
            { label: 'Despesa', value: 'despesa' },
            { label: 'Ambos', value: 'ambos' },
          ]}
          value={tipo}
          onChange={setTipo}
        />

        <TextField
          label="Descrição (opcional)"
          value={descricao}
          onChangeText={setDescricao}
          placeholder="Detalhes sobre esta categoria"
          multiline
          style={{ marginTop: spacing.md }}
        />

        <Button title="Salvar" onPress={handleSalvar} style={{ marginTop: spacing.sm }} />
        {existente ? (
          <Button title="Excluir Centro de Custo" variant="destructive" onPress={handleExcluir} style={{ marginTop: spacing.sm }} />
        ) : null}
      </ScrollView>
    </Screen>
  );
}

function FieldLabel({ text }) {
  const { colors, spacing, typography } = useTheme();
  return (
    <Text style={[styles.label, { color: colors.mutedForeground, fontFamily: typography.caption.fontFamily, marginBottom: spacing.sm, marginTop: spacing.xs }]}>
      {text}
    </Text>
  );
}

function TextField({ label, required, value, onChangeText, placeholder, error, multiline, style }) {
  const { colors, radius, spacing, typography } = useTheme();
  return (
    <View style={[{ marginBottom: spacing.md }, style]}>
      <Text style={[styles.label, { color: colors.mutedForeground, fontFamily: typography.caption.fontFamily, marginBottom: spacing.sm }]}>
        {label}
        {required ? <Text style={{ color: colors.destructive }}> *</Text> : null}
      </Text>
      <TextInput
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={colors.mutedForeground}
        multiline={multiline}
        style={[
          styles.input,
          {
            backgroundColor: colors.card,
            borderColor: error ? colors.destructive : colors.border,
            borderRadius: radius.md,
            color: colors.foreground,
            fontFamily: typography.body.fontFamily,
          },
          multiline && styles.multiline,
        ]}
      />
      {error ? <Text style={[styles.error, { color: colors.destructive, fontFamily: typography.micro.fontFamily }]}>{error}</Text> : null}
    </View>
  );
}

function SegmentedControl({ options, value, onChange }) {
  const { colors, radius, spacing, typography } = useTheme();
  return (
    <View style={[styles.segmented, { backgroundColor: colors.muted, borderRadius: radius.md }]}>
      {options.map((option) => {
        const active = option.value === value;
        return (
          <TouchableOpacity
            key={String(option.value)}
            accessibilityRole="button"
            accessibilityState={{ selected: active }}
            style={[
              styles.segment,
              {
                backgroundColor: active ? colors.card : 'transparent',
                borderColor: active ? colors.border : 'transparent',
                borderRadius: radius.sm,
              },
            ]}
            onPress={() => onChange(option.value)}
          >
            <Text
              style={[
                styles.segmentText,
                {
                  color: active ? colors.primaryText : colors.mutedForeground,
                  fontFamily: typography.caption.fontFamily,
                },
              ]}
            >
              {option.label}
            </Text>
          </TouchableOpacity>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  label: { fontSize: 14, fontWeight: '600' },
  input: { borderWidth: 1, minHeight: 56, paddingHorizontal: 16, paddingVertical: 12, fontSize: 16 },
  multiline: { height: 100, textAlignVertical: 'top', paddingTop: 12 },
  error: { fontSize: 12, marginTop: 4 },
  segmented: { flexDirection: 'row', padding: 4 },
  segment: { flex: 1, minHeight: 44, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  segmentText: { fontSize: 14, fontWeight: '600' },
});

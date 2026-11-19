import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  FlatList,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Button, EmptyState } from '../design-system';
import { useTheme } from '../design-system/ThemeProvider';
import { normalizeText } from '../utils/format';
import type { Cliente } from '../types/entities';

interface ClienteSearchFieldProps {
  clientes: Cliente[];
  selected: Cliente | null;
  onSelect: (cliente: Cliente) => void;
  onCadastrar: (nomeBusca: string) => void;
  label?: string;
  required?: boolean;
  error?: string;
  placeholder?: string;
}

const DEBOUNCE_MS = 250;

// Campo de busca de cliente: abre um bottom sheet com filtragem em tempo
// real por nome/telefone (ignora acentos e maiúsculas) e opção de cadastrar
// uma cliente nova já preenchendo o nome buscado.
export default function ClienteSearchField({
  clientes,
  selected,
  onSelect,
  onCadastrar,
  label = 'Cliente',
  required = false,
  error,
  placeholder = 'Buscar por nome ou telefone',
}: ClienteSearchFieldProps) {
  const { colors, radius, spacing, typography } = useTheme();
  const [open, setOpen] = useState(false);
  const [busca, setBusca] = useState('');
  const [buscaAplicada, setBuscaAplicada] = useState('');
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
    };
  }, []);

  function handleBuscaChange(text: string) {
    setBusca(text);
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => {
      debounceRef.current = null;
      setBuscaAplicada(text.trim());
    }, DEBOUNCE_MS);
  }

  function limparBusca() {
    if (debounceRef.current) {
      clearTimeout(debounceRef.current);
      debounceRef.current = null;
    }
    setBusca('');
    setBuscaAplicada('');
  }

  function fechar() {
    setOpen(false);
  }

  function escolher(cliente: Cliente) {
    onSelect(cliente);
    fechar();
  }

  function cadastrarNovaCliente() {
    const termo = busca.trim();
    fechar();
    onCadastrar(termo);
  }

  const resultados = useMemo(() => {
    const base = clientes.slice().sort((a, b) => a.nome.localeCompare(b.nome));
    const termo = normalizeText(buscaAplicada);
    if (!termo) return base;
    const digitos = buscaAplicada.replace(/\D/g, '');
    return base.filter((c) => {
      if (normalizeText(c.nome).includes(termo)) return true;
      if (digitos.length >= 2) {
        const tel = String(c.telefone || '').replace(/\D/g, '');
        if (tel && tel.includes(digitos)) return true;
      }
      return false;
    });
  }, [clientes, buscaAplicada]);

  const renderResult = ({ item }: { item: Cliente }) => {
    const ativo = selected?.id === item.id;
    return (
      <TouchableOpacity
        accessibilityRole="button"
        accessibilityLabel={`Selecionar ${item.nome}`}
        style={[
          styles.optionRow,
          {
            backgroundColor: ativo ? colors.primarySoft : colors.card,
            borderColor: ativo ? colors.primary : colors.border,
            borderRadius: radius.md,
          },
        ]}
        onPress={() => escolher(item)}
        activeOpacity={0.75}
      >
        <View style={[styles.optionIcon, { backgroundColor: ativo ? colors.card : colors.muted, borderRadius: radius.full }]}>
          <Ionicons name="person" size={15} color={ativo ? colors.primaryText : colors.mutedForeground} />
        </View>
        <View style={styles.optionBody}>
          <Text style={[styles.optionNome, { color: colors.foreground, fontFamily: typography.bodyStrong.fontFamily }]} numberOfLines={1}>
            {item.nome}
          </Text>
          {item.telefone ? (
            <Text style={[styles.optionTel, { color: colors.mutedForeground, fontFamily: typography.caption.fontFamily }]} numberOfLines={1}>
              {item.telefone}
            </Text>
          ) : null}
        </View>
        {ativo ? <Ionicons name="checkmark" size={20} color={colors.primaryText} /> : null}
      </TouchableOpacity>
    );
  };

  const cadastrarButton = (
    <Button
      title={busca.trim() ? 'Cadastrar o nome buscado' : 'Cadastrar Cliente'}
      variant="outline"
      size="md"
      onPress={cadastrarNovaCliente}
      accessibilityHint="Abre o formulário de nova cliente com o texto da busca já preenchido"
      style={{ marginTop: spacing.sm }}
    />
  );

  return (
    <View style={{ marginBottom: spacing.md }}>
      {label ? (
        <Text style={[styles.label, { color: colors.mutedForeground, fontFamily: typography.caption.fontFamily }]}>
          {label}
          {required ? <Text style={{ color: colors.destructive }}> *</Text> : null}
        </Text>
      ) : null}
      <TouchableOpacity
        accessibilityRole="button"
        accessibilityLabel={selected ? `Cliente selecionada: ${selected.nome}` : 'Buscar cliente'}
        style={[styles.field, { backgroundColor: colors.card, borderColor: error ? colors.destructive : colors.border, borderRadius: radius.md, paddingHorizontal: spacing.lg }]}
        onPress={() => setOpen(true)}
        activeOpacity={0.75}
      >
        <View style={[styles.fieldIcon, { backgroundColor: selected ? colors.primarySoft : colors.muted, borderRadius: radius.full }]}>
          <Ionicons name={selected ? 'person' : 'search'} size={16} color={selected ? colors.primaryText : colors.mutedForeground} />
        </View>
        <View style={styles.fieldBody}>
          <Text style={[styles.fieldText, { color: selected ? colors.foreground : colors.mutedForeground, fontFamily: typography.bodyStrong.fontFamily }]} numberOfLines={1}>
            {selected ? selected.nome : 'Selecionar cliente'}
          </Text>
          <Text style={[styles.fieldSub, { color: colors.mutedForeground, fontFamily: typography.caption.fontFamily }]} numberOfLines={1}>
            {selected ? selected.telefone || 'Toque para trocar' : placeholder}
          </Text>
        </View>
        <Ionicons name="chevron-down" size={18} color={colors.mutedForeground} />
      </TouchableOpacity>
      {error ? <Text style={[styles.errorText, { color: colors.destructive, fontFamily: typography.micro.fontFamily }]}>{error}</Text> : null}

      <Modal visible={open} transparent animationType="fade" onRequestClose={fechar}>
        <Pressable style={[styles.backdrop, { backgroundColor: 'rgba(15,11,26,0.55)' }]} onPress={fechar}>
          <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={styles.kav}>
            <Pressable
              style={[styles.sheet, { backgroundColor: colors.card, borderTopLeftRadius: radius.lg, borderTopRightRadius: radius.lg, padding: spacing.lg, paddingBottom: spacing.md, maxHeight: '88%' }]}
              onPress={() => {}}
            >
              <View style={[styles.sheetHeader, { marginBottom: spacing.md }]}>
                <Text style={[styles.sheetTitle, { color: colors.foreground, fontFamily: typography.subtitle.fontFamily }]}>Selecionar cliente</Text>
                <TouchableOpacity onPress={fechar} hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}>
                  <Ionicons name="close" size={22} color={colors.mutedForeground} />
                </TouchableOpacity>
              </View>

              <View style={[styles.searchWrap, { backgroundColor: colors.muted, borderColor: colors.border, borderRadius: radius.md }]}>
                <Ionicons name="search-outline" size={18} color={colors.mutedForeground} style={{ marginLeft: spacing.md }} />
                <TextInput
                  value={busca}
                  onChangeText={handleBuscaChange}
                  placeholder={placeholder}
                  placeholderTextColor={colors.mutedForeground}
                  style={[styles.searchInput, { color: colors.foreground, fontFamily: typography.body.fontFamily }]}
                  returnKeyType="search"
                  autoCorrect={false}
                  autoCapitalize="none"
                />
                {busca.length > 0 ? (
                  <TouchableOpacity onPress={limparBusca} hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }} style={{ paddingHorizontal: spacing.md }}>
                    <Ionicons name="close-circle" size={18} color={colors.mutedForeground} />
                  </TouchableOpacity>
                ) : null}
              </View>

              <FlatList
                data={resultados}
                keyExtractor={(c) => c.id}
                style={{ maxHeight: 380 }}
                initialNumToRender={14}
                keyboardShouldPersistTaps="handled"
                keyboardDismissMode="on-drag"
                contentContainerStyle={{ paddingBottom: spacing.sm }}
                renderItem={renderResult}
                ListEmptyComponent={
                  <View style={{ paddingHorizontal: spacing.sm, paddingTop: spacing.md }}>
                    <EmptyState
                      icon="person-outline"
                      title="Nenhum cliente encontrado"
                      subtitle={clientes.length === 0 ? 'Cadastre a primeira cliente para criar o agendamento' : 'Toque no botão abaixo para cadastrar este nome'}
                    />
                    {cadastrarButton}
                  </View>
                }
                ListFooterComponent={resultados.length > 0 ? <View style={{ paddingBottom: spacing.xs }}>{cadastrarButton}</View> : null}
              />
            </Pressable>
          </KeyboardAvoidingView>
        </Pressable>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  label: { fontSize: 14, fontWeight: '600', marginBottom: 6 },
  field: { flexDirection: 'row', alignItems: 'center', borderWidth: 1, paddingVertical: 12 },
  fieldIcon: { width: 32, height: 32, alignItems: 'center', justifyContent: 'center', marginRight: 10 },
  fieldBody: { flex: 1, marginRight: 8 },
  fieldText: { fontSize: 16 },
  fieldSub: { fontSize: 12, marginTop: 1 },
  errorText: { fontSize: 12, marginTop: 4 },
  backdrop: { flex: 1 },
  kav: { flex: 1, justifyContent: 'flex-end' },
  sheet: {},
  sheetHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  sheetTitle: { fontSize: 18 },
  searchWrap: { flexDirection: 'row', alignItems: 'center', borderWidth: 1, paddingVertical: 6, marginBottom: 12 },
  searchInput: { flex: 1, paddingVertical: 8, paddingHorizontal: 8, fontSize: 16 },
  optionRow: { flexDirection: 'row', alignItems: 'center', borderWidth: 1, paddingVertical: 12, paddingHorizontal: 12, marginBottom: 8 },
  optionIcon: { width: 30, height: 30, alignItems: 'center', justifyContent: 'center', marginRight: 10 },
  optionBody: { flex: 1 },
  optionNome: { fontSize: 15 },
  optionTel: { fontSize: 13, marginTop: 1 },
});

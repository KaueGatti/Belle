import React, { useEffect, useState } from 'react';
import { Alert, Pressable, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Button, useTheme } from '../../design-system';
import Input from '../../components/Input';
import FiltrosSheet from './FiltrosSheet';
import type { FiltroSalvo } from '../../types/entities';

interface FiltrosSalvosSheetProps {
  visible: boolean;
  onClose: () => void;
  salvos: FiltroSalvo[];
  podeSalvar: boolean;
  onAplicar: (filtro: FiltroSalvo) => void;
  onSalvarAtual: (nome: string) => void;
  onRenomear: (id: string, nome: string) => void;
  onExcluir: (id: string) => void;
  onDefinirPadrao: (id: string) => void;
}

export default function FiltrosSalvosSheet({
  visible,
  onClose,
  salvos,
  podeSalvar,
  onAplicar,
  onSalvarAtual,
  onRenomear,
  onExcluir,
  onDefinirPadrao,
}: FiltrosSalvosSheetProps) {
  const { colors, radius, spacing, typography } = useTheme();
  const [nome, setNome] = useState('');
  const [erro, setErro] = useState('');
  const [editandoId, setEditandoId] = useState<string | null>(null);
  const [nomeEdicao, setNomeEdicao] = useState('');

  useEffect(() => {
    if (!visible) {
      setNome('');
      setErro('');
      setEditandoId(null);
      setNomeEdicao('');
    }
  }, [visible]);

  function salvarAtual() {
    if (!podeSalvar) {
      setErro('Aplique ao menos um filtro antes de salvar');
      return;
    }
    if (!nome.trim()) {
      setErro('Dê um nome ao filtro');
      return;
    }
    onSalvarAtual(nome.trim());
    setNome('');
    setErro('');
  }

  function confirmarExclusao(filtro: FiltroSalvo) {
    Alert.alert('Excluir filtro?', `"${filtro.nome}" será removido da sua conta.`, [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Excluir',
        style: 'destructive',
        onPress: () => onExcluir(filtro.id),
      },
    ]);
  }

  function confirmarRenomear() {
    if (!editandoId) return;
    if (!nomeEdicao.trim()) return;
    onRenomear(editandoId, nomeEdicao.trim());
    setEditandoId(null);
    setNomeEdicao('');
  }

  return (
    <FiltrosSheet visible={visible} title="Filtros salvos" onClose={onClose}>
      <View
        style={[
          styles.box,
          {
            backgroundColor: colors.muted,
            borderRadius: radius.md,
            padding: spacing.md,
          },
        ]}
      >
        <Text style={[typography.caption, { color: colors.mutedForeground, marginBottom: spacing.sm }]}>
          Salvar a combinação atual
        </Text>
        <Input
          value={nome}
          onChangeText={(t) => {
            setNome(t);
            setErro('');
          }}
          placeholder="Ex.: Concluídos da Ana"
          error={erro}
          required
        />
        <Button
          title="Salvar filtro"
          icon={<Ionicons name="bookmark-outline" size={16} color={colors.primaryForeground} />}
          onPress={salvarAtual}
        />
      </View>

      {salvos.length === 0 ? (
        <Text
          style={[
            typography.caption,
            { color: colors.mutedForeground, marginTop: spacing.md, textAlign: 'center' },
          ]}
        >
          Nenhum filtro salvo ainda.
        </Text>
      ) : (
        <View style={{ marginTop: spacing.md, gap: spacing.sm }}>
          {salvos.map((filtro) => {
            const editando = editandoId === filtro.id;
            return (
              <View
                key={filtro.id}
                style={[
                  styles.row,
                  {
                    backgroundColor: colors.card,
                    borderColor: filtro.padrao ? colors.primary : colors.border,
                    borderRadius: radius.md,
                    padding: spacing.md,
                  },
                ]}
              >
                {editando ? (
                  <View style={{ flex: 1 }}>
                    <Input value={nomeEdicao} onChangeText={setNomeEdicao} placeholder="Nome" />
                    <View style={[styles.inline, { gap: spacing.sm }]}>
                      <Button title="Salvar" size="sm" onPress={confirmarRenomear} />
                      <Button
                        title="Cancelar"
                        size="sm"
                        variant="ghost"
                        onPress={() => setEditandoId(null)}
                      />
                    </View>
                  </View>
                ) : (
                  <>
                    <TouchableOpacity
                      accessibilityRole="button"
                      accessibilityLabel={`Aplicar filtro ${filtro.nome}`}
                      activeOpacity={0.75}
                      onPress={() => onAplicar(filtro)}
                      style={{ flex: 1 }}
                    >
                      <View style={[styles.inline, { gap: spacing.xs }]}>
                        <Text
                          numberOfLines={1}
                          style={[typography.bodyStrong, { color: colors.foreground }]}
                        >
                          {filtro.nome}
                        </Text>
                        {filtro.padrao ? (
                          <Text style={[typography.micro, { color: colors.primaryText }]}>
                            padrão
                          </Text>
                        ) : null}
                      </View>
                      <Text style={[typography.micro, { color: colors.mutedForeground }]}>
                        Toque para aplicar
                      </Text>
                    </TouchableOpacity>

                    <View style={[styles.inline, { gap: spacing.md }]}>
                      <Pressable
                        accessibilityRole="button"
                        accessibilityLabel={
                          filtro.padrao ? 'Filtro padrão' : `Definir ${filtro.nome} como padrão`
                        }
                        onPress={() => onDefinirPadrao(filtro.id)}
                        hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                      >
                        <Ionicons
                          name={filtro.padrao ? 'star' : 'star-outline'}
                          size={18}
                          color={filtro.padrao ? colors.accent : colors.mutedForeground}
                        />
                      </Pressable>
                      <Pressable
                        accessibilityRole="button"
                        accessibilityLabel={`Renomear ${filtro.nome}`}
                        onPress={() => {
                          setEditandoId(filtro.id);
                          setNomeEdicao(filtro.nome);
                        }}
                        hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                      >
                        <Ionicons name="pencil-outline" size={17} color={colors.mutedForeground} />
                      </Pressable>
                      <Pressable
                        accessibilityRole="button"
                        accessibilityLabel={`Excluir ${filtro.nome}`}
                        onPress={() => confirmarExclusao(filtro)}
                        hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                      >
                        <Ionicons name="trash-outline" size={17} color={colors.destructive} />
                      </Pressable>
                    </View>
                  </>
                )}
              </View>
            );
          })}
        </View>
      )}
    </FiltrosSheet>
  );
}

const styles = StyleSheet.create({
  box: {},
  row: { flexDirection: 'row', alignItems: 'center', borderWidth: 1 },
  inline: { flexDirection: 'row', alignItems: 'center' },
});

import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../design-system';

export interface ChipAtivo {
  chave: string;
  label: string;
}

interface FiltrosAtivosProps {
  chips: ChipAtivo[];
  onRemover: (chave: string) => void;
  total: number;
  totalLabel: string;
  onLimpar: () => void;
  onAbrirFiltros: () => void;
  onAbrirSalvos: () => void;
  filtrosAplicados: number;
  salvosCount: number;
  padraoNome?: string | null;
}

export default function FiltrosAtivos({
  chips,
  onRemover,
  total,
  totalLabel,
  onLimpar,
  onAbrirFiltros,
  onAbrirSalvos,
  filtrosAplicados,
  salvosCount,
  padraoNome,
}: FiltrosAtivosProps) {
  const { colors, radius, spacing, typography } = useTheme();

  return (
    <View style={{ marginBottom: spacing.md }}>
      <View style={[styles.actions, { gap: spacing.sm }]}>
        <TouchableOpacity
          accessibilityRole="button"
          accessibilityLabel="Abrir filtros"
          activeOpacity={0.75}
          onPress={onAbrirFiltros}
          style={[
            styles.actionBtn,
            {
              backgroundColor: filtrosAplicados > 0 ? colors.primarySoft : colors.card,
              borderColor: filtrosAplicados > 0 ? colors.primary : colors.border,
              borderRadius: radius.full,
              paddingHorizontal: spacing.md,
              paddingVertical: spacing.sm,
              gap: spacing.xs,
            },
          ]}
        >
          <Ionicons
            name="options-outline"
            size={16}
            color={filtrosAplicados > 0 ? colors.primaryText : colors.mutedForeground}
          />
          <Text
            style={[
              styles.actionText,
              typography.caption,
              { color: filtrosAplicados > 0 ? colors.primaryText : colors.foreground },
            ]}
          >
            Filtros{filtrosAplicados > 0 ? ` · ${filtrosAplicados}` : ''}
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          accessibilityRole="button"
          accessibilityLabel="Filtros salvos"
          activeOpacity={0.75}
          onPress={onAbrirSalvos}
          style={[
            styles.actionBtn,
            {
              backgroundColor: colors.card,
              borderColor: colors.border,
              borderRadius: radius.full,
              paddingHorizontal: spacing.md,
              paddingVertical: spacing.sm,
              gap: spacing.xs,
            },
          ]}
        >
          <Ionicons
            name={salvosCount > 0 ? 'bookmark' : 'bookmark-outline'}
            size={16}
            color={colors.mutedForeground}
          />
          <Text style={[styles.actionText, typography.caption, { color: colors.foreground }]}>
            Salvos{salvosCount > 0 ? ` · ${salvosCount}` : ''}
          </Text>
        </TouchableOpacity>
      </View>

      {padraoNome ? (
        <Text
          style={[
            styles.padraoText,
            typography.micro,
            { color: colors.mutedForeground, marginTop: spacing.sm },
          ]}
        >
          Filtro padrão: {padraoNome}
        </Text>
      ) : null}

      {chips.length > 0 ? (
        <View style={[styles.chips, { gap: spacing.sm, marginTop: spacing.md }]}>
          {chips.map((chip) => (
            <TouchableOpacity
              key={chip.chave}
              accessibilityRole="button"
              accessibilityLabel={`Remover filtro ${chip.label}`}
              activeOpacity={0.75}
              onPress={() => onRemover(chip.chave)}
              style={[
                styles.chip,
                {
                  backgroundColor: colors.primarySoft,
                  borderRadius: radius.full,
                  paddingLeft: spacing.md,
                  paddingRight: spacing.sm,
                  paddingVertical: spacing.xs,
                  gap: spacing.xs,
                },
              ]}
            >
              <Text style={[typography.micro, { color: colors.primaryText }]}>{chip.label}</Text>
              <Ionicons name="close" size={13} color={colors.primaryText} />
            </TouchableOpacity>
          ))}
        </View>
      ) : null}

      <View style={[styles.resumo, { marginTop: spacing.md, gap: spacing.sm }]}>
        <Text style={[typography.caption, { color: colors.mutedForeground }]}>
          {total} {total === 1 ? totalLabel : `${totalLabel}s`}
        </Text>
        {chips.length > 0 || filtrosAplicados > 0 ? (
          <TouchableOpacity
            accessibilityRole="button"
            accessibilityLabel="Limpar todos os filtros"
            onPress={onLimpar}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
          >
            <Text style={[typography.caption, { color: colors.primaryText }]}>Limpar tudo</Text>
          </TouchableOpacity>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  actions: { flexDirection: 'row', flexWrap: 'wrap' },
  actionBtn: { flexDirection: 'row', alignItems: 'center', borderWidth: 1 },
  actionText: {},
  padraoText: {},
  chips: { flexDirection: 'row', flexWrap: 'wrap' },
  chip: { flexDirection: 'row', alignItems: 'center' },
  resumo: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
});

import { useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { FilterChip, Input, SearchBar, Typography } from '@/components/ui';
import { filterCategories, groupCategories } from '@/features/categories/groups';
import type { CategoryDto, ModuleDto, Priority } from '@/types/api';
import { useTheme } from '@/theme/ThemeProvider';

const LEVELS: { key: Priority; label: string }[] = [
  { key: 'High', label: 'Alta' },
  { key: 'Medium', label: 'Media' },
  { key: 'Low', label: 'Baja' },
];

export interface CategoryPriorityStepProps {
  // TODAS las categorías (de todos los módulos); el step filtra por selectedModuleId antes de
  // agrupar — agrupar sin filtrar mezclaría la taxonomía de Fauna con categorías de otro módulo.
  categories: CategoryDto[];
  modules: ModuleDto[];
  selectedModuleId: number | undefined;
  onSelectModule: (moduleId: number) => void;
  selectedId?: number;
  onSelect: (category: CategoryDto) => void;
  // True cuando la categoría elegida es "Otro" → habilita el texto libre.
  isOther: boolean;
  otherText: string;
  onOtherText: (text: string) => void;
  priority: Priority;
  onPriority: (priority: Priority) => void;
  // Copy resuelto por el padre según el módulo elegido (ver features/categories/moduleCopy.ts).
  searchPlaceholder: string;
  otherLabel: string;
  otherPlaceholder: string;
}

// Paso 2: módulo + categoría (único obligatorio) + prioridad. El selector de categorías, agrupado
// por DisplayOrder, solo tiene sentido DENTRO de un módulo (ver features/categories/groups.ts)
// — por eso primero se filtra por selectedModuleId. "Otro" habilita un texto libre opcional.
export function CategoryPriorityStep({
  categories,
  modules,
  selectedModuleId,
  onSelectModule,
  selectedId,
  onSelect,
  isOther,
  otherText,
  onOtherText,
  priority,
  onPriority,
  searchPlaceholder,
  otherLabel,
  otherPlaceholder,
}: CategoryPriorityStepProps) {
  const { spacing } = useTheme();
  const [query, setQuery] = useState('');

  const categoriesInModule = useMemo(
    () => categories.filter((c) => c.moduleId === selectedModuleId),
    [categories, selectedModuleId],
  );
  const groups = useMemo(
    () => groupCategories(filterCategories(categoriesInModule, query)),
    [categoriesInModule, query],
  );

  return (
    <View style={{ gap: spacing.md, paddingTop: spacing.sm }}>
      {modules.length > 1 ? (
        <View style={{ gap: spacing.sm }}>
          <Typography variant="bodyMed">¿Qué querés reportar?</Typography>
          <View style={styles.chips}>
            {modules.map((m) => (
              <FilterChip
                key={m.id}
                label={m.name}
                selected={selectedModuleId === m.id}
                onPress={() => onSelectModule(m.id)}
              />
            ))}
          </View>
        </View>
      ) : null}

      <View style={{ gap: spacing.sm }}>
        <Typography variant="bodyMed">¿Qué viste? *</Typography>
        <SearchBar placeholder={searchPlaceholder} value={query} onChangeText={setQuery} />
        {groups.map((g) => (
          <View key={g.key} style={{ gap: 4 }}>
            <Typography variant="caption" color="secondary">
              {g.label}
            </Typography>
            <View style={styles.chips}>
              {g.categories.map((c) => (
                <FilterChip
                  key={c.id}
                  label={c.name}
                  selected={selectedId === c.id}
                  onPress={() => onSelect(c)}
                />
              ))}
            </View>
          </View>
        ))}
      </View>

      {isOther ? (
        <Input
          label={otherLabel}
          placeholder={otherPlaceholder}
          value={otherText}
          onChangeText={onOtherText}
        />
      ) : null}

      <View style={{ gap: spacing.sm }}>
        <Typography variant="bodyMed">Nivel de prioridad</Typography>
        <View style={styles.chips}>
          {LEVELS.map((l) => (
            <FilterChip key={l.key} label={l.label} selected={priority === l.key} onPress={() => onPriority(l.key)} />
          ))}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
});

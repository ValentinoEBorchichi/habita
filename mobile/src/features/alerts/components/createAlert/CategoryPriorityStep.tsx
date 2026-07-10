import { useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { FilterChip, Input, SearchBar, Typography } from '@/components/ui';
import { filterCategories, groupCategories } from '@/features/categories/groups';
import type { CategoryDto, Priority } from '@/types/api';
import { useTheme } from '@/theme/ThemeProvider';

const LEVELS: { key: Priority; label: string }[] = [
  { key: 'High', label: 'Alta' },
  { key: 'Medium', label: 'Media' },
  { key: 'Low', label: 'Baja' },
];

export interface CategoryPriorityStepProps {
  categories: CategoryDto[];
  selectedId?: number;
  onSelect: (category: CategoryDto) => void;
  // True cuando la categoría elegida es "Otro" → habilita el texto libre.
  isOther: boolean;
  otherText: string;
  onOtherText: (text: string) => void;
  priority: Priority;
  onPriority: (priority: Priority) => void;
}

// Paso 2: categoría (único obligatorio) + prioridad. Selector agrupado por
// DisplayOrder; "Otro" habilita un texto libre opcional.
export function CategoryPriorityStep({
  categories,
  selectedId,
  onSelect,
  isOther,
  otherText,
  onOtherText,
  priority,
  onPriority,
}: CategoryPriorityStepProps) {
  const { spacing } = useTheme();
  const [query, setQuery] = useState('');

  const groups = useMemo(() => groupCategories(filterCategories(categories, query)), [categories, query]);

  return (
    <View style={{ gap: spacing.md, paddingTop: spacing.sm }}>
      <View style={{ gap: spacing.sm }}>
        <Typography variant="bodyMed">¿Qué viste? *</Typography>
        <SearchBar placeholder="Buscar animal" value={query} onChangeText={setQuery} />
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
          label="¿Qué animal viste? (opcional)"
          placeholder="Aclaranos el animal"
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

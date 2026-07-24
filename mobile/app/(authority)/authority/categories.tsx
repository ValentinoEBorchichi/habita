import { useMemo, useState } from 'react';
import { FlatList, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ScreenError } from '@/components/screens';
import { ScreenHeader } from '@/components/screens/ScreenHeader';
import {
  BottomSheet,
  Button,
  Card,
  EmptyState,
  FilterChip,
  Icon,
  Input,
  Skeleton,
  Typography,
  useToast,
} from '@/components/ui';
import { resolveCategoryIconKey } from '@/constants/icons';
import {
  useAllCategories,
  useCreateCategory,
  useDeactivateCategory,
  useUpdateCategory,
} from '@/features/categories/hooks/useManageCategories';
import { useModules } from '@/features/categories/hooks/useModules';
import { getApiErrorMessage } from '@/lib/apiError';
import { useTheme } from '@/theme/ThemeProvider';
import type { CategoryAdminDto } from '@/types/api';

interface FormState {
  name: string;
  slug: string;
  iconKey: string;
  displayOrder: string;
  isActive: boolean;
  moduleId: number | undefined;
}

const EMPTY_FORM: FormState = {
  name: '', slug: '', iconKey: '', displayOrder: '0', isActive: true, moduleId: undefined,
};

// ABM de categorías (solo autoridad): listar todas (incluidas inactivas), crear, editar y dar
// de baja/alta. El módulo se elige al crear (Bloque D: antes se hardcodeaba a Fauna) y, como el
// slug, no se puede cambiar después. El selector público de crear reporte solo muestra las activas.
export default function AuthorityCategoriesScreen() {
  const { colors, spacing } = useTheme();
  const toast = useToast();

  const query = useAllCategories();
  const modulesQuery = useModules();
  const createM = useCreateCategory();
  const updateM = useUpdateCategory();
  const deactivateM = useDeactivateCategory();

  const [sheetOpen, setSheetOpen] = useState(false);
  const [editing, setEditing] = useState<CategoryAdminDto | null>(null);
  const [form, setForm] = useState<FormState>(EMPTY_FORM);
  const [errors, setErrors] = useState<Partial<Record<keyof FormState, string>>>({});

  const modules = useMemo(() => modulesQuery.data ?? [], [modulesQuery.data]);
  const moduleName = useMemo(() => {
    const byId = new Map(modules.map((m) => [m.id, m.name]));
    return (id: number) => byId.get(id) ?? '—';
  }, [modules]);

  // Agrupadas por módulo (no solo por orden global): con 2+ módulos, cada uno arranca su propio
  // DisplayOrder desde 10 — sin esto, "Perro" (Fauna) y "Bache pequeño" (Baches) se intercalarían.
  const categories = useMemo(
    () => [...(query.data ?? [])].sort((a, b) => a.moduleId - b.moduleId || a.displayOrder - b.displayOrder),
    [query.data],
  );
  const busy = createM.isPending || updateM.isPending;

  function openCreate() {
    setEditing(null);
    setForm({ ...EMPTY_FORM, moduleId: modules[0]?.id });
    setErrors({});
    setSheetOpen(true);
  }

  function openEdit(c: CategoryAdminDto) {
    setEditing(c);
    setForm({
      name: c.name,
      slug: c.slug,
      iconKey: c.iconKey,
      displayOrder: String(c.displayOrder),
      isActive: c.isActive,
      moduleId: c.moduleId,
    });
    setErrors({});
    setSheetOpen(true);
  }

  function validate(): boolean {
    const next: Partial<Record<keyof FormState, string>> = {};
    if (!form.name.trim()) next.name = 'El nombre es obligatorio.';
    if (!editing) {
      if (!form.slug.trim()) next.slug = 'El slug es obligatorio.';
      else if (!/^[a-z0-9-]+$/.test(form.slug.trim())) next.slug = 'Solo minúsculas, números y guiones.';
      if (!form.moduleId) next.moduleId = 'Elegí un módulo.';
    }
    if (!form.iconKey.trim()) next.iconKey = 'El ícono es obligatorio.';
    if (!/^\d+$/.test(form.displayOrder.trim())) next.displayOrder = 'Debe ser un número.';
    setErrors(next);
    return Object.keys(next).length === 0;
  }

  function submit() {
    if (!validate()) return;
    const order = Number(form.displayOrder);

    if (editing) {
      updateM.mutate(
        {
          id: editing.id,
          request: { name: form.name.trim(), iconKey: form.iconKey.trim(), displayOrder: order, isActive: form.isActive },
        },
        {
          onSuccess: () => {
            setSheetOpen(false);
            toast.show({ tone: 'success', message: 'Categoría actualizada.' });
          },
          onError: (e) => toast.show({ tone: 'danger', message: getApiErrorMessage(e) }),
        },
      );
    } else {
      createM.mutate(
        {
          name: form.name.trim(),
          slug: form.slug.trim(),
          iconKey: form.iconKey.trim(),
          displayOrder: order,
          moduleId: form.moduleId!, // validate() ya garantizó que está elegido
        },
        {
          onSuccess: () => {
            setSheetOpen(false);
            toast.show({ tone: 'success', message: 'Categoría creada.' });
          },
          onError: (e) => toast.show({ tone: 'danger', message: getApiErrorMessage(e) }),
        },
      );
    }
  }

  function toggleActive(c: CategoryAdminDto) {
    if (c.isActive) {
      deactivateM.mutate(c.id, {
        onSuccess: () => toast.show({ tone: 'info', message: `"${c.name}" desactivada.` }),
        onError: (e) => toast.show({ tone: 'danger', message: getApiErrorMessage(e) }),
      });
    } else {
      updateM.mutate(
        { id: c.id, request: { name: c.name, iconKey: c.iconKey, displayOrder: c.displayOrder, isActive: true } },
        {
          onSuccess: () => toast.show({ tone: 'success', message: `"${c.name}" activada.` }),
          onError: (e) => toast.show({ tone: 'danger', message: getApiErrorMessage(e) }),
        },
      );
    }
  }

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.bg }]} edges={['top']}>
      <ScreenHeader title="Categorías" />

      {query.status === 'pending' ? (
        <View style={{ padding: spacing.md, gap: spacing.sm }}>
          {[0, 1, 2, 3].map((i) => (
            <Skeleton key={i} width="100%" height={64} />
          ))}
        </View>
      ) : query.status === 'error' ? (
        <ScreenError error={query.error} onRetry={() => query.refetch()} />
      ) : (
        <FlatList
          data={categories}
          keyExtractor={(c) => String(c.id)}
          contentContainerStyle={{ padding: spacing.md, gap: spacing.sm }}
          ListHeaderComponent={
            <View style={{ marginBottom: spacing.sm }}>
              <Button title="Nueva categoría" onPress={openCreate} fullWidth />
            </View>
          }
          renderItem={({ item }) => (
            <Card style={{ opacity: item.isActive ? 1 : 0.55 }}>
              <View style={styles.row}>
                <Icon name={resolveCategoryIconKey(item.iconKey)} size={26} color={colors.primary500} />
                <View style={{ flex: 1 }}>
                  <Typography variant="bodyMed">{item.name}</Typography>
                  <Typography variant="caption" color="secondary">
                    {moduleName(item.moduleId)} · {item.slug} · orden {item.displayOrder}
                    {item.isActive ? '' : ' · inactiva'}
                  </Typography>
                </View>
                <Button variant="tertiary" size="sm" title="Editar" onPress={() => openEdit(item)} />
                <Button
                  variant={item.isActive ? 'secondary' : 'primary'}
                  size="sm"
                  title={item.isActive ? 'Baja' : 'Alta'}
                  onPress={() => toggleActive(item)}
                />
              </View>
            </Card>
          )}
          ListEmptyComponent={
            <EmptyState icon="resolved" title="Sin categorías" message="Creá la primera con el botón de arriba." />
          }
          refreshing={query.isFetching}
          onRefresh={() => query.refetch()}
        />
      )}

      <BottomSheet
        visible={sheetOpen}
        onClose={() => setSheetOpen(false)}
        title={editing ? 'Editar categoría' : 'Nueva categoría'}
        heightRatio={0.72}
      >
        <View style={{ gap: spacing.md }}>
          {!editing ? (
            <View style={{ gap: spacing.xs }}>
              <Typography variant="bodyMed">Módulo</Typography>
              <View style={styles.chips}>
                {modules.map((m) => (
                  <FilterChip
                    key={m.id}
                    label={m.name}
                    selected={form.moduleId === m.id}
                    onPress={() => setForm((f) => ({ ...f, moduleId: m.id }))}
                  />
                ))}
              </View>
              {errors.moduleId ? (
                <Typography variant="caption" colorValue={colors.danger}>
                  {errors.moduleId}
                </Typography>
              ) : null}
            </View>
          ) : (
            <Typography variant="caption" color="secondary">
              Módulo: {moduleName(editing.moduleId)} (no se puede cambiar)
            </Typography>
          )}
          <Input
            label="Nombre"
            value={form.name}
            onChangeText={(t) => setForm((f) => ({ ...f, name: t }))}
            error={errors.name}
            placeholder="Ej: Puma"
          />
          <Input
            label="Slug"
            value={form.slug}
            onChangeText={(t) => setForm((f) => ({ ...f, slug: t }))}
            error={errors.slug}
            disabled={!!editing}
            autoCapitalize="none"
            placeholder="ej: puma"
            hint={editing ? 'El slug no se puede cambiar.' : 'Minúsculas, números y guiones.'}
          />
          <View style={{ flexDirection: 'row', gap: spacing.md, alignItems: 'flex-end' }}>
            <View style={{ flex: 1 }}>
              <Input
                label="Ícono (Lucide)"
                value={form.iconKey}
                onChangeText={(t) => setForm((f) => ({ ...f, iconKey: t }))}
                error={errors.iconKey}
                autoCapitalize="none"
                placeholder="ej: cat"
              />
            </View>
            <View style={[styles.preview, { borderColor: colors.border, backgroundColor: colors.surface }]}>
              <Icon name={resolveCategoryIconKey(form.iconKey)} size={24} color={colors.primary500} />
            </View>
          </View>
          <Input
            label="Orden"
            value={form.displayOrder}
            onChangeText={(t) => setForm((f) => ({ ...f, displayOrder: t }))}
            error={errors.displayOrder}
            keyboardType="number-pad"
          />
          {editing ? (
            <Button
              variant={form.isActive ? 'secondary' : 'primary'}
              title={form.isActive ? 'Activa — tocar para desactivar' : 'Inactiva — tocar para activar'}
              onPress={() => setForm((f) => ({ ...f, isActive: !f.isActive }))}
              fullWidth
            />
          ) : null}
          <Button
            title={editing ? 'Guardar cambios' : 'Crear categoría'}
            onPress={submit}
            loading={busy}
            fullWidth
          />
        </View>
      </BottomSheet>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  preview: {
    width: 48,
    height: 48,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
});

import { StyleSheet, Switch, View } from 'react-native';

import { Banner, Button, Input, Typography } from '@/components/ui';
import { useTheme } from '@/theme/ThemeProvider';

export interface LocationStepProps {
  coords: { latitude: number; longitude: number } | null;
  address: string;
  onAddressChange: (text: string) => void;
  onUseLocation: () => void;
  locating: boolean;
  description: string;
  onDescriptionChange: (text: string) => void;
  notifyNeighbors: boolean;
  onToggleNotify: (value: boolean) => void;
  // Copy resuelto por el padre según el módulo elegido (ver features/categories/moduleCopy.ts) —
  // esta pantalla se comparte entre todos los módulos, no solo Fauna.
  descriptionPlaceholder: string;
}

// Paso 3: ubicación (GPS o dirección manual) + descripción + "notificar vecinos".
// Nada es obligatorio; el GPS nunca bloquea.
export function LocationStep({
  coords,
  address,
  onAddressChange,
  onUseLocation,
  locating,
  description,
  onDescriptionChange,
  notifyNeighbors,
  onToggleNotify,
  descriptionPlaceholder,
}: LocationStepProps) {
  const { colors, spacing } = useTheme();

  return (
    <View style={{ gap: spacing.md, paddingTop: spacing.sm }}>
      {coords ? (
        <Banner tone="success" icon="location" title="Ubicación detectada" message="Podés ajustar la dirección si hace falta." />
      ) : (
        <Banner
          tone="info"
          icon="location"
          title="Sin GPS"
          message="Usá tu ubicación o escribí la dirección a mano. No es obligatorio."
        />
      )}

      <Button
        title={coords ? 'Actualizar mi ubicación' : 'Usar mi ubicación'}
        variant="secondary"
        iconLeft="location"
        loading={locating}
        onPress={onUseLocation}
        fullWidth
      />

      <Input
        label="Dirección"
        placeholder="Calle y altura, o referencia"
        value={address}
        onChangeText={onAddressChange}
      />

      <Input
        label="Descripción (opcional)"
        type="textarea"
        placeholder={descriptionPlaceholder}
        value={description}
        onChangeText={onDescriptionChange}
      />

      <View style={styles.rowBetween}>
        <View style={{ flex: 1, paddingRight: spacing.md }}>
          <Typography variant="bodyMed">Notificar a vecinos</Typography>
          <Typography variant="caption" color="secondary">
            Avísales a quienes están cerca. Próximamente.
          </Typography>
        </View>
        <Switch
          value={notifyNeighbors}
          onValueChange={onToggleNotify}
          trackColor={{ true: colors.primary500, false: colors.surfaceVar }}
          thumbColor={colors.surface}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  rowBetween: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
});

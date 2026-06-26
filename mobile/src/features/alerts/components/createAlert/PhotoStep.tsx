import { Image } from 'expo-image';
import { StyleSheet, View } from 'react-native';

import { Button, Icon, Typography } from '@/components/ui';
import { useTheme } from '@/theme/ThemeProvider';

import type { LocalPhoto } from '../../services/storageService';

export interface PhotoStepProps {
  photo?: LocalPhoto;
  onTakePhoto: () => void;
  onPickGallery: () => void;
  onClear: () => void;
}

/** Paso 1 — Foto (opcional). Camera/gallery via expo-image-picker. */
export function PhotoStep({ photo, onTakePhoto, onPickGallery, onClear }: PhotoStepProps) {
  const { colors, radius, spacing } = useTheme();

  return (
    <View style={{ gap: spacing.md, paddingTop: spacing.sm }}>
      <Typography variant="body" color="secondary">
        Sacale una foto al animal para que sea más fácil identificarlo. Es opcional: podés seguir sin foto.
      </Typography>

      {photo ? (
        <View style={{ gap: spacing.sm }}>
          <Image source={{ uri: photo.uri }} style={[styles.preview, { borderRadius: radius.md }]} contentFit="cover" />
          <Button title="Quitar foto" variant="tertiary" iconLeft="close" onPress={onClear} />
        </View>
      ) : (
        <View style={[styles.placeholder, { backgroundColor: colors.surfaceVar, borderRadius: radius.md }]}>
          <Icon name="camera" size={36} color={colors.textSecondary} />
          <Typography variant="caption" color="secondary">
            Sin foto
          </Typography>
        </View>
      )}

      <View style={{ gap: spacing.sm }}>
        <Button title="Sacar foto" iconLeft="camera" onPress={onTakePhoto} fullWidth />
        <Button title="Elegir de galería" variant="secondary" iconLeft="gallery" onPress={onPickGallery} fullWidth />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  preview: { width: '100%', height: 200 },
  placeholder: { height: 160, alignItems: 'center', justifyContent: 'center', gap: 6 },
});

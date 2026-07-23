import { StyleSheet, View } from 'react-native';

import { severityMeta, type SeverityLevel } from '@/constants/badges';
import { useTheme } from '@/theme/ThemeProvider';

import { Icon } from './Icon';
import { Typography } from './Typography';

export interface SeverityBadgeProps {
  level: SeverityLevel;
  size?: 'sm' | 'md';
  // Ocultar el texto solo si hay una etiqueta de accesibilidad en otro lado.
  showText?: boolean;
}

// Comunica la prioridad con color + ícono + texto juntos (el color nunca va solo).
// El nombre interno es SeverityBadge; de cara al usuario el concepto es "Prioridad".
export function SeverityBadge({ level, size = 'md', showText = true }: SeverityBadgeProps) {
  const { colors, radius } = useTheme();
  // Defensivo: un `level` no reconocido (dato viejo/corrupto que se coló antes de la
  // validación del backend, Fase 8.1) no debería crashear la UI — cae a 'low' en vez de undefined.
  const meta = severityMeta[level] ?? severityMeta.low;
  const fill = colors[meta.fill];
  const fg = colors[meta.onFill];
  const iconSize = size === 'sm' ? 12 : 14;

  return (
    <View
      accessibilityRole="text"
      accessibilityLabel={`Prioridad ${meta.label}`}
      style={[
        styles.badge,
        {
          backgroundColor: fill,
          borderRadius: radius.full,
          paddingVertical: size === 'sm' ? 2 : 4,
          paddingHorizontal: size === 'sm' ? 6 : 10,
        },
      ]}
    >
      <Icon name={meta.icon} size={iconSize} color={fg} />
      {showText ? (
        <Typography variant="label" colorValue={fg}>
          {meta.label}
        </Typography>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    alignSelf: 'flex-start',
  },
});

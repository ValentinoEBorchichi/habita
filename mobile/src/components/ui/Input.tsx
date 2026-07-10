import { useState } from 'react';
import {
  Pressable,
  StyleSheet,
  TextInput,
  View,
  type TextInputProps,
} from 'react-native';

import { MIN_TOUCH_TARGET } from '@/theme/tokens';
import { useTheme } from '@/theme/ThemeProvider';

import { Icon } from './Icon';
import { Typography } from './Typography';

export type InputType = 'text' | 'password' | 'textarea';

export interface InputProps extends Omit<TextInputProps, 'editable'> {
  label?: string;
  type?: InputType;
  // Mensaje de validación en línea; activa el estado de error cuando está presente.
  error?: string;
  hint?: string;
  disabled?: boolean;
}

// Campo de formulario con estados de foco / error / deshabilitado y validación en línea.
// Soporta texto, contraseña (con toggle) y textarea.
export function Input({
  label,
  type = 'text',
  error,
  hint,
  disabled = false,
  style,
  onFocus,
  onBlur,
  ...rest
}: InputProps) {
  const { colors, radius, spacing } = useTheme();
  const [focused, setFocused] = useState(false);
  const [reveal, setReveal] = useState(false);

  const isTextarea = type === 'textarea';
  const isPassword = type === 'password';

  const borderColor = error
    ? colors.danger
    : focused
      ? colors.primary500
      : colors.border;

  return (
    <View style={styles.wrapper}>
      {label ? (
        <Typography variant="label" color="secondary">
          {label}
        </Typography>
      ) : null}

      <View
        style={[
          styles.field,
          {
            borderColor,
            borderRadius: radius.md,
            backgroundColor: disabled ? colors.surfaceVar : colors.surface,
            borderWidth: focused || error ? 1.5 : 1,
            paddingHorizontal: spacing.md,
            minHeight: isTextarea ? 96 : MIN_TOUCH_TARGET,
            alignItems: isTextarea ? 'flex-start' : 'center',
          },
        ]}
      >
        <TextInput
          editable={!disabled}
          multiline={isTextarea}
          secureTextEntry={isPassword && !reveal}
          placeholderTextColor={colors.textDisabled}
          onFocus={(e) => {
            setFocused(true);
            onFocus?.(e);
          }}
          onBlur={(e) => {
            setFocused(false);
            onBlur?.(e);
          }}
          style={[
            styles.input,
            {
              color: disabled ? colors.textDisabled : colors.textPrimary,
              fontSize: 16,
              paddingVertical: isTextarea ? spacing.sm : 0,
              textAlignVertical: isTextarea ? 'top' : 'center',
            },
            style,
          ]}
          {...rest}
        />
        {isPassword ? (
          <Pressable
            onPress={() => setReveal((v) => !v)}
            hitSlop={12}
            accessibilityRole="button"
            accessibilityLabel={reveal ? 'Ocultar contraseña' : 'Mostrar contraseña'}
          >
            <Icon name={reveal ? 'confirm' : 'profile'} size={20} color={colors.textSecondary} />
          </Pressable>
        ) : null}
      </View>

      {error ? (
        <View style={styles.helperRow}>
          <Icon name="warning" size={12} color={colors.danger} />
          <Typography variant="caption" color="danger">
            {error}
          </Typography>
        </View>
      ) : hint ? (
        <Typography variant="caption" color="secondary">
          {hint}
        </Typography>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: { gap: 6 },
  field: {
    flexDirection: 'row',
    gap: 8,
  },
  input: {
    flex: 1,
  },
  helperRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
});

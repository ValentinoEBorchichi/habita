import { useController, type Control, type FieldValues, type Path } from 'react-hook-form';
import { StyleSheet, Text, TextInput, View, type TextInputProps } from 'react-native';

import { useTheme } from '@/theme/ThemeProvider';

interface ControlledTextFieldProps<T extends FieldValues> extends TextInputProps {
  control: Control<T>;
  name: Path<T>;
  label: string;
}

/** TextInput wired to react-hook-form with inline zod error display. */
export function ControlledTextField<T extends FieldValues>({
  control,
  name,
  label,
  ...inputProps
}: ControlledTextFieldProps<T>) {
  const { colors, radius } = useTheme();
  const {
    field: { value, onChange, onBlur },
    fieldState: { error },
  } = useController({ control, name });

  return (
    <View style={styles.wrapper}>
      <Text style={[styles.label, { color: colors.textSecondary }]}>{label}</Text>
      <TextInput
        value={value ?? ''}
        onChangeText={onChange}
        onBlur={onBlur}
        placeholderTextColor={colors.textDisabled}
        style={[
          styles.input,
          {
            borderColor: error ? colors.danger : colors.border,
            borderRadius: radius.md,
            backgroundColor: colors.surface,
            color: colors.textPrimary,
          },
        ]}
        {...inputProps}
      />
      {error?.message ? (
        <Text style={[styles.error, { color: colors.danger }]}>{error.message}</Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: { gap: 6 },
  label: { fontSize: 12, fontWeight: '700' },
  input: {
    height: 52,
    borderWidth: 1,
    paddingHorizontal: 14,
    fontSize: 16,
  },
  error: { fontSize: 12, fontWeight: '500' },
});

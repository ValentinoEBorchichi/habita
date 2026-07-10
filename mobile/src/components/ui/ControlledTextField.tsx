import { useController, type Control, type FieldValues, type Path } from 'react-hook-form';
import type { TextInputProps } from 'react-native';

import { Input, type InputType } from './Input';

interface ControlledTextFieldProps<T extends FieldValues>
  extends Omit<TextInputProps, 'value' | 'onChange' | 'onChangeText'> {
  control: Control<T>;
  name: Path<T>;
  label: string;
  type?: InputType;
}

// Input del sistema de diseño conectado a react-hook-form, con error de zod en línea.
export function ControlledTextField<T extends FieldValues>({
  control,
  name,
  label,
  type = 'text',
  ...inputProps
}: ControlledTextFieldProps<T>) {
  const {
    field: { value, onChange, onBlur },
    fieldState: { error },
  } = useController({ control, name });

  return (
    <Input
      label={label}
      type={type}
      value={value ?? ''}
      onChangeText={onChange}
      onBlur={onBlur}
      error={error?.message}
      {...inputProps}
    />
  );
}

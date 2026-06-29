import { z } from 'zod';

const email = z.string().min(1, 'Ingresá tu email').email('Email inválido');
// Matches the ASP.NET Identity defaults the backend keeps (Program.cs only overrides
// RequiredLength): lowercase + uppercase + digit + non-alphanumeric, min 8.
const password = z
  .string()
  .min(8, 'Mínimo 8 caracteres')
  .regex(/[a-z]/, 'Falta una minúscula')
  .regex(/[A-Z]/, 'Falta una mayúscula')
  .regex(/\d/, 'Falta un número')
  .regex(/[^A-Za-z0-9]/, 'Falta un carácter especial');

export const loginSchema = z.object({
  email,
  password: z.string().min(1, 'Ingresá tu contraseña'),
});
export type LoginValues = z.infer<typeof loginSchema>;

// Registro paso 1: credenciales.
export const registerStep1Schema = z
  .object({
    email,
    password,
    confirmPassword: z.string(),
  })
  .refine((v) => v.password === v.confirmPassword, {
    message: 'Las contraseñas no coinciden',
    path: ['confirmPassword'],
  });
export type RegisterStep1Values = z.infer<typeof registerStep1Schema>;

// Registro paso 2: perfil.
export const registerStep2Schema = z.object({
  displayName: z.string().min(2, 'Ingresá tu nombre'),
  zone: z.string().optional(),
});
export type RegisterStep2Values = z.infer<typeof registerStep2Schema>;

// Verificación de identidad — paso "teléfono" (guest).
export const phoneSchema = z.object({
  phone: z
    .string()
    .trim()
    .min(8, 'Ingresá un teléfono válido')
    .regex(/^\+?[0-9\s-]{8,20}$/, 'Teléfono inválido'),
});
export type PhoneValues = z.infer<typeof phoneSchema>;

// Código de 6 dígitos (compartido teléfono/email).
export const codeSchema = z.object({
  code: z.string().regex(/^[0-9]{6}$/, 'El código son 6 dígitos'),
});
export type CodeValues = z.infer<typeof codeSchema>;

// Recuperar paso 1: pedir email.
export const forgotEmailSchema = z.object({ email });
export type ForgotEmailValues = z.infer<typeof forgotEmailSchema>;

// Recuperar paso 2: token + nueva contraseña.
export const resetSchema = z
  .object({
    token: z.string().min(1, 'Pegá el código del email'),
    newPassword: password,
    confirmPassword: z.string(),
  })
  .refine((v) => v.newPassword === v.confirmPassword, {
    message: 'Las contraseñas no coinciden',
    path: ['confirmPassword'],
  });
export type ResetValues = z.infer<typeof resetSchema>;

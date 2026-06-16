import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated, { FadeInDown, FadeOutDown } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import type { IconKey } from '@/constants/icons';
import { useTheme } from '@/theme/ThemeProvider';
import type { ColorTokens } from '@/theme/tokens';

import { Icon } from './Icon';
import { Typography } from './Typography';

export type ToastTone = 'info' | 'success' | 'warning' | 'danger';

export interface ToastOptions {
  message: string;
  tone?: ToastTone;
  /** Optional action (e.g. "Deshacer" for optimistic reverts — §9.3). */
  actionLabel?: string;
  onAction?: () => void;
  durationMs?: number;
}

function toneColor(tone: ToastTone, colors: ColorTokens): string {
  switch (tone) {
    case 'success':
      return colors.success;
    case 'warning':
      return colors.warning;
    case 'danger':
      return colors.danger;
    default:
      return colors.info;
  }
}

const toneIcon: Record<ToastTone, IconKey> = {
  info: 'info',
  success: 'confirm',
  warning: 'warning',
  danger: 'reject',
};

/** Presentational toast — exported for the kitchen-sink preview. */
export function ToastView({ message, tone = 'info', actionLabel, onAction }: ToastOptions) {
  const { colors, radius } = useTheme();
  const color = toneColor(tone, colors);

  return (
    <View
      accessibilityRole="alert"
      style={[styles.toast, { backgroundColor: colors.textPrimary, borderRadius: radius.md }]}
    >
      <Icon name={toneIcon[tone]} size={18} color={color} />
      <Typography variant="bodyMed" colorValue={colors.surface} style={styles.message}>
        {message}
      </Typography>
      {actionLabel && onAction ? (
        <Pressable onPress={onAction} hitSlop={8}>
          <Typography variant="label" colorValue={colors.primary300}>
            {actionLabel}
          </Typography>
        </Pressable>
      ) : null}
    </View>
  );
}

interface ToastContextValue {
  show: (opts: ToastOptions) => void;
}

const ToastContext = createContext<ToastContextValue | null>(null);

/** Wrap the app to enable `useToast()`. Renders a single transient toast. */
export function ToastProvider({ children }: { children: ReactNode }) {
  const insets = useSafeAreaInsets();
  const [toast, setToast] = useState<ToastOptions | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const show = useCallback((opts: ToastOptions) => {
    if (timer.current) clearTimeout(timer.current);
    setToast(opts);
    timer.current = setTimeout(() => setToast(null), opts.durationMs ?? 3000);
  }, []);

  useEffect(() => () => {
    if (timer.current) clearTimeout(timer.current);
  }, []);

  return (
    <ToastContext.Provider value={{ show }}>
      {children}
      {toast ? (
        <Animated.View
          entering={FadeInDown.duration(200)}
          exiting={FadeOutDown.duration(200)}
          pointerEvents="box-none"
          style={[styles.host, { bottom: insets.bottom + 16 }]}
        >
          <ToastView {...toast} />
        </Animated.View>
      ) : null}
    </ToastContext.Provider>
  );
}

export function useToast(): ToastContextValue {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error('useToast must be used within a ToastProvider');
  return ctx;
}

const styles = StyleSheet.create({
  host: { position: 'absolute', left: 16, right: 16 },
  toast: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 12,
    paddingHorizontal: 16,
    shadowColor: '#000',
    shadowOpacity: 0.2,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
    elevation: 6,
  },
  message: { flex: 1 },
});

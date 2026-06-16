import { Modal as RNModal, Pressable, StyleSheet, View } from 'react-native';

import { useTheme } from '@/theme/ThemeProvider';

import { Button } from './Button';
import { Typography } from './Typography';

export interface ModalAction {
  label: string;
  onPress: () => void;
  variant?: 'primary' | 'secondary' | 'tertiary' | 'destructive';
}

export interface ModalProps {
  visible: boolean;
  title: string;
  message?: string;
  /** Up to two actions; destructive ones get confirmation styling (§9.3). */
  primaryAction?: ModalAction;
  secondaryAction?: ModalAction;
  onRequestClose?: () => void;
  children?: React.ReactNode;
}

/** Centered dialog for confirmations and short flows (Foundations §8). */
export function Modal({
  visible,
  title,
  message,
  primaryAction,
  secondaryAction,
  onRequestClose,
  children,
}: ModalProps) {
  const { colors, radius, spacing } = useTheme();

  return (
    <RNModal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onRequestClose}
      statusBarTranslucent
    >
      <Pressable style={styles.scrim} onPress={onRequestClose}>
        <Pressable
          // Stops the scrim press from closing when tapping the card.
          onPress={() => {}}
          style={[
            styles.card,
            { backgroundColor: colors.surface, borderRadius: radius.lg, padding: spacing.lg },
          ]}
        >
          <Typography variant="h2">{title}</Typography>
          {message ? (
            <Typography variant="body" color="secondary" style={{ marginTop: 8 }}>
              {message}
            </Typography>
          ) : null}

          {children ? <View style={{ marginTop: spacing.md }}>{children}</View> : null}

          {primaryAction || secondaryAction ? (
            <View style={[styles.actions, { marginTop: spacing.lg }]}>
              {secondaryAction ? (
                <View style={styles.action}>
                  <Button
                    title={secondaryAction.label}
                    variant={secondaryAction.variant ?? 'tertiary'}
                    onPress={secondaryAction.onPress}
                    fullWidth
                  />
                </View>
              ) : null}
              {primaryAction ? (
                <View style={styles.action}>
                  <Button
                    title={primaryAction.label}
                    variant={primaryAction.variant ?? 'primary'}
                    onPress={primaryAction.onPress}
                    fullWidth
                  />
                </View>
              ) : null}
            </View>
          ) : null}
        </Pressable>
      </Pressable>
    </RNModal>
  );
}

const styles = StyleSheet.create({
  scrim: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.45)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  card: { width: '100%', maxWidth: 420 },
  actions: { flexDirection: 'row', gap: 12 },
  action: { flex: 1 },
});

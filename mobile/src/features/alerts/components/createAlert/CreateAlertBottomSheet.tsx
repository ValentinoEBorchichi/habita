import { useRouter } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { ScrollView } from 'react-native';

import { BottomSheet, PermissionRationaleModal, Typography, useToast } from '@/components/ui';
import { useAuth } from '@/features/auth/AuthProvider';
import { useCategories } from '@/features/categories/hooks/useCategories';
import type { CategoryDto, Priority } from '@/types/api';
import { useTheme } from '@/theme/ThemeProvider';

import { useCreateAlert } from '../../hooks/useCreateAlert';
import { CreateAlertSuccessModal } from '../CreateAlertSuccessModal';
import { RegistrationSuggestionModal } from '../RegistrationSuggestionModal';
import { CategoryPriorityStep } from './CategoryPriorityStep';
import { CreateAlertFooter } from './CreateAlertFooter';
import { LocationStep } from './LocationStep';
import { PhotoStep } from './PhotoStep';
import { useAlertComposer, type Coords } from './useAlertComposer';

export interface CreateAlertBottomSheetProps {
  visible: boolean;
  onClose: () => void;
  /** GPS already resolved by the map (used as background start, §3.8). */
  initialCoords: Coords | null;
}

/** True for the "Otro" category (free-text → Description). */
function isOtherCategory(c?: CategoryDto): boolean {
  return !!c && (c.slug === 'otro' || c.displayOrder >= 90);
}

/**
 * Gap (ms) left between dismissing one native <Modal> and presenting the next. On Android RN
 * only one Modal window can be presented at a time: overlapping present/dismiss strands a
 * transparent, touch-absorbing window that survives even a remount and blocks the next FAB tap
 * (bug #1 — "can't report a second alert"). It must be ≥ the modal transition (~300ms slide/fade),
 * so the previous Modal is fully gone before the next appears. Serializing the post-submit dialogs
 * (sheet → success → register) is what actually fixes it; the old 1-frame requestAnimationFrame
 * defer was far too short.
 */
const MODAL_SERIALIZE_MS = 380;

/** Which post-submit dialog is on screen (at most one native Modal at a time). */
type PostSubmit = 'none' | 'success' | 'register';

/**
 * Crear alerta (F1/F8): 3 pasos sobre BottomSheet. 0 campos obligatorios salvo
 * categoría (métrica MVP <40s). Optimistic UI + modal de éxito; si el reporter es
 * anónimo, sugiere registrarse. POST /api/alerts (Fase 5) vía useCreateAlert.
 *
 * Thin orchestrator: camera/gallery/GPS/rationale live in useAlertComposer (§5).
 */
export function CreateAlertBottomSheet({ visible, onClose, initialCoords }: CreateAlertBottomSheetProps) {
  const { spacing } = useTheme();
  const toast = useToast();
  const router = useRouter();
  const { isAnonymous } = useAuth();
  const categories = useCategories();
  const { createAlert, isPending, isUploadingPhoto } = useCreateAlert();
  const composer = useAlertComposer(initialCoords);

  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [category, setCategory] = useState<CategoryDto | undefined>(undefined);
  const [priority, setPriority] = useState<Priority>('Medium');
  const [otherText, setOtherText] = useState('');
  const [description, setDescription] = useState('');
  const [notify, setNotify] = useState(true);
  const [postSubmit, setPostSubmit] = useState<PostSubmit>('none');

  // Pending serialize timer; cleared on unmount so a remount (next FAB) can't fire a stale setState.
  const serializeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const scheduleModal = useCallback((next: PostSubmit) => {
    if (serializeTimer.current) clearTimeout(serializeTimer.current);
    serializeTimer.current = setTimeout(() => setPostSubmit(next), MODAL_SERIALIZE_MS);
  }, []);
  useEffect(() => () => {
    if (serializeTimer.current) clearTimeout(serializeTimer.current);
  }, []);

  const handleSubmit = useCallback(async () => {
    if (!category) return;
    const other = isOtherCategory(category) && otherText.trim() ? otherText.trim() : '';
    const fullDescription = [other, description.trim()].filter(Boolean).join(' — ');
    try {
      await createAlert({
        categoryId: category.id,
        priority,
        photo: composer.photo,
        latitude: composer.coords?.latitude,
        longitude: composer.coords?.longitude,
        address: composer.address,
        description: fullDescription || undefined,
        notifyNeighbors: notify,
        categoryName: category.name,
        categoryIconKey: category.iconKey,
      });
      onClose();
      // Serialize the native modals: present the success dialog only AFTER the BottomSheet has
      // finished closing, so the two RNModals never overlap (see MODAL_SERIALIZE_MS — bug #1).
      scheduleModal('success');
    } catch {
      // Optimistic insert rolled back in the hook; keep the draft so nothing is lost.
      toast.show({ tone: 'danger', message: 'No pudimos publicar la alerta. Probá de nuevo.' });
    }
  }, [category, otherText, description, createAlert, priority, composer, notify, onClose, toast, scheduleModal]);

  const onSuccessClose = useCallback(() => {
    setPostSubmit('none');
    // Guests get a soft registration nudge — but only once the success modal has fully faded out,
    // never stacked on top of it (§ bug 1).
    if (isAnonymous) scheduleModal('register');
  }, [isAnonymous, scheduleModal]);

  return (
    <>
      <BottomSheet visible={visible} onClose={onClose} title="Reportar animal" heightRatio={0.9}>
        <Typography variant="caption" color="secondary" align="center">
          Paso {step} de 3
        </Typography>

        <ScrollView
          contentContainerStyle={{ paddingBottom: spacing.md }}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          {step === 1 ? (
            <PhotoStep
              photo={composer.photo}
              onTakePhoto={composer.takePhoto}
              onPickGallery={composer.pickFromGallery}
              onClear={composer.clearPhoto}
            />
          ) : null}

          {step === 2 ? (
            <CategoryPriorityStep
              categories={categories.data ?? []}
              selectedId={category?.id}
              onSelect={setCategory}
              isOther={isOtherCategory(category)}
              otherText={otherText}
              onOtherText={setOtherText}
              priority={priority}
              onPriority={setPriority}
            />
          ) : null}

          {step === 3 ? (
            <LocationStep
              coords={composer.coords}
              address={composer.address}
              onAddressChange={composer.setAddress}
              onUseLocation={composer.useMyLocation}
              locating={composer.locating}
              description={description}
              onDescriptionChange={setDescription}
              notifyNeighbors={notify}
              onToggleNotify={setNotify}
            />
          ) : null}
        </ScrollView>

        <CreateAlertFooter
          step={step}
          canContinue={!!category}
          submitting={isPending || isUploadingPhoto}
          onBack={() => setStep((s) => (s === 3 ? 2 : 1))}
          onNext={() => setStep((s) => (s === 1 ? 2 : 3))}
          onSubmit={handleSubmit}
        />
      </BottomSheet>

      <PermissionRationaleModal
        visible={!!composer.rationale}
        kind={composer.rationale ?? 'camera'}
        onAllow={composer.allowRationale}
        onDismiss={composer.dismissRationale}
      />

      <CreateAlertSuccessModal visible={postSubmit === 'success'} onClose={onSuccessClose} />

      <RegistrationSuggestionModal
        visible={postSubmit === 'register'}
        onCreateAccount={() => {
          setPostSubmit('none');
          router.push('/(auth)/register');
        }}
        onDismiss={() => setPostSubmit('none')}
      />
    </>
  );
}

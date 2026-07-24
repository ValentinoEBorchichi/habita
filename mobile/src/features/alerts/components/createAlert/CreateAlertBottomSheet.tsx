import { useRouter } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { ScrollView } from 'react-native';

import { BottomSheet, PermissionRationaleModal, Typography, useToast } from '@/components/ui';
import { useAuth } from '@/features/auth/AuthProvider';
import { useCategories } from '@/features/categories/hooks/useCategories';
import { useModules } from '@/features/categories/hooks/useModules';
import { getModuleCopy } from '@/features/categories/moduleCopy';
import { usePushRegistration } from '@/features/notifications/PushRegistrationProvider';
import { getPhotoRejectionReason, type PhotoRejectionReason } from '@/lib/apiError';
import type { CategoryDto, Priority } from '@/types/api';
import { useTheme } from '@/theme/ThemeProvider';

import { useCreateAlert } from '../../hooks/useCreateAlert';
import { CreateAlertSuccessModal } from '../CreateAlertSuccessModal';
import { PhotoRejectedModal } from '../PhotoRejectedModal';
import { RegistrationSuggestionModal } from '../RegistrationSuggestionModal';
import { CategoryPriorityStep } from './CategoryPriorityStep';
import { CreateAlertFooter } from './CreateAlertFooter';
import { LocationStep } from './LocationStep';
import { PhotoStep } from './PhotoStep';
import { useAlertComposer, type Coords } from './useAlertComposer';

export interface CreateAlertBottomSheetProps {
  visible: boolean;
  onClose: () => void;
  initialCoords: Coords | null;
}

// True para la categoría "Otro" (texto libre → Description).
function isOtherCategory(c?: CategoryDto): boolean {
  return !!c && (c.slug === 'otro' || c.displayOrder >= 90);
}

// Espera (ms) entre cerrar un Modal y abrir el siguiente. En Android RN solo puede
// haber un Modal a la vez; solaparlos deja una ventana transparente que bloquea el
// siguiente toque del FAB. Debe ser mayor que la transición del modal (~300ms).
const MODAL_SERIALIZE_MS = 380;

type PostSubmit = 'none' | 'success' | 'register';

// Crear alerta en 3 pasos sobre un BottomSheet. Solo la categoría es obligatoria.
// UI optimista + modal de éxito; si el reportante es anónimo, sugiere registrarse.
export function CreateAlertBottomSheet({ visible, onClose, initialCoords }: CreateAlertBottomSheetProps) {
  const { spacing } = useTheme();
  const toast = useToast();
  const router = useRouter();
  const { isAnonymous } = useAuth();
  const push = usePushRegistration();
  const categories = useCategories();
  const modulesQuery = useModules();
  const { createAlert, isPending, isUploadingPhoto } = useCreateAlert();
  const composer = useAlertComposer(initialCoords);

  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [category, setCategory] = useState<CategoryDto | undefined>(undefined);
  const [priority, setPriority] = useState<Priority>('Medium');
  const [otherText, setOtherText] = useState('');
  const [description, setDescription] = useState('');
  const [notify, setNotify] = useState(true);
  const [postSubmit, setPostSubmit] = useState<PostSubmit>('none');
  const [photoRejection, setPhotoRejection] = useState<PhotoRejectionReason | null>(null);

  const modules = modulesQuery.data ?? [];
  // moduleId: elección explícita del usuario (undefined hasta que toque un chip). Mientras tanto,
  // effectiveModuleId deriva el default en el propio render (sin efecto: nada de setState en un
  // useEffect) — el módulo de menor DisplayOrder, Fauna, así un ciudadano reportando fauna no
  // nota ningún cambio de flujo respecto a antes de este bloque.
  const [moduleId, setModuleId] = useState<number | undefined>(undefined);
  const effectiveModuleId = moduleId ?? modules[0]?.id;
  const selectedModuleKey = modules.find((m) => m.id === effectiveModuleId)?.key;
  const copy = getModuleCopy(selectedModuleKey);

  const handleSelectModule = useCallback((id: number) => {
    setModuleId(id);
    // Las categorías de abajo cambian con el módulo: la elección previa ya no aplica.
    setCategory(undefined);
    setOtherText('');
  }, []);

  // Timer de serialización; se limpia al desmontar para no disparar un setState viejo.
  const serializeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const scheduleModal = useCallback((next: PostSubmit) => {
    if (serializeTimer.current) clearTimeout(serializeTimer.current);
    serializeTimer.current = setTimeout(() => setPostSubmit(next), MODAL_SERIALIZE_MS);
  }, []);
  useEffect(() => () => {
    if (serializeTimer.current) clearTimeout(serializeTimer.current);
  }, []);

  // withoutPhoto: true viene de "Continuar sin foto" tras un rechazo — se ignora composer.photo
  // en vez de esperar a que clearPhoto() propague (evitaría reenviar la misma foto rechazada por
  // un closure stale, ya que el submit es inmediato y el estado del composer todavía no se actualizó).
  const handleSubmit = useCallback(async ({ withoutPhoto = false }: { withoutPhoto?: boolean } = {}) => {
    if (!category) return;
    const other = isOtherCategory(category) && otherText.trim() ? otherText.trim() : '';
    const fullDescription = [other, description.trim()].filter(Boolean).join(' — ');
    try {
      await createAlert({
        categoryId: category.id,
        priority,
        photo: withoutPhoto ? undefined : composer.photo,
        latitude: composer.coords?.latitude,
        longitude: composer.coords?.longitude,
        address: composer.address,
        description: fullDescription || undefined,
        notifyNeighbors: notify,
        categoryName: category.name,
        categoryIconKey: category.iconKey,
      });
      onClose();
      // Muestra el modal de éxito recién cuando el BottomSheet terminó de cerrarse,
      // para que los dos modales nativos nunca se solapen.
      scheduleModal('success');
    } catch (err) {
      // El hook revierte el insert optimista; se conserva el borrador.
      const reason = getPhotoRejectionReason(err);
      if (reason) {
        setPhotoRejection(reason);
      } else {
        toast.show({ tone: 'danger', message: 'No pudimos publicar el reporte. Probá de nuevo.' });
      }
    }
  }, [category, otherText, description, createAlert, priority, composer, notify, onClose, toast, scheduleModal]);

  const handleRetakePhoto = useCallback(() => {
    setPhotoRejection(null);
    composer.clearPhoto();
    setStep(1);
  }, [composer]);

  const handleContinueWithoutPhoto = useCallback(() => {
    setPhotoRejection(null);
    composer.clearPhoto();
    void handleSubmit({ withoutPhoto: true });
  }, [composer, handleSubmit]);

  const onSuccessClose = useCallback(() => {
    setPostSubmit('none');
    // A los invitados se les sugiere registrarse, recién cuando el modal de éxito se cerró. Un
    // invitado no puede registrar push token (el backend lo rechaza), así que el pedido de
    // notificaciones solo aplica a quien ya está registrado.
    if (isAnonymous) {
      scheduleModal('register');
    } else {
      push.requestOnce();
    }
  }, [isAnonymous, scheduleModal, push]);

  return (
    <>
      <BottomSheet visible={visible} onClose={onClose} title="Nuevo reporte" heightRatio={0.9}>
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
              modules={modules}
              selectedModuleId={effectiveModuleId}
              onSelectModule={handleSelectModule}
              selectedId={category?.id}
              onSelect={setCategory}
              isOther={isOtherCategory(category)}
              otherText={otherText}
              onOtherText={setOtherText}
              priority={priority}
              onPriority={setPriority}
              searchPlaceholder={copy.searchPlaceholder}
              otherLabel={copy.otherLabel}
              otherPlaceholder={copy.otherPlaceholder}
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
              descriptionPlaceholder={copy.descriptionPlaceholder}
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

      <PhotoRejectedModal
        visible={!!photoRejection}
        reason={photoRejection}
        onRetakePhoto={handleRetakePhoto}
        onContinueWithoutPhoto={handleContinueWithoutPhoto}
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

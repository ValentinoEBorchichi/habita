import * as ImagePicker from 'expo-image-picker';
import * as Location from 'expo-location';
import { useCallback, useEffect, useState } from 'react';

import { useToast, type PermissionKind } from '@/components/ui';

import type { LocalPhoto } from '../../services/storageService';

export type Coords = { latitude: number; longitude: number };

export interface AlertComposer {
  // Photo
  photo: LocalPhoto | undefined;
  takePhoto: () => void;
  pickFromGallery: () => void;
  clearPhoto: () => void;
  // Location
  coords: Coords | null;
  address: string;
  setAddress: (value: string) => void;
  useMyLocation: () => void;
  locating: boolean;
  // Permission rationale (drives PermissionRationaleModal)
  rationale: PermissionKind | null;
  allowRationale: () => void;
  dismissRationale: () => void;
}

/**
 * Device-facing side of "crear alerta": camera/gallery (expo-image-picker),
 * GPS + reverse-geocode (expo-location) and the permission-rationale flow. Keeps
 * {@link CreateAlertBottomSheet} a thin orchestrator (§5). `initialCoords` seeds
 * the draft with whatever the map already resolved (background GPS, §3.8).
 */
export function useAlertComposer(initialCoords: Coords | null): AlertComposer {
  const toast = useToast();

  const [photo, setPhoto] = useState<LocalPhoto | undefined>(undefined);
  const [coords, setCoords] = useState<Coords | null>(initialCoords);
  const [address, setAddress] = useState('');
  const [locating, setLocating] = useState(false);
  const [rationale, setRationale] = useState<PermissionKind | null>(null);

  const reverseGeocode = useCallback(async (c: Coords) => {
    try {
      const [place] = await Location.reverseGeocodeAsync(c);
      if (!place) return;
      const line = [`${place.street ?? ''} ${place.streetNumber ?? ''}`.trim(), place.city]
        .filter(Boolean)
        .join(', ');
      if (line) setAddress(line);
    } catch {
      // ignore — manual address is the fallback (§3.8).
    }
  }, []);

  // Background GPS on mount: resolve the address from the coords the map already had.
  // Mount-only (the sheet is remounted per open via `key`); deferred to a callback
  // so the setState stays off the synchronous effect path.
  useEffect(() => {
    if (!initialCoords) return;
    const t = setTimeout(() => void reverseGeocode(initialCoords), 0);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // --- Photo ----------------------------------------------------------------
  const applyAsset = (res: ImagePicker.ImagePickerResult) => {
    if (res.canceled || !res.assets.length) return;
    const a = res.assets[0];
    setPhoto({ uri: a.uri, mimeType: a.mimeType ?? undefined, fileName: a.fileName ?? undefined });
  };

  const launchCamera = useCallback(async () => {
    applyAsset(await ImagePicker.launchCameraAsync({ quality: 0.6, mediaTypes: ['images'] }));
  }, []);

  const takePhoto = useCallback(async () => {
    const perm = await ImagePicker.getCameraPermissionsAsync();
    if (perm.granted) return launchCamera();
    if (perm.canAskAgain) return setRationale('camera');
    toast.show({ tone: 'warning', message: 'Activá la cámara desde los ajustes del teléfono.' });
  }, [launchCamera, toast]);

  const pickFromGallery = useCallback(async () => {
    const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) {
      toast.show({ tone: 'warning', message: 'No pudimos acceder a la galería.' });
      return;
    }
    applyAsset(await ImagePicker.launchImageLibraryAsync({ quality: 0.6, mediaTypes: ['images'] }));
  }, [toast]);

  const clearPhoto = useCallback(() => setPhoto(undefined), []);

  // --- Location -------------------------------------------------------------
  const fetchLocation = useCallback(async () => {
    setLocating(true);
    try {
      const pos = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
      const c = { latitude: pos.coords.latitude, longitude: pos.coords.longitude };
      setCoords(c);
      await reverseGeocode(c);
    } catch {
      toast.show({ tone: 'warning', message: 'No pudimos obtener tu ubicación. Escribí la dirección.' });
    } finally {
      setLocating(false);
    }
  }, [reverseGeocode, toast]);

  const useMyLocation = useCallback(async () => {
    const perm = await Location.getForegroundPermissionsAsync();
    if (perm.granted) return fetchLocation();
    if (perm.canAskAgain) return setRationale('location');
    toast.show({ tone: 'warning', message: 'Activá la ubicación desde los ajustes del teléfono.' });
  }, [fetchLocation, toast]);

  // --- Permission rationale -------------------------------------------------
  const allowRationale = useCallback(async () => {
    const kind = rationale;
    setRationale(null);
    if (kind === 'camera') {
      const perm = await ImagePicker.requestCameraPermissionsAsync();
      if (perm.granted) await launchCamera();
    } else if (kind === 'location') {
      const perm = await Location.requestForegroundPermissionsAsync();
      if (perm.status === 'granted') await fetchLocation();
    }
  }, [rationale, launchCamera, fetchLocation]);

  const dismissRationale = useCallback(() => setRationale(null), []);

  return {
    photo,
    takePhoto,
    pickFromGallery,
    clearPhoto,
    coords,
    address,
    setAddress,
    useMyLocation,
    locating,
    rationale,
    allowRationale,
    dismissRationale,
  };
}

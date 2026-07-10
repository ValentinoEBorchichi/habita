import * as ImagePicker from 'expo-image-picker';
import * as Location from 'expo-location';
import { useCallback, useEffect, useState } from 'react';

import { useToast, type PermissionKind } from '@/components/ui';

import type { LocalPhoto } from '../../services/storageService';

export type Coords = { latitude: number; longitude: number };

export interface AlertComposer {
  // Foto
  photo: LocalPhoto | undefined;
  takePhoto: () => void;
  pickFromGallery: () => void;
  clearPhoto: () => void;
  // Ubicación
  coords: Coords | null;
  address: string;
  setAddress: (value: string) => void;
  useMyLocation: () => void;
  locating: boolean;
  // Justificación de permisos
  rationale: PermissionKind | null;
  allowRationale: () => void;
  dismissRationale: () => void;
}

// Maneja cámara/galería, GPS + geocodificación inversa y el flujo de permisos.
// initialCoords precarga el borrador con lo que el mapa ya resolvió.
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
      // se ignora: la dirección manual es el fallback.
    }
  }, []);

  // Al montar, resuelve la dirección a partir de las coords que ya tenía el mapa.
  useEffect(() => {
    if (!initialCoords) return;
    const t = setTimeout(() => void reverseGeocode(initialCoords), 0);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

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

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
  // Distingue el rationale de ubicación pedido desde "Sacar foto" (debe abrir la cámara al
  // resolverse, con o sin el permiso) del pedido desde "Usar mi ubicación" (debe fetchear coords).
  const [pendingCameraAfterLocation, setPendingCameraAfterLocation] = useState(false);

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

  // exif: true en ambos — la validación antifraude del servidor (MetadataExtractor) necesita
  // el GPS y la fecha de captura embebidos en el archivo; sin esto, quality<1 los descarta.
  const launchCamera = useCallback(async () => {
    applyAsset(
      await ImagePicker.launchCameraAsync({ quality: 0.6, mediaTypes: ['images'], exif: true }),
    );
  }, []);

  // Antes de abrir la cámara, chequea permiso de ubicación además del de cámara: sin permiso
  // de ubicación el SO probablemente no graba GPS en la foto, y esa foto va a rebotar en la
  // validación del servidor. Nunca bloquea la cámara por esto — si no hay permiso (o lo
  // rechaza), se abre igual; el caso "sin GPS" ya tiene su propio flujo de rechazo más adelante.
  const openCameraWithLocationCheck = useCallback(async () => {
    const locPerm = await Location.getForegroundPermissionsAsync();
    if (!locPerm.granted && locPerm.canAskAgain) {
      setPendingCameraAfterLocation(true);
      setRationale('location');
      return;
    }
    await launchCamera();
  }, [launchCamera]);

  const takePhoto = useCallback(async () => {
    const perm = await ImagePicker.getCameraPermissionsAsync();
    if (perm.granted) return openCameraWithLocationCheck();
    if (perm.canAskAgain) return setRationale('camera');
    toast.show({ tone: 'warning', message: 'Activá la cámara desde los ajustes del teléfono.' });
  }, [openCameraWithLocationCheck, toast]);

  const pickFromGallery = useCallback(async () => {
    const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) {
      toast.show({ tone: 'warning', message: 'No pudimos acceder a la galería.' });
      return;
    }
    applyAsset(
      await ImagePicker.launchImageLibraryAsync({ quality: 0.6, mediaTypes: ['images'], exif: true }),
    );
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
    const forPhoto = pendingCameraAfterLocation;
    setRationale(null);
    setPendingCameraAfterLocation(false);
    if (kind === 'camera') {
      const perm = await ImagePicker.requestCameraPermissionsAsync();
      if (perm.granted) await openCameraWithLocationCheck();
    } else if (kind === 'location') {
      const perm = await Location.requestForegroundPermissionsAsync();
      // Venía de "Sacar foto": la cámara se abre con o sin el permiso (nunca bloquea).
      if (forPhoto) await launchCamera();
      else if (perm.status === 'granted') await fetchLocation();
    }
  }, [rationale, pendingCameraAfterLocation, openCameraWithLocationCheck, launchCamera, fetchLocation]);

  const dismissRationale = useCallback(() => {
    const forPhoto = pendingCameraAfterLocation;
    setRationale(null);
    setPendingCameraAfterLocation(false);
    // Si venía de "Sacar foto", rechazar el permiso de ubicación no cancela la foto: se abre
    // la cámara igual (sin GPS, esa foto puede rebotar después en la validación del servidor).
    if (forPhoto) void launchCamera();
  }, [pendingCameraAfterLocation, launchCamera]);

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

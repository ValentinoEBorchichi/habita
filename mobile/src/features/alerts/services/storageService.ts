import * as FileSystem from 'expo-file-system/legacy';

import { apiClient } from '@/lib/apiClient';
import type { UploadTokenRequest, UploadTokenResponse } from '@/types/api';

// Foto tomada de la cámara/galería.
export interface LocalPhoto {
  uri: string;
  mimeType?: string;
  fileName?: string;
}

// Deduce la extensión del archivo (nombre → mimeType → jpg).
function extensionFor(photo: LocalPhoto): string | undefined {
  const fromName = photo.fileName?.split('.').pop();
  if (fromName && fromName.length <= 5) return fromName.toLowerCase();
  if (photo.mimeType?.includes('png')) return 'png';
  if (photo.mimeType?.includes('jpeg') || photo.mimeType?.includes('jpg')) return 'jpg';
  return undefined;
}

export const storageService = {
  async requestUploadToken(request: UploadTokenRequest): Promise<UploadTokenResponse> {
    const { data } = await apiClient.post<UploadTokenResponse>('/storage/upload-token', request);
    return data;
  },

  // Sube la foto directo a Firebase Storage y devuelve la URL pública para guardar
  // en Alert.photoUrl. El backend genera una URL firmada temporal; el cliente hace
  // el PUT del binario (la clave privada nunca llega al cliente).
  async uploadPhoto(photo: LocalPhoto): Promise<string> {
    const contentType = photo.mimeType ?? 'application/octet-stream';
    const token = await storageService.requestUploadToken({
      contentType: photo.mimeType,
      fileExtension: extensionFor(photo),
    });

    // Se hace el PUT con expo-file-system (no fetch(uri).blob()): en Android el
    // camino del blob suele subir un cuerpo vacío (200 pero 0 bytes) y la foto sale
    // en blanco. Esto envía los bytes reales del archivo de forma nativa.
    const result = await FileSystem.uploadAsync(token.uploadUrl, photo.uri, {
      httpMethod: 'PUT',
      uploadType: FileSystem.FileSystemUploadType.BINARY_CONTENT,
      headers: { 'Content-Type': contentType },
    });
    if (result.status < 200 || result.status >= 300) {
      throw new Error(`Photo upload failed (${result.status})`);
    }

    return token.publicUrl;
  },
};

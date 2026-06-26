import { apiClient } from '@/lib/apiClient';
import type { UploadTokenRequest, UploadTokenResponse } from '@/types/api';

/** A photo picked from the camera/gallery (expo-image-picker asset, trimmed). */
export interface LocalPhoto {
  uri: string;
  mimeType?: string;
  fileName?: string;
}

/** Derive a file extension from the asset (fileName → mimeType → .jpg). */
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

  /**
   * "Uploads" a photo and returns the URL to store as Alert.PhotoUrl.
   *
   * ⚠️ STUB (Fase 6): the backend's FirebaseStorageStub returns a placeholder
   * UploadUrl — NOT a real upload grant — so we DO NOT PUT the binary anywhere.
   * We just take the token's `uploadUrl` as the photoUrl. When Firebase is wired
   * (real Admin SDK + signed URL), add the actual upload (PUT to uploadUrl with
   * the token) here and keep returning the resulting public URL. The flow above
   * (and a no-photo alert) stays unchanged.
   */
  async uploadPhoto(photo: LocalPhoto): Promise<string> {
    const token = await storageService.requestUploadToken({
      contentType: photo.mimeType,
      fileExtension: extensionFor(photo),
    });
    // TODO(Firebase): replace with a real upload to token.uploadUrl using token.token.
    return token.uploadUrl;
  },
};

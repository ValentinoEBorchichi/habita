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
   * Uploads a photo straight to Firebase Storage and returns the public URL to
   * store as Alert.photoUrl. The backend mints a short-lived signed URL; we PUT
   * the binary to it directly (the private key never reaches the client).
   */
  async uploadPhoto(photo: LocalPhoto): Promise<string> {
    const token = await storageService.requestUploadToken({
      contentType: photo.mimeType,
      fileExtension: extensionFor(photo),
    });

    // Read the local asset and PUT it to the signed URL.
    const fileResponse = await fetch(photo.uri);
    const blob = await fileResponse.blob();
    const upload = await fetch(token.uploadUrl, {
      method: 'PUT',
      headers: { 'Content-Type': photo.mimeType ?? 'application/octet-stream' },
      body: blob,
    });
    if (!upload.ok) {
      throw new Error(`Photo upload failed (${upload.status})`);
    }

    return token.publicUrl;
  },
};

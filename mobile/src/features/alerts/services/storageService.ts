import * as FileSystem from 'expo-file-system/legacy';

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
    const contentType = photo.mimeType ?? 'application/octet-stream';
    const token = await storageService.requestUploadToken({
      contentType: photo.mimeType,
      fileExtension: extensionFor(photo),
    });

    // PUT the binary straight to the signed URL with expo-file-system (NOT
    // fetch(uri).blob()): on Android the blob path frequently uploads an empty body
    // — HTTP 200 but a 0-byte object — so the photo "subió" yet renders blank. This
    // streams the real file bytes natively.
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

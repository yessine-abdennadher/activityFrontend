/**
 * uploadService.ts
 * Service d'upload d'images réel pour l'application ActivityTN.
 * Supporte le streaming binaire multipart/form-data (faible empreinte RAM) et le fallback base64.
 */

import { getApiBaseUrl } from './apiConfig';
import { fetchWithTimeout } from './apiClient';
import { fetchWithSessionRefresh, getAuthToken } from './authService';

export interface UploadResult {
  success: boolean;
  url: string;
  provider: 'cloudinary' | 'local';
}

/**
 * Uploader une image vers le serveur (Cloudinary CDN ou stockage local)
 * @param imageInput URI locale de fichier (ex: "file://...") ou chaîne Base64
 * @param folder Sous-dossier de destination (ex: "activities" ou "avatars")
 */
export async function uploadImage(
  imageInput: string,
  folder: 'activities' | 'avatars' = 'activities'
): Promise<UploadResult> {
  const token = getAuthToken();
  if (!token) {
    throw new Error('Authentification requise pour uploader une image.');
  }

  const baseUrl = getApiBaseUrl();
  const url = `${baseUrl}/upload/image`;

  const isFileUri =
    imageInput.startsWith('file://') ||
    imageInput.startsWith('content://') ||
    imageInput.startsWith('ph://');

  let response: Response;

  if (isFileUri) {
    const filename = imageInput.split('/').pop() || 'upload.jpg';
    const match = /\.(\w+)$/.exec(filename);
    const ext = match ? match[1].toLowerCase() : 'jpg';
    const type = ext === 'png' ? 'image/png' : ext === 'webp' ? 'image/webp' : 'image/jpeg';

    // 1. Tenter d'obtenir une signature Cloudinary Direct Upload (Zéro transit RAM Node.js)
    try {
      const signResponse = await fetchWithSessionRefresh(`${baseUrl}/upload/sign`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ folder }),
      });

      if (signResponse.ok) {
        const signData = await signResponse.json();

        if (signData.mode === 'cloudinary_direct' && signData.uploadUrl) {
          const directForm = new FormData();
          directForm.append('file', {
            uri: imageInput,
            name: filename,
            type,
          } as any);
          directForm.append('api_key', signData.apiKey);
          directForm.append('timestamp', String(signData.timestamp));
          directForm.append('signature', signData.signature);
          directForm.append('folder', signData.folder);
          if (signData.transformation) {
            directForm.append('transformation', signData.transformation);
          }

          // Envoi direct au CDN Cloudinary : le serveur Node.js ne consomme aucun octet de RAM
          const cdnRes = await fetchWithTimeout(signData.uploadUrl, {
            method: 'POST',
            body: directForm,
          }, 20_000);

          if (cdnRes.ok) {
            const cdnData = await cdnRes.json();
            let secureUrl = cdnData.secure_url || cdnData.url;
            if (secureUrl && secureUrl.includes('/upload/')) {
              secureUrl = secureUrl.replace('/upload/', '/upload/f_auto,q_auto/');
            }
            return {
              success: true,
              url: secureUrl,
              provider: 'cloudinary',
            };
          }
        }
      }
    } catch (directErr) {
      console.warn('[UploadService] Repli sur upload local/proxy :', directErr);
    }

    // 2. Repli binaire local si Cloudinary non configuré ou échec direct
    const formData = new FormData();
    formData.append('file', {
      uri: imageInput,
      name: filename,
      type,
    } as any);
    formData.append('folder', folder);

    response = await fetchWithSessionRefresh(url, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
      },
      body: formData,
    });
  } else {
    // Mode Base64 rétrocompatible
    response = await fetchWithSessionRefresh(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        image: imageInput,
        folder,
      }),
    });
  }

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(errorData.message || `Échec de l'upload de l'image (code ${response.status})`);
  }

  const data = await response.json();
  return {
    success: true,
    url: data.url,
    provider: data.provider,
  };
}

/**
 * Supprimer une image distante (Cloudinary ou local)
 */
export async function deleteUploadedImage(imageUrl: string): Promise<boolean> {
  const token = getAuthToken();
  if (!token || !imageUrl) return false;

  const baseUrl = getApiBaseUrl();
  const url = `${baseUrl}/upload/image`;

  try {
    const response = await fetchWithSessionRefresh(url, {
      method: 'DELETE',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ url: imageUrl }),
    });
    return response.ok;
  } catch {
    return false;
  }
}

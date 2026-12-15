import type { CloudinaryConfig } from '../types/menu';

const MAX_FILE_SIZE_BYTES = 10 * 1024 * 1024; // 10 MB
const COMPRESS_THRESHOLD_BYTES = 1.2 * 1024 * 1024; // 1.2 MB
const MAX_UPLOAD_DIMENSION = 1600;
const SUPPORTED_IMAGE_EXT_RE = /\.(jpe?g|png|webp|gif|avif|heic|heif|bmp|svg)$/i;
const HEIC_EXT_RE = /\.(heic|heif)$/i;

export const ACCEPTED_IMAGE_FILE_TYPES =
  'image/*,.heic,.heif,.HEIC,.HEIF,.webp,.avif';

function isHeicFile(file: File): boolean {
  const type = file.type.toLowerCase();
  return (
    type === 'image/heic' ||
    type === 'image/heif' ||
    type === 'image/heic-sequence' ||
    type === 'image/heif-sequence' ||
    HEIC_EXT_RE.test(file.name)
  );
}

function isSupportedImageFile(file: File): boolean {
  if (file.type.toLowerCase().startsWith('image/')) return true;
  return SUPPORTED_IMAGE_EXT_RE.test(file.name);
}

function sanitizeCloudName(raw?: string): string {
  const trimmed = raw?.trim() ?? '';
  if (!trimmed) return '';
  // If someone pasted a Cloudinary URL by mistake, extract just the cloud name
  const urlMatch = trimmed.match(/cloudinary\.com\/(?:v1_1\/)?([^/?#\s]+)/i);
  if (urlMatch?.[1] && urlMatch[1] !== 'v1_1') {
    return urlMatch[1].trim();
  }
  return trimmed.replace(/^@+/, '').replace(/\s+/g, '');
}

export function resolveCloudinaryConfig(config?: CloudinaryConfig): CloudinaryConfig {
  const envCloud = (import.meta.env.VITE_CLOUDINARY_CLOUD_NAME as string | undefined)?.trim() ?? '';
  const envPreset =
    (import.meta.env.VITE_CLOUDINARY_UPLOAD_PRESET as string | undefined)?.trim() ?? '';
  const envFolder =
    (import.meta.env.VITE_CLOUDINARY_FOLDER as string | undefined)?.trim() ?? 'milrojas-menu';

  return {
    cloudName: sanitizeCloudName(config?.cloudName) || sanitizeCloudName(envCloud),
    uploadPreset: config?.uploadPreset?.trim() || envPreset,
    folder: config?.folder?.trim() || envFolder || 'milrojas-menu',
  };
}

export function isCloudinaryConfigured(config?: CloudinaryConfig): boolean {
  const resolved = resolveCloudinaryConfig(config);
  return Boolean(resolved.cloudName && resolved.uploadPreset);
}

/**
 * Injects automatic format (WebP/AVIF), automatic quality, and 900px max width
 * into a Cloudinary delivery URL so 150+ menu photos stay lightweight on mobile.
 */
export function optimizeCloudinaryUrl(secureUrl: string): string {
  const marker = '/image/upload/';
  if (!secureUrl.includes(marker)) return secureUrl;
  // Convert trailing .heic/.heif to .jpg so every browser & previewer renders it cleanly
  let url = secureUrl.replace(/\.(heic|heif)(\?.*)?$/i, '.jpg$2');
  if (!url.includes('/image/upload/f_auto')) {
    url = url.replace(marker, `${marker}f_auto,q_auto,w_900,c_limit/`);
  }
  return url;
}

/**
 * Resizes/compresses large photos directly in the browser before uploading to Cloudinary
 * so smartphone photos (4-10 MB) upload fast and rarely fail on slower connections.
 */
async function compressImageIfNeeded(file: File): Promise<File> {
  if (
    file.size <= COMPRESS_THRESHOLD_BYTES ||
    file.type === 'image/gif' ||
    isHeicFile(file)
  ) {
    return file;
  }

  return new Promise((resolve) => {
    const objectUrl = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(objectUrl);
      try {
        const scale = Math.min(
          1,
          MAX_UPLOAD_DIMENSION / Math.max(img.naturalWidth || 1, img.naturalHeight || 1)
        );
        const targetW = Math.max(1, Math.round(img.naturalWidth * scale));
        const targetH = Math.max(1, Math.round(img.naturalHeight * scale));

        const canvas = document.createElement('canvas');
        canvas.width = targetW;
        canvas.height = targetH;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(file);
          return;
        }
        ctx.drawImage(img, 0, 0, targetW, targetH);

        const outType = file.type === 'image/png' ? 'image/webp' : 'image/jpeg';
        canvas.toBlob(
          (blob) => {
            if (!blob || blob.size >= file.size) {
              resolve(file);
              return;
            }
            const ext = outType === 'image/webp' ? 'webp' : 'jpg';
            const cleanName = file.name.replace(/\.[^.]+$/, '') || 'imagen';
            resolve(new File([blob], `${cleanName}.${ext}`, { type: outType }));
          },
          outType,
          0.86
        );
      } catch {
        resolve(file);
      }
    };
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      resolve(file);
    };
    img.src = objectUrl;
  });
}

async function postWithSingleRetry(endpoint: string, formData: FormData): Promise<Response> {
  try {
    return await fetch(endpoint, { method: 'POST', body: formData });
  } catch (firstErr) {
    // Wait briefly and retry once in case of a brief Wi-Fi/TLS hiccup
    await new Promise((r) => setTimeout(r, 700));
    try {
      return await fetch(endpoint, { method: 'POST', body: formData });
    } catch {
      throw firstErr;
    }
  }
}

export async function uploadImageToCloudinary(
  file: File,
  config?: CloudinaryConfig
): Promise<string> {
  const resolved = resolveCloudinaryConfig(config);

  if (!resolved.cloudName || !resolved.uploadPreset) {
    throw new Error(
      'Falta configurar Cloud Name y Upload Preset en la pestaña "Textos y Ajustes".'
    );
  }

  if (!isSupportedImageFile(file)) {
    throw new Error(
      'Por favor selecciona un archivo de imagen válido (JPG, PNG, WebP o HEIC de iPhone).'
    );
  }

  if (file.size > MAX_FILE_SIZE_BYTES) {
    throw new Error('La imagen supera los 10 MB. Elige un archivo un poco más liviano.');
  }

  const preparedFile = await compressImageIfNeeded(file);

  const formData = new FormData();
  formData.append('file', preparedFile);
  formData.append('upload_preset', resolved.uploadPreset);
  if (resolved.folder) {
    formData.append('folder', resolved.folder);
  }

  const endpoint = `https://api.cloudinary.com/v1_1/${encodeURIComponent(
    resolved.cloudName
  )}/image/upload`;

  let response: Response;
  try {
    response = await postWithSingleRetry(endpoint, formData);
  } catch {
    throw new Error(
      `No se pudo conectar con Cloudinary (Cloud Name: "${resolved.cloudName}"). Verifica: 1) tu conexión a internet, 2) que el Cloud Name en "Textos y Ajustes" no tenga espacios ni errores, o 3) si un bloqueador de anuncios / antivirus está bloqueando api.cloudinary.com.`
    );
  }

  const data = (await response.json().catch(() => null)) as {
    secure_url?: string;
    error?: { message?: string };
  } | null;

  if (!response.ok || !data?.secure_url) {
    const rawMsg = data?.error?.message ?? 'No se pudo subir la imagen a Cloudinary.';
    if (rawMsg.toLowerCase().includes('preset')) {
      throw new Error(
        `Error de Upload Preset: verifica que "${resolved.uploadPreset}" exista en Cloudinary y esté en modo "Unsigned".`
      );
    }
    throw new Error(rawMsg);
  }

  return optimizeCloudinaryUrl(data.secure_url);
}

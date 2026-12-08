import { ApiError, NetworkError } from "@/api/http";
import {
  GENERIC_ERROR_MESSAGE,
  NETWORK_ERROR_MESSAGE,
} from "@/lib/error-messages";

// What the profile photo upload accepts. The backend (PATCH /users/me/img)
// takes any file type today and rejects files over Spring Boot's default
// multipart limit, so the browser checks both before anything is sent.

const PHOTO_TYPES: readonly string[] = ["image/jpeg", "image/png", "image/webp"];

/** Spring's default "1MB" counts in binary units: 1024 × 1024 bytes. */
export const PHOTO_MAX_BYTES = 1024 * 1024;

/** For the file picker's `accept`, so it offers only these types. */
export const PHOTO_ACCEPT = PHOTO_TYPES.join(",");

export const PHOTO_HINT = "JPG, PNG or WebP, up to 1 MB";

/** Why the file can't be used as a profile photo, or null when it can. */
export function validatePhoto(file: Pick<File, "type" | "size">): string | null {
  // The type comes from the file name's extension; the backend still has to
  // check the content itself.
  if (!PHOTO_TYPES.includes(file.type)) return "Choose a JPG, PNG or WebP image.";
  if (file.size === 0) return "This file is empty.";
  if (file.size > PHOTO_MAX_BYTES) {
    return `This photo is ${formatFileSize(file.size)}. The limit is 1 MB.`;
  }
  return null;
}

/** What to tell the user when uploading the chosen photo failed. */
export function getPhotoUploadError(error: unknown): string {
  // validatePhoto checks the size first; this covers a limit lowered on the server.
  if (error instanceof ApiError && error.code === "PAYLOAD_TOO_LARGE") {
    return "This photo is too big. The limit is 1 MB.";
  }
  if (error instanceof NetworkError) return NETWORK_ERROR_MESSAGE;
  return GENERIC_ERROR_MESSAGE;
}

/** What to tell the user when removing the photo failed. */
export function getPhotoRemovalError(error: unknown): string {
  return error instanceof NetworkError ? NETWORK_ERROR_MESSAGE : GENERIC_ERROR_MESSAGE;
}

export function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  const kilobytes = Math.round(bytes / 1024);
  // Just under 1 MB would otherwise round to "1024 KB".
  if (kilobytes < 1024) return `${kilobytes} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

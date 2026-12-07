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

export function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  const kilobytes = Math.round(bytes / 1024);
  // Just under 1 MB would otherwise round to "1024 KB".
  if (kilobytes < 1024) return `${kilobytes} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

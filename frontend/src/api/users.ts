import { apiRequest } from "@/api/client";
import type {
  ChangePasswordRequest,
  CurrentUserProfile,
  UpdateProfileRequest,
} from "@/types/user";

export function getCurrentUserProfile(): Promise<CurrentUserProfile> {
  return apiRequest<CurrentUserProfile>("/users/me");
}

/** Replaces the profile photo; answers with no content (204). */
export function uploadCurrentUserPhoto(file: File): Promise<void> {
  const form = new FormData();
  // The field name the backend reads (UserController.modifyUserImg).
  form.append("file", file);
  return apiRequest<void>("/users/me/img", { method: "PATCH", body: form });
}

/**
 * The photo itself. It needs the access token, so an <img src> can't load it;
 * fails with AVATAR_NOT_FOUND (404) when there is none.
 */
export function getCurrentUserPhoto(): Promise<Blob> {
  return apiRequest<Blob>("/users/me/img", { responseType: "blob" });
}

/** Removes the profile photo; also answers 204 when there is none. */
export function deleteCurrentUserPhoto(): Promise<void> {
  return apiRequest<void>("/users/me/img", { method: "DELETE" });
}

/** Saves the given fields and returns the whole updated profile. */
export function updateCurrentUserProfile(
  update: UpdateProfileRequest,
): Promise<CurrentUserProfile> {
  return apiRequest<CurrentUserProfile>("/users/me", { method: "PATCH", body: update });
}

/**
 * Answers 204. A wrong current password fails with INVALID_CREDENTIALS (401),
 * which the client doesn't mistake for an expired token. Other sessions stay
 * signed in.
 */
export function changeCurrentUserPassword(request: ChangePasswordRequest): Promise<void> {
  return apiRequest<void>("/users/me/password", { method: "PATCH", body: request });
}

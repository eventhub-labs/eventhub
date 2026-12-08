import { apiRequest } from "@/api/client";
import type { CurrentUserProfile, UpdateProfileRequest } from "@/types/user";

export function getCurrentUserProfile(): Promise<CurrentUserProfile> {
  return apiRequest<CurrentUserProfile>("/users/me");
}

/** Saves the given fields and returns the whole updated profile. */
export function updateCurrentUserProfile(
  update: UpdateProfileRequest,
): Promise<CurrentUserProfile> {
  return apiRequest<CurrentUserProfile>("/users/me", { method: "PATCH", body: update });
}

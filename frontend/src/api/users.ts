import { apiRequest } from "@/api/client";
import type { CurrentUserProfile } from "@/types/user";

export function getCurrentUserProfile(): Promise<CurrentUserProfile> {
  return apiRequest<CurrentUserProfile>("/users/me");
}

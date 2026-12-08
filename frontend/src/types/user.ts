// Shapes mirror backend user/dto/*.java. Optional backend strings arrive as null, not missing.

/** GET /users/me (FullProfileInfoResponseDTO). */
export interface CurrentUserProfile {
  username: string;
  email: string;
  name: string | null;
  surname: string | null;
  imgUrl: string | null;
  phone: string | null;
  aboutMe: string | null;
  /**
   * When the account was created: ISO date-time in UTC, e.g.
   * "2026-12-08T19:28:01.738927Z". Snake case, unlike the other fields (the
   * DTO renames it). Null for accounts created before the backend recorded it.
   */
  created_at: string | null;
}

/**
 * PATCH /users/me (ModifyProfileRequestDTO). Fields left out stay unchanged;
 * "" clears name, surname and aboutMe. Phone can't be cleared ("" is
 * rejected). imgUrl is left out: the photo has its own endpoints.
 */
export interface UpdateProfileRequest {
  email?: string;
  username?: string;
  name?: string;
  surname?: string;
  phone?: string;
  aboutMe?: string;
}

/** PATCH /users/me/password (ModifyPasswordRequestDTO). */
export interface ChangePasswordRequest {
  currentPassword: string;
  newPassword: string;
}

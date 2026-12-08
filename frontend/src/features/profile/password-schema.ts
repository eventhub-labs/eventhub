import { z } from "zod";

import { PASSWORD_MIN_LENGTH } from "@/features/register/register-schema";

// Mirrors backend ModifyPasswordRequestDTO. The current password is only
// checked for presence, like on login: the backend decides whether it's right.
// Passwords are never trimmed; a space can be part of one.
export const passwordSchema = z
  .object({
    currentPassword: z.string().min(1, "Current password is required"),
    newPassword: z
      .string()
      .min(1, "New password is required")
      .min(PASSWORD_MIN_LENGTH, `New password must be at least ${PASSWORD_MIN_LENGTH} characters`)
      .max(255, "New password must be at most 255 characters"),
  })
  .refine((data) => data.newPassword !== data.currentPassword, {
    message: "Your new password must be different from the current one.",
    path: ["newPassword"],
  });

export type PasswordFormValues = z.input<typeof passwordSchema>;

import { z } from "zod";

// Mirrors backend LoginRequestDTO. Password has no length rule on purpose:
// login should only check it's present and let the backend decide if it's right.
export const loginSchema = z.object({
  email: z
    .string()
    .trim()
    .min(1, "Email is required")
    .max(255, "Email must be at most 255 characters")
    .pipe(z.email("Enter a valid email address")),
  password: z.string().min(1, "Password is required"),
});

export type LoginFormValues = z.input<typeof loginSchema>;

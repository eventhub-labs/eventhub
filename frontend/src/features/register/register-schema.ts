import { z } from "zod";

// Limits mirror backend RegisterRequestDTO so users see errors before the request is sent.
export const PASSWORD_MIN_LENGTH = 8;

export const registerSchema = z
  .object({
    email: z
      .string()
      .trim()
      .min(1, "Email is required")
      .max(255, "Email must be at most 255 characters")
      .pipe(z.email("Enter a valid email address")),
    username: z
      .string()
      .trim()
      .min(1, "Username is required")
      .min(3, "Username must be at least 3 characters")
      .max(100, "Username must be at most 100 characters"),
    name: z.string().trim().max(100, "Name must be at most 100 characters"),
    surname: z.string().trim().max(100, "Surname must be at most 100 characters"),
    password: z
      .string()
      .min(1, "Password is required")
      .min(PASSWORD_MIN_LENGTH, `Password must be at least ${PASSWORD_MIN_LENGTH} characters`)
      .max(255, "Password must be at most 255 characters"),
    confirmPassword: z.string().min(1, "Please confirm your password"),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Passwords do not match",
    path: ["confirmPassword"],
  });

export type RegisterFormValues = z.input<typeof registerSchema>;
/** Values after parsing (trimmed); what handleSubmit receives. */
export type RegisterFormOutput = z.output<typeof registerSchema>;

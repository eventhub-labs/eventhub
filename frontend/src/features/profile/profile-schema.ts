import { z } from "zod";

import { toPhoneValue } from "@/lib/phone-format";

// Limits mirror backend ModifyProfileRequestDTO so users see errors before the
// request is sent. Email is required although the backend would accept "":
// that would leave an account nobody can log in to.
export const ABOUT_MAX_LENGTH = 1000;
const PHONE_PATTERN = /^\+[1-9]\d{7,14}$/;

export const profileSchema = z.object({
  name: z.string().trim().max(100, "First name must be at most 100 characters"),
  surname: z.string().trim().max(100, "Surname must be at most 100 characters"),
  username: z
    .string()
    .trim()
    .min(1, "Username is required")
    .min(3, "Username must be at least 3 characters")
    .max(100, "Username must be at most 100 characters"),
  email: z
    .string()
    .trim()
    .min(1, "Email is required")
    .max(255, "Email must be at most 255 characters")
    .pipe(z.email("Enter a valid email address")),
  // Shown grouped ("+48 512 345 678"), sent as "+48512345678".
  phone: z
    .string()
    .transform(toPhoneValue)
    .refine(
      (phone) => phone === "" || PHONE_PATTERN.test(phone),
      "Enter the whole number with its country code, e.g. +48 512 345 678",
    ),
  aboutMe: z
    .string()
    .trim()
    .max(ABOUT_MAX_LENGTH, `About you must be at most ${ABOUT_MAX_LENGTH} characters`),
});

export type ProfileFormValues = z.input<typeof profileSchema>;
/** Values after parsing (trimmed); what handleSubmit receives. */
export type ProfileFormOutput = z.output<typeof profileSchema>;

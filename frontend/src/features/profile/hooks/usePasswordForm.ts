import { zodResolver } from "@hookform/resolvers/zod";
import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";

import { changeCurrentUserPassword } from "@/api/users";
import { getPasswordServerErrors } from "@/features/profile/password-mappers";
import {
  passwordSchema,
  type PasswordFormValues,
} from "@/features/profile/password-schema";

const defaultValues: PasswordFormValues = { currentPassword: "", newPassword: "" };

export function usePasswordForm() {
  const [wasUpdated, setUpdated] = useState(false);
  const form = useForm({
    resolver: zodResolver(passwordSchema),
    defaultValues,
    // Don't nag while the user is still typing a field for the first time.
    mode: "onTouched",
  });
  const {
    reset,
    formState: { isDirty, isSubmitSuccessful },
  } = form;

  // Both fields are emptied after a change. In an effect, not in onSubmit:
  // handleSubmit updates the submit state after the handler returns (React
  // Hook Form docs, `reset`).
  useEffect(() => {
    if (isSubmitSuccessful) reset();
  }, [isSubmitSuccessful, reset]);

  const onSubmit = form.handleSubmit(async (values) => {
    try {
      await changeCurrentUserPassword(values);
      setUpdated(true);
    } catch (error) {
      setUpdated(false);
      const serverErrors = getPasswordServerErrors(error);
      if (serverErrors.kind === "fields") {
        serverErrors.errors.forEach(([field, message], index) => {
          form.setError(field, { type: "server", message }, { shouldFocus: index === 0 });
        });
      } else {
        form.setError("root.server", { type: "server", message: serverErrors.message });
      }
    }
  });

  // Hidden again as soon as the user types something.
  const statusMessage = wasUpdated && !isDirty ? "Password updated." : "";

  return { form, onSubmit, statusMessage };
}

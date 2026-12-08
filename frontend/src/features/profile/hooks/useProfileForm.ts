import { zodResolver } from "@hookform/resolvers/zod";
import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";

import { updateCurrentUserProfile } from "@/api/users";
import {
  getProfileServerErrors,
  toProfileFormValues,
  toProfileUpdate,
  toSessionUser,
} from "@/features/profile/profile-mappers";
import { profileSchema } from "@/features/profile/profile-schema";
import { updateSessionUser } from "@/lib/session-store";
import type { SessionUser } from "@/types/auth";
import type { CurrentUserProfile } from "@/types/user";

const SAVE_MESSAGES = {
  saved: "Changes saved.",
  unchanged: "No changes to save.",
} as const;

/**
 * The personal information form. `profile` is null while it loads or when it
 * failed; the card disables the form then, and the session fills the fields.
 */
export function useProfileForm(profile: CurrentUserProfile | null, user: SessionUser) {
  // What the server holds: the loaded profile, then each save's response.
  const [saved, setSaved] = useState(profile);
  const [lastSave, setLastSave] = useState<keyof typeof SAVE_MESSAGES | null>(null);
  const form = useForm({
    resolver: zodResolver(profileSchema),
    defaultValues: toProfileFormValues(profile, user),
    // Don't nag while the user is still typing a field for the first time.
    mode: "onTouched",
  });
  const {
    reset,
    formState: { isDirty, isSubmitSuccessful },
  } = form;

  // The saved values become the form's new starting point, so Cancel returns
  // to them and isDirty is false again. In an effect, not in onSubmit:
  // handleSubmit updates the submit state after the handler returns (React
  // Hook Form docs, `reset`).
  useEffect(() => {
    if (isSubmitSuccessful) reset(toProfileFormValues(saved, user));
  }, [isSubmitSuccessful, saved, user, reset]);

  const onSubmit = form.handleSubmit(async (values) => {
    // The form is disabled until the profile is loaded; this only narrows the type.
    if (!saved) return;

    const update = toProfileUpdate(values, saved);
    if (update.kind === "field-error") {
      setLastSave(null);
      form.setError(
        update.field,
        { type: "validate", message: update.message },
        { shouldFocus: true },
      );
      return;
    }
    if (update.kind === "unchanged") {
      setLastSave("unchanged");
      return;
    }

    try {
      const updated = await updateCurrentUserProfile(update.request);
      setSaved(updated);
      setLastSave("saved");
      // The header and top bar read the session.
      updateSessionUser(toSessionUser(updated));
    } catch (error) {
      setLastSave(null);
      const serverErrors = getProfileServerErrors(error);
      if (serverErrors.kind === "fields") {
        serverErrors.errors.forEach(([field, message], index) => {
          form.setError(field, { type: "server", message }, { shouldFocus: index === 0 });
        });
      } else {
        form.setError("root.server", { type: "server", message: serverErrors.message });
      }
    }
  });

  function onCancel() {
    setLastSave(null);
    // Without values: back to the last saved ones (see the effect above).
    reset();
  }

  // Hidden again as soon as the user edits something.
  const saveMessage = lastSave && !isDirty ? SAVE_MESSAGES[lastSave] : "";

  return { form, onSubmit, onCancel, saveMessage };
}

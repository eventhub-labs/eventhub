import { useEffect, useState } from "react";

import { getCurrentUserProfile, uploadCurrentUserPhoto } from "@/api/users";
import { getPhotoUploadError, validatePhoto } from "@/features/profile/photo-file";
import { toSessionUser } from "@/features/profile/profile-mappers";
import { updateSessionUser } from "@/lib/session-store";
import { setUserPhoto } from "@/lib/user-photo-store";

type PhotoDialogStep = "photo" | "remove";

interface ChosenPhoto {
  file: File;
  /** Object URL of the file, for the preview. */
  previewUrl: string;
}

/**
 * State of the profile photo dialog: which step shows, the chosen file and its
 * preview, the error for a file that can't be used, and the upload. Everything
 * resets when the dialog closes.
 */
export function useProfilePhotoDialog(onOpenChange: (open: boolean) => void) {
  const [step, setStep] = useState<PhotoDialogStep>("photo");
  const [chosen, setChosen] = useState<ChosenPhoto | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isSaving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  // Focus goes back to "Remove photo" after cancelling the confirmation.
  const [returnedFromRemove, setReturnedFromRemove] = useState(false);

  // An object URL holds the file in memory until it's revoked: free it once
  // the preview is replaced, cleared, or the page goes away.
  useEffect(() => {
    if (!chosen) return;
    const { previewUrl } = chosen;
    return () => URL.revokeObjectURL(previewUrl);
  }, [chosen]);

  const choose = (file: File) => {
    if (isSaving) return;
    const problem = validatePhoto(file);
    setError(problem);
    setSaveError(null);
    // A rejected file also drops the previous choice, so Save can't upload
    // something other than what the user just picked.
    setChosen(problem ? null : { file, previewUrl: URL.createObjectURL(file) });
  };

  const reset = () => {
    setStep("photo");
    setChosen(null);
    setError(null);
    setSaveError(null);
    setReturnedFromRemove(false);
  };

  const close = () => {
    // Kept open while uploading, so its result or error is always seen.
    if (isSaving) return;
    reset();
    onOpenChange(false);
  };

  const save = async () => {
    if (!chosen || isSaving) return;
    const { file } = chosen;
    setSaving(true);
    setSaveError(null);
    try {
      await uploadCurrentUserPhoto(file);
    } catch (uploadError) {
      // The chosen file stays, so Save can be pressed again.
      setSaveError(getPhotoUploadError(uploadError));
      setSaving(false);
      return;
    }
    try {
      // The upload answers 204; the photo's new file name (imgUrl) is in the profile.
      const profile = await getCurrentUserProfile();
      // Before the session update, so the avatars find the photo already there
      // and don't download the file the user just picked.
      if (profile.imgUrl) setUserPhoto(profile.imgUrl, file);
      updateSessionUser(toSessionUser(profile));
    } catch {
      // The photo is saved; the avatars show it after the next page load.
    }
    setSaving(false);
    reset();
    onOpenChange(false);
  };

  const askRemove = () => setStep("remove");

  const cancelRemove = () => {
    setStep("photo");
    setReturnedFromRemove(true);
  };

  // Escape and the scrim: on the confirmation they go back, like its Cancel.
  const handleOpenChange = (open: boolean) => {
    if (open) onOpenChange(true);
    else if (isSaving) return;
    else if (step === "remove") cancelRemove();
    else close();
  };

  return {
    step,
    chosen,
    error,
    isSaving,
    saveError,
    returnedFromRemove,
    choose,
    save,
    close,
    askRemove,
    cancelRemove,
    handleOpenChange,
  };
}

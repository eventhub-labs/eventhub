import { useEffect, useState } from "react";

import {
  deleteCurrentUserPhoto,
  getCurrentUserProfile,
  uploadCurrentUserPhoto,
} from "@/api/users";
import {
  getPhotoRemovalError,
  getPhotoUploadError,
  validatePhoto,
} from "@/features/profile/photo-file";
import { toSessionUser } from "@/features/profile/profile-mappers";
import { updateSessionUser } from "@/lib/session-store";
import { clearUserPhoto, setUserPhoto } from "@/lib/user-photo-store";
import type { SessionUser } from "@/types/auth";

type PhotoDialogStep = "photo" | "remove";

interface ChosenPhoto {
  file: File;
  /** Object URL of the file, for the preview. */
  previewUrl: string;
}

/**
 * State of the profile photo dialog: which step shows, the chosen file and its
 * preview, the error for a file that can't be used, the upload and the
 * removal. Everything resets when the dialog closes.
 */
export function useProfilePhotoDialog(
  user: SessionUser,
  onOpenChange: (open: boolean) => void,
) {
  const [step, setStep] = useState<PhotoDialogStep>("photo");
  const [chosen, setChosen] = useState<ChosenPhoto | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isSaving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [isRemoving, setRemoving] = useState(false);
  const [removeError, setRemoveError] = useState<string | null>(null);
  // Kept open while a request runs, so its result or error is always seen.
  const isBusy = isSaving || isRemoving;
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
    setRemoveError(null);
    setReturnedFromRemove(false);
  };

  const close = () => {
    if (isBusy) return;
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
    if (isRemoving) return;
    setStep("photo");
    setRemoveError(null);
    setReturnedFromRemove(true);
  };

  const remove = async () => {
    if (isRemoving) return;
    setRemoving(true);
    setRemoveError(null);
    try {
      await deleteCurrentUserPhoto();
    } catch (removalError) {
      // The confirmation stays, so Remove can be pressed again.
      setRemoveError(getPhotoRemovalError(removalError));
      setRemoving(false);
      return;
    }
    // Nothing to read back: without a photo, imgUrl is null.
    clearUserPhoto();
    updateSessionUser({ ...user, imgUrl: null });
    setRemoving(false);
    reset();
    onOpenChange(false);
  };

  // Escape and the scrim: on the confirmation they go back, like its Cancel.
  const handleOpenChange = (open: boolean) => {
    if (open) onOpenChange(true);
    else if (isBusy) return;
    else if (step === "remove") cancelRemove();
    else close();
  };

  return {
    step,
    chosen,
    error,
    isSaving,
    saveError,
    isRemoving,
    removeError,
    returnedFromRemove,
    choose,
    save,
    close,
    askRemove,
    cancelRemove,
    remove,
    handleOpenChange,
  };
}

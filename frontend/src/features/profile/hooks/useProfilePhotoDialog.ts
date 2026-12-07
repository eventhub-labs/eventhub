import { useEffect, useState } from "react";

import { validatePhoto } from "@/features/profile/photo-file";

type PhotoDialogStep = "photo" | "remove";

interface ChosenPhoto {
  file: File;
  /** Object URL of the file, for the preview. */
  previewUrl: string;
}

/**
 * State of the profile photo dialog: which step shows, the chosen file and its
 * preview, and the error for a file that can't be used. Everything resets when
 * the dialog closes.
 */
export function useProfilePhotoDialog(onOpenChange: (open: boolean) => void) {
  const [step, setStep] = useState<PhotoDialogStep>("photo");
  const [chosen, setChosen] = useState<ChosenPhoto | null>(null);
  const [error, setError] = useState<string | null>(null);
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
    const problem = validatePhoto(file);
    setError(problem);
    // A rejected file also drops the previous choice, so Save can't upload
    // something other than what the user just picked.
    setChosen(problem ? null : { file, previewUrl: URL.createObjectURL(file) });
  };

  const close = () => {
    setStep("photo");
    setChosen(null);
    setError(null);
    setReturnedFromRemove(false);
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
    else if (step === "remove") cancelRemove();
    else close();
  };

  return {
    step,
    chosen,
    error,
    returnedFromRemove,
    choose,
    close,
    askRemove,
    cancelRemove,
    handleOpenChange,
  };
}

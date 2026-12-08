import { Cancel01Icon, Delete02Icon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { useId } from "react";

import { FormError } from "@/components/FormError";
import { ModalDialog } from "@/components/ModalDialog";
import { GlassButton } from "@/components/ui/glass-button";
import { PhotoDropzone } from "@/features/profile/components/PhotoDropzone";
import { ProfileAvatar } from "@/features/profile/components/ProfileAvatar";
import { RemovePhotoConfirm } from "@/features/profile/components/RemovePhotoConfirm";
import { useProfilePhotoDialog } from "@/features/profile/hooks/useProfilePhotoDialog";
import { formatFileSize } from "@/features/profile/photo-file";
import { useUserPhoto } from "@/hooks/useUserPhoto";
import type { SessionUser } from "@/types/auth";

interface ProfilePhotoDialogProps {
  user: SessionUser;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

// Save uploads the chosen photo (PATCH /users/me/img); Remove photo asks first,
// then deletes it (DELETE /users/me/img).
export function ProfilePhotoDialog({ user, open, onOpenChange }: ProfilePhotoDialogProps) {
  const dialog = useProfilePhotoDialog(user, onOpenChange);
  const currentPhoto = useUserPhoto(user.imgUrl);
  const photoTitleId = useId();
  const photoDescriptionId = useId();
  const removeTitleId = useId();
  const removeDescriptionId = useId();
  const isRemoving = dialog.step === "remove";

  return (
    <ModalDialog
      open={open}
      onOpenChange={dialog.handleOpenChange}
      labelledBy={isRemoving ? removeTitleId : photoTitleId}
      describedBy={isRemoving ? removeDescriptionId : photoDescriptionId}
      className={isRemoving ? "max-w-sm" : "max-w-lg"}
    >
      {isRemoving ? (
        <RemovePhotoConfirm
          user={user}
          photoUrl={currentPhoto}
          titleId={removeTitleId}
          descriptionId={removeDescriptionId}
          isRemoving={dialog.isRemoving}
          error={dialog.removeError}
          onCancel={dialog.cancelRemove}
          onRemove={() => void dialog.remove()}
        />
      ) : (
        <div className="flex flex-col gap-5">
          <div className="pr-12">
            <h2 id={photoTitleId} className="text-2xl font-semibold">
              Profile photo
            </h2>
            <p id={photoDescriptionId} className="mt-1 text-sm text-white/70">
              {user.imgUrl
                ? "Upload a new photo or remove the current one."
                : "Upload a new photo."}
            </p>
          </div>

          <div className="flex items-center gap-4">
            <ProfileAvatar
              user={user}
              imageUrl={dialog.chosen?.previewUrl ?? currentPhoto}
              size="md"
            />
            {/* Announced when a file is chosen, so screen reader users hear it worked. */}
            <div aria-live="polite" className="min-w-0">
              {dialog.chosen ? (
                <>
                  <p className="font-semibold">New photo</p>
                  <p className="truncate text-sm text-white/70">
                    {dialog.chosen.file.name} · {formatFileSize(dialog.chosen.file.size)}
                  </p>
                </>
              ) : (
                <>
                  <p className="font-semibold">Current photo</p>
                  <p className="text-sm text-white/70">
                    Shown on your profile, in invitations and next to your messages.
                  </p>
                </>
              )}
            </div>
          </div>

          <PhotoDropzone
            onFile={dialog.choose}
            error={dialog.error}
            disabled={dialog.isSaving}
          />

          <FormError message={dialog.saveError ?? undefined} />

          <div className="flex flex-wrap items-center gap-3">
            {user.imgUrl && (
              <button
                type="button"
                onClick={dialog.askRemove}
                // Back from the confirmation, focus returns here.
                autoFocus={dialog.returnedFromRemove}
                className="flex items-center gap-2 rounded-full px-3 py-2 text-sm font-semibold text-rose-300 outline-none transition-colors hover:bg-rose-400/10 focus-visible:ring-2 focus-visible:ring-white/70"
              >
                <HugeiconsIcon icon={Delete02Icon} size={18} aria-hidden />
                Remove photo
              </button>
            )}
            <div className="ml-auto flex gap-3">
              <GlassButton
                variant="capsule"
                size="md"
                onClick={dialog.close}
                disabled={dialog.isSaving}
                className="focus-visible:ring-2 focus-visible:ring-white/70"
              >
                Cancel
              </GlassButton>
              <GlassButton
                variant="solid"
                size="md"
                onClick={() => void dialog.save()}
                disabled={!dialog.chosen || dialog.isSaving}
              >
                {dialog.isSaving ? "Saving…" : "Save"}
              </GlassButton>
            </div>
          </div>

          {/* Last in the markup, so opening the dialog focuses "Browse files", not this. */}
          <GlassButton
            size="sm"
            aria-label="Close"
            onClick={dialog.close}
            disabled={dialog.isSaving}
            className="absolute top-0 right-0 focus-visible:ring-2 focus-visible:ring-white/70"
          >
            <HugeiconsIcon icon={Cancel01Icon} size={18} aria-hidden />
          </GlassButton>
        </div>
      )}
    </ModalDialog>
  );
}

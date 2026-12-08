import { FormError } from "@/components/FormError";
import { GlassButton } from "@/components/ui/glass-button";
import { ProfileAvatar } from "@/features/profile/components/ProfileAvatar";
import type { SessionUser } from "@/types/auth";

interface RemovePhotoConfirmProps {
  user: SessionUser;
  /** The current photo, once loaded; initials until then. */
  photoUrl: string | null;
  titleId: string;
  descriptionId: string;
  isRemoving: boolean;
  /** Why the last attempt failed; the step stays open to try again. */
  error: string | null;
  onCancel: () => void;
  onRemove: () => void;
}

export function RemovePhotoConfirm({
  user,
  photoUrl,
  titleId,
  descriptionId,
  isRemoving,
  error,
  onCancel,
  onRemove,
}: RemovePhotoConfirmProps) {
  return (
    <div className="flex flex-col items-center gap-3 text-center">
      <ProfileAvatar user={user} imageUrl={photoUrl} size="md" />
      <h2 id={titleId} className="mt-1 text-xl font-semibold">
        Remove profile photo?
      </h2>
      <p id={descriptionId} className="text-sm text-white/70">
        Your initials will be shown instead. You can upload a new photo at any time.
      </p>
      <FormError message={error ?? undefined} />
      <div className="mt-3 grid w-full grid-cols-2 gap-3">
        {/* The safe choice takes focus, so Enter doesn't remove by accident. */}
        <GlassButton
          variant="capsule"
          size="md"
          autoFocus
          onClick={onCancel}
          disabled={isRemoving}
          className="focus-visible:ring-2 focus-visible:ring-white/70"
        >
          Cancel
        </GlassButton>
        <GlassButton variant="danger" size="md" onClick={onRemove} disabled={isRemoving}>
          {isRemoving ? "Removing…" : "Remove"}
        </GlassButton>
      </div>
    </div>
  );
}

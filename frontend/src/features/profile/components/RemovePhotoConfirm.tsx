import { GlassButton } from "@/components/ui/glass-button";
import { ProfileAvatar } from "@/features/profile/components/ProfileAvatar";
import type { SessionUser } from "@/types/auth";

interface RemovePhotoConfirmProps {
  user: SessionUser;
  titleId: string;
  descriptionId: string;
  onCancel: () => void;
  onRemove: () => void;
}

export function RemovePhotoConfirm({
  user,
  titleId,
  descriptionId,
  onCancel,
  onRemove,
}: RemovePhotoConfirmProps) {
  return (
    <div className="flex flex-col items-center gap-3 text-center">
      {/* Initials until the current photo can be loaded (it needs an authenticated request). */}
      <ProfileAvatar user={user} size="md" />
      <h2 id={titleId} className="mt-1 text-xl font-semibold">
        Remove profile photo?
      </h2>
      <p id={descriptionId} className="text-sm text-white/70">
        Your initials will be shown instead. You can upload a new photo at any time.
      </p>
      <div className="mt-3 grid w-full grid-cols-2 gap-3">
        {/* The safe choice takes focus, so Enter doesn't remove by accident. */}
        <GlassButton
          variant="capsule"
          size="md"
          autoFocus
          onClick={onCancel}
          className="focus-visible:ring-2 focus-visible:ring-white/70"
        >
          Cancel
        </GlassButton>
        {/* Removing comes with the wiring task; the backend has no endpoint for it yet. */}
        <GlassButton variant="danger" size="md" onClick={onRemove}>
          Remove
        </GlassButton>
      </div>
    </div>
  );
}

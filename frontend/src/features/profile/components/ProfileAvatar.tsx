import { getInitials } from "@/features/dashboard/user-initials";
import { cn } from "@/lib/utils";
import type { SessionUser } from "@/types/auth";

const sizeClasses = {
  /** 96 px: the profile header. */
  lg: "size-24 text-3xl",
  /** 80 px: the photo dialog. */
  md: "size-20 text-2xl",
} as const;

interface ProfileAvatarProps {
  user: Pick<SessionUser, "name" | "surname" | "username">;
  /** Shown instead of the initials, e.g. a photo just chosen. */
  imageUrl?: string | null;
  size?: keyof typeof sizeClasses;
  className?: string;
}

// Decorative: the text next to it always says whose photo it is.
export function ProfileAvatar({
  user,
  imageUrl,
  size = "lg",
  className,
}: ProfileAvatarProps) {
  return (
    <span
      aria-hidden
      className={cn(
        "flex shrink-0 items-center justify-center overflow-hidden rounded-full bg-indigo-500 font-semibold text-white shadow-[inset_0_1px_1px_rgb(255_255_255/0.4)] ring-4 ring-indigo-300/30",
        sizeClasses[size],
        className,
      )}
    >
      {imageUrl ? (
        // Centre-cropped into the circle; there's no crop tool.
        <img src={imageUrl} alt="" className="size-full object-cover" />
      ) : (
        getInitials(user)
      )}
    </span>
  );
}

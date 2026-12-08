import { useState } from "react";

import { getInitials } from "@/features/dashboard/user-initials";
import { cn } from "@/lib/utils";
import type { SessionUser } from "@/types/auth";

const sizeClasses = {
  /** 96 px: the profile header. */
  lg: "size-24 text-3xl ring-4",
  /** 80 px: the photo dialog. */
  md: "size-20 text-2xl ring-4",
  /** 40 px: the top bar, where a ring would crowd the other controls. */
  sm: "size-10 text-sm",
} as const;

interface ProfileAvatarProps {
  user: Pick<SessionUser, "name" | "surname" | "username">;
  /** Shown instead of the initials: the user's photo, or one just chosen. */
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
  // A file the browser can't show as an image falls back to the initials
  // instead of a broken-image icon (the backend accepts any file type).
  const [brokenUrl, setBrokenUrl] = useState<string | null>(null);
  const showImage = imageUrl && imageUrl !== brokenUrl;

  return (
    <span
      aria-hidden
      className={cn(
        "flex shrink-0 items-center justify-center overflow-hidden rounded-full bg-indigo-500 font-semibold text-white shadow-[inset_0_1px_1px_rgb(255_255_255/0.4)] ring-indigo-300/30",
        sizeClasses[size],
        className,
      )}
    >
      {showImage ? (
        // Centre-cropped into the circle; there's no crop tool.
        <img
          src={imageUrl}
          alt=""
          onError={() => setBrokenUrl(imageUrl)}
          className="size-full object-cover"
        />
      ) : (
        getInitials(user)
      )}
    </span>
  );
}

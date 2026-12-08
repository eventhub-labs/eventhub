import { Upload04Icon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { useEffect, useId, useRef, useState, type DragEvent } from "react";

import { GlassButton } from "@/components/ui/glass-button";
import { PHOTO_ACCEPT, PHOTO_HINT } from "@/features/profile/photo-file";
import { cn } from "@/lib/utils";

interface PhotoDropzoneProps {
  onFile: (file: File) => void;
  error: string | null;
  /** While the chosen photo uploads: no browsing, drops are ignored. */
  disabled?: boolean;
}

// Drop target plus "Browse files" for keyboard and touch users, who can't drag.
export function PhotoDropzone({ onFile, error, disabled = false }: PhotoDropzoneProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [isDragging, setIsDragging] = useState(false);
  const hintId = useId();
  const errorId = useId();

  // A file dropped next to the zone would make the browser open it in place
  // of the app. While the zone is shown, such drops are ignored.
  useEffect(() => {
    const ignore = (event: globalThis.DragEvent) => event.preventDefault();
    window.addEventListener("dragover", ignore);
    window.addEventListener("drop", ignore);
    return () => {
      window.removeEventListener("dragover", ignore);
      window.removeEventListener("drop", ignore);
    };
  }, []);

  // Several files at once: the first one is used.
  const pick = (files: FileList | null) => {
    const file = files?.[0];
    if (file) onFile(file);
  };

  const handleDragLeave = (event: DragEvent<HTMLDivElement>) => {
    // Moving onto a child also fires dragleave; only leaving the zone counts.
    if (event.relatedTarget instanceof Node && event.currentTarget.contains(event.relatedTarget)) {
      return;
    }
    setIsDragging(false);
  };

  const handleDrop = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setIsDragging(false);
    if (!disabled) pick(event.dataTransfer.files);
  };

  return (
    <div className="flex flex-col gap-2">
      <div
        onDragEnter={(event) => {
          event.preventDefault();
          if (!disabled) setIsDragging(true);
        }}
        // Without preventDefault here the browser doesn't allow a drop.
        onDragOver={(event) => event.preventDefault()}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        className={cn(
          "flex flex-col items-center gap-3 rounded-3xl border border-dashed border-white/25 px-6 py-8 text-center transition-colors",
          isDragging && "border-white/60 bg-white/10",
        )}
      >
        <span
          aria-hidden
          className="flex size-12 items-center justify-center rounded-2xl bg-white/15 shadow-[inset_0_1px_0_rgb(255_255_255/0.2)]"
        >
          <HugeiconsIcon icon={Upload04Icon} size={22} />
        </span>
        <p className="font-semibold">Drag a photo here</p>
        <GlassButton
          variant="capsule"
          size="sm"
          onClick={() => inputRef.current?.click()}
          disabled={disabled}
          aria-describedby={error ? `${hintId} ${errorId}` : hintId}
          className="focus-visible:ring-2 focus-visible:ring-white/70"
        >
          Browse files
        </GlassButton>
        <p id={hintId} className="text-xs text-white/60">
          {PHOTO_HINT}
        </p>
        {/* Hidden: "Browse files" opens it. */}
        <input
          ref={inputRef}
          type="file"
          accept={PHOTO_ACCEPT}
          hidden
          onChange={(event) => {
            pick(event.target.files);
            // Lets the same file be chosen again after it was rejected or replaced.
            event.target.value = "";
          }}
        />
      </div>
      {error && (
        <p id={errorId} role="alert" className="text-sm font-medium text-rose-300">
          {error}
        </p>
      )}
    </div>
  );
}

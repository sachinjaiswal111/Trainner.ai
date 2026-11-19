import { useEffect, useRef, useState } from "react";
import { PROFILE_PHOTO_MAX_MB, PROFILE_PHOTO_MIME_TYPES } from "@trainerr/types";
import { Button, IconAlert, IconCamera, IconUser, cn } from "@trainerr/ui";
import { PhotoCropDialog } from "./PhotoCropDialog";

interface ProfilePhotoFieldProps {
  // Saved photo (signed link) - shown until a new one is cropped.
  savedUrl: string | null;
  // Cropped but not saved yet - wins over savedUrl.
  pendingUrl: string | null;
  onCropped: (blob: Blob) => void;
  onDiscard: () => void;
  disabled?: boolean;
}

function validPhotoFile(file: File): string | null {
  if (!(PROFILE_PHOTO_MIME_TYPES as readonly string[]).includes(file.type)) return "Please choose a JPG, PNG or WebP image.";
  if (file.size > PROFILE_PHOTO_MAX_MB * 1024 * 1024) return `That image is larger than ${PROFILE_PHOTO_MAX_MB} MB.`;
  return null;
}

// Avatar + "Upload / Change photo": pick a file -> crop window -> cropped blob goes to the
// parent (saved with the section). Knows nothing about the API.
export function ProfilePhotoField({ savedUrl, pendingUrl, onCropped, onDiscard, disabled }: ProfilePhotoFieldProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [cropSrc, setCropSrc] = useState<string | null>(null);
  const [error, setError] = useState<string>();

  // The picked original lives only while the crop window is open.
  useEffect(() => {
    return () => {
      if (cropSrc) URL.revokeObjectURL(cropSrc);
    };
  }, [cropSrc]);

  const onPick = (file: File) => {
    const problem = validPhotoFile(file);
    setError(problem ?? undefined);
    if (!problem) setCropSrc(URL.createObjectURL(file));
  };

  const shown = pendingUrl ?? savedUrl;

  return (
    <div className="flex items-center gap-4">
      <span
        className={cn(
          "flex size-[72px] shrink-0 items-center justify-center overflow-hidden rounded-2xl bg-brand-soft text-brand sm:size-20",
          pendingUrl && "ring-2 ring-brand ring-offset-2",
        )}
      >
        {shown ? <img src={shown} alt="Your profile photo" className="size-full object-cover" /> : <IconUser className="size-8" />}
      </span>

      <div className="min-w-0">
        <p className="text-sm font-medium text-ink">Profile photo</p>
        <p className="text-xs text-ink-soft">
          {pendingUrl ? "New photo - click Save to keep it." : "A clear, friendly headshot. Needed before your profile goes live."}
        </p>
        <div className="mt-2 flex flex-wrap items-center gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={disabled}
            onClick={() => inputRef.current?.click()}
            className="h-8 rounded-lg border-outline/70 bg-white px-3 text-xs font-semibold text-brand shadow-none hover:border-brand/60 hover:bg-white"
          >
            <IconCamera /> {shown ? "Change photo" : "Upload photo"}
          </Button>
          {pendingUrl && (
            <Button type="button" variant="ghost" size="sm" disabled={disabled} onClick={onDiscard} className="h-8 text-xs text-ink-soft">
              Undo
            </Button>
          )}
        </div>
        {error && (
          <p role="alert" className="mt-1.5 flex items-center gap-1 text-xs text-destructive">
            <IconAlert className="size-3.5 shrink-0" /> {error}
          </p>
        )}
        <input
          ref={inputRef}
          type="file"
          accept={PROFILE_PHOTO_MIME_TYPES.join(",")}
          className="hidden"
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) onPick(file);
            e.target.value = ""; // picking the same file again still fires
          }}
        />
      </div>

      <PhotoCropDialog
        src={cropSrc}
        onClose={() => setCropSrc(null)}
        onCropped={(blob) => {
          onCropped(blob);
          setCropSrc(null);
        }}
      />
    </div>
  );
}

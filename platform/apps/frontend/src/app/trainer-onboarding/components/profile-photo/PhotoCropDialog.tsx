import { useEffect, useRef, useState } from "react";
import Cropper, { type Area } from "react-easy-crop";
import { PROFILE_PHOTO_OUTPUT_PX } from "@trainerr/types";
import { Button, IconClose, IconLoader, IconZoomIn, IconZoomOut, toast } from "@trainerr/ui";
import { cropImageToBlob } from "@/lib/image-crop";
import { BTN_PRIMARY, BTN_SECONDARY } from "../onboarding.styles";

const MIN_ZOOM = 1;
const MAX_ZOOM = 3;

interface PhotoCropDialogProps {
  // Object URL of the picked image; null = closed.
  src: string | null;
  onClose: () => void;
  onCropped: (blob: Blob) => void;
}

// Modal crop window: drag + zoom inside a ROUND frame = exactly what colleges see on the
// profile, with small live previews at the sizes the photo is shown. Native <dialog>
// gives focus trapping + Esc for free.
export function PhotoCropDialog({ src, onClose, onCropped }: PhotoCropDialogProps) {
  const ref = useRef<HTMLDialogElement>(null);
  const [crop, setCrop] = useState({ x: 0, y: 0 });
  const [zoom, setZoom] = useState(MIN_ZOOM);
  const [area, setArea] = useState<{ pixels: Area; percent: Area } | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (src && !dialog.open) {
      setCrop({ x: 0, y: 0 });
      setZoom(MIN_ZOOM);
      setArea(null);
      dialog.showModal();
    } else if (!src && dialog.open) {
      dialog.close();
    }
  }, [src]);

  const apply = async () => {
    if (!src || !area) return;
    setBusy(true);
    try {
      onCropped(await cropImageToBlob(src, area.pixels, PROFILE_PHOTO_OUTPUT_PX));
    } catch {
      toast.error("Couldn't crop that image - please try another one.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <dialog
      ref={ref}
      aria-labelledby="photo-crop-title"
      onCancel={(e) => {
        e.preventDefault(); // Esc: let the parent close it (keeps `src` in sync)
        if (!busy) onClose();
      }}
      className="m-auto w-[calc(100%-2rem)] max-w-lg rounded-2xl border-0 bg-white p-0 text-ink shadow-premium backdrop:bg-ink/50"
    >
      {src && (
        <div className="flex flex-col">
          <div className="flex items-start justify-between gap-3 px-5 pt-5">
            <div>
              <h2 id="photo-crop-title" className="text-base font-semibold">
                Adjust your photo
              </h2>
              <p className="mt-0.5 text-sm text-ink-soft">Drag to move, zoom to fit. The circle is what colleges see.</p>
            </div>
            <Button type="button" variant="ghost" size="icon" aria-label="Close" onClick={onClose} disabled={busy}>
              <IconClose />
            </Button>
          </div>

          <div className="relative mx-5 mt-4 aspect-square overflow-hidden rounded-xl bg-ink sm:aspect-[4/3]">
            <Cropper
              image={src}
              crop={crop}
              zoom={zoom}
              minZoom={MIN_ZOOM}
              maxZoom={MAX_ZOOM}
              aspect={1}
              cropShape="round"
              showGrid={false}
              onCropChange={setCrop}
              onZoomChange={setZoom}
              onCropComplete={(percent, pixels) => setArea({ percent, pixels })}
            />
          </div>

          <div className="flex items-center gap-3 px-5 pt-4">
            <IconZoomOut className="size-4 shrink-0 text-ink-soft" aria-hidden />
            <input
              type="range"
              aria-label="Zoom"
              min={MIN_ZOOM}
              max={MAX_ZOOM}
              step={0.01}
              value={zoom}
              onChange={(e) => setZoom(Number(e.target.value))}
              className="h-1.5 flex-1 cursor-pointer accent-brand"
            />
            <IconZoomIn className="size-4 shrink-0 text-ink-soft" aria-hidden />
          </div>

          <div className="flex items-center gap-4 px-5 pt-4">
            <span className="text-xs font-medium text-ink-soft">Preview</span>
            <CropPreview src={src} area={area?.percent} className="size-16 rounded-2xl" />
            <CropPreview src={src} area={area?.percent} className="size-10 rounded-full" />
            <CropPreview src={src} area={area?.percent} className="size-7 rounded-full" />
          </div>

          <div className="mt-5 flex flex-wrap justify-end gap-3 border-t border-outline/40 px-5 py-4">
            <Button type="button" variant="outline" className={BTN_SECONDARY} onClick={onClose} disabled={busy}>
              Cancel
            </Button>
            <Button type="button" className={BTN_PRIMARY} onClick={apply} disabled={!area || busy}>
              {busy && <IconLoader className="animate-spin" />}
              Use this photo
            </Button>
          </div>
        </div>
      )}
    </dialog>
  );
}

// Live thumbnail of the crop, from the cropper's percentage area (pure CSS, no canvas).
function CropPreview({ src, area, className }: { src: string; area?: Area; className: string }) {
  return (
    <span className={`relative shrink-0 overflow-hidden bg-surface-container ring-1 ring-outline/40 ${className}`}>
      {area && (
        <img
          src={src}
          alt=""
          className="absolute max-w-none"
          style={{
            width: `${10000 / area.width}%`,
            height: `${10000 / area.height}%`,
            left: `${(-area.x * 100) / area.width}%`,
            top: `${(-area.y * 100) / area.height}%`,
          }}
        />
      )}
    </span>
  );
}

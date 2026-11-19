import { useCallback, useEffect, useState } from "react";

export interface PendingPhoto {
  blob: Blob;
  previewUrl: string; // object URL for <img>
}

// A cropped photo that is NOT saved yet (it goes up with the section's Save).
// Owns the object URL's lifetime: revoked when replaced, cleared or unmounted.
export function usePendingPhoto() {
  const [pending, setPending] = useState<PendingPhoto | null>(null);

  useEffect(() => {
    return () => {
      if (pending) URL.revokeObjectURL(pending.previewUrl);
    };
  }, [pending]);

  const set = useCallback((blob: Blob) => setPending({ blob, previewUrl: URL.createObjectURL(blob) }), []);
  const clear = useCallback(() => setPending(null), []);

  return { pending, set, clear };
}

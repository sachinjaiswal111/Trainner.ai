import { useRef, useState, type DragEvent } from "react";
import { Button, IconFileText, IconFileUpload, IconLoader, IconTrash, cn } from "@trainerr/ui";

interface FileDropProps {
  accept: string;
  hint: string;
  invalid?: boolean;
  onFile: (file: File) => void;
}

// Dashed drop zone: click to choose, or drag a file onto it.
export function FileDrop({ accept, hint, invalid, onFile }: FileDropProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);

  const onDrop = (e: DragEvent) => {
    e.preventDefault();
    setDragging(false);
    const file = e.dataTransfer.files[0];
    if (file) onFile(file);
  };

  return (
    <div
      role="button"
      tabIndex={0}
      onClick={() => inputRef.current?.click()}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          inputRef.current?.click();
        }
      }}
      onDragOver={(e) => {
        e.preventDefault();
        setDragging(true);
      }}
      onDragLeave={() => setDragging(false)}
      onDrop={onDrop}
      className={cn(
        "flex cursor-pointer flex-col items-center justify-center gap-1.5 rounded-xl border-2 border-dashed px-4 py-7 text-center transition",
        "focus-visible:ring-[3px] focus-visible:ring-brand/25 focus-visible:outline-none",
        dragging ? "border-brand bg-brand/5" : invalid ? "border-destructive/60" : "border-outline/70 hover:border-brand/60",
      )}
    >
      <IconFileUpload className="size-6 text-brand" />
      <p className="text-sm text-ink">
        <span className="font-semibold text-brand">Choose a file</span> or drag it here
      </p>
      <p className="text-xs text-ink-soft">{hint}</p>
      <input
        ref={inputRef}
        type="file"
        accept={accept}
        className="hidden"
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) onFile(file);
          e.target.value = ""; // choosing the same file again still fires
        }}
      />
    </div>
  );
}

function formatSize(bytes: number): string {
  return bytes >= 1024 * 1024 ? `${(bytes / (1024 * 1024)).toFixed(1)} MB` : `${Math.max(1, Math.round(bytes / 1024))} KB`;
}

interface FileRowProps {
  name: string;
  size?: number;
  status: string;
  busy?: boolean;
  // Makes the name a link (e.g. a signed download URL that downloads on click).
  href?: string;
  onRemove?: () => void;
  // Button text for onRemove (default "Remove").
  removeLabel?: string;
}

// A chosen file: icon, name, size · status, and Remove.
export function FileRow({ name, size, status, busy, href, onRemove, removeLabel = "Remove" }: FileRowProps) {
  return (
    <div className="flex items-center gap-3 rounded-xl border border-outline/50 bg-surface-low px-3 py-3 sm:px-4">
      <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-white text-brand">
        {busy ? <IconLoader className="size-5 animate-spin" /> : <IconFileText className="size-5" />}
      </span>
      <div className="min-w-0 flex-1">
        {href ? (
          <a href={href} className="block truncate text-sm font-semibold text-brand hover:underline" title={`Download ${name}`}>
            {name}
          </a>
        ) : (
          <p className="truncate text-sm font-semibold text-ink">{name}</p>
        )}
        <p className="text-xs text-ink-soft">{size !== undefined ? `${formatSize(size)} · ${status}` : status}</p>
      </div>
      {onRemove && (
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={onRemove}
          aria-label={`${removeLabel} ${name}`}
          className="shrink-0 text-ink-soft hover:text-destructive"
        >
          <IconTrash />
          <span className="hidden sm:inline">{removeLabel}</span>
        </Button>
      )}
    </div>
  );
}

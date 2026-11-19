import { useState } from "react";
import { PROOF_FILE_EXTENSIONS, PROOF_MAX_MB, type ProofFile } from "@trainerr/types";
import { FileDrop, FileRow } from "../../components/ResumeFile";

interface ProofFieldProps {
  id: string;
  // Heading (default "Proof").
  label?: string;
  // Adds a muted "(optional)" to the heading.
  optional?: boolean;
  // What to upload, e.g. "Upload a certificate, a thank-you letter…".
  help: string;
  // A NEW file chosen in this form (not sent yet), or null.
  value: File | null;
  onChange: (file: File | null) => void;
  // Editing: the entry's stored proof (kept unless replaced).
  saved?: ProofFile | null;
  // OPTIONAL proofs only: the saved file can be removed (true) or the removal undone (false).
  // Without it the saved file can only be replaced (required proofs).
  onSavedRemovedChange?: (removed: boolean) => void;
  busy?: boolean;
  error?: string;
}

// The proof file of a list entry: drop zone -> chosen file (Remove) -> or, when editing, the
// saved file (name = download link) with Replace - or Remove, for an optional proof.
export function ProofField({ id, label = "Proof", optional, help, value, onChange, saved, onSavedRemovedChange, busy, error }: ProofFieldProps) {
  const [replacing, setReplacing] = useState(false);
  const removable = !!onSavedRemovedChange;

  const setSavedReplaced = (next: boolean) => {
    setReplacing(next);
    onSavedRemovedChange?.(next);
  };

  return (
    <div role="group" aria-labelledby={`${id}-label`}>
      <p id={`${id}-label`} className="mb-1 text-sm font-medium text-ink">
        {label}
        {optional && <span className="ml-1.5 font-normal text-ink-soft">(optional)</span>}
      </p>
      <p className="mb-2 text-xs text-ink-soft">{help}</p>
      {value ? (
        <FileRow
          name={value.name}
          size={value.size}
          status={busy ? "Uploading…" : "Ready to upload"}
          busy={busy}
          onRemove={busy ? undefined : () => onChange(null)}
        />
      ) : saved && !replacing ? (
        <FileRow
          name={saved.name}
          status="Saved · click the name to download"
          href={saved.downloadUrl}
          removeLabel={removable ? "Remove" : "Replace"}
          onRemove={busy ? undefined : () => setSavedReplaced(true)}
        />
      ) : (
        <>
          <FileDrop
            accept={PROOF_FILE_EXTENSIONS.join(",")}
            hint={`JPG, PNG, PDF, DOC or DOCX · up to ${PROOF_MAX_MB} MB`}
            invalid={!!error}
            onFile={onChange}
          />
          {saved && removable && (
            <p className="mt-1.5 text-xs text-ink-soft">
              “{saved.name}” will be removed when you save.{" "}
              <button type="button" className="font-semibold text-brand hover:underline" onClick={() => setSavedReplaced(false)}>
                Undo
              </button>
            </p>
          )}
        </>
      )}
      {error && (
        <p role="alert" className="mt-1.5 text-xs text-destructive">
          {error}
        </p>
      )}
    </div>
  );
}

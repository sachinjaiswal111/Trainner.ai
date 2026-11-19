import { useState } from "react";
import type { Certification } from "@trainerr/types";
import { Button, IconAward, IconEdit, IconFileText, IconLink, IconLoader, IconTrash, toast } from "@trainerr/ui";
import { useDeleteCertification } from "@/api/trainer-onboarding/certification.queries";
import { getApiErrorMessage } from "@/types/api.types";
import { formatCertificationYears } from "./certification.form";

interface CertificationCardProps {
  item: Certification;
  onEdit: () => void;
  // Another entry is being added/edited - actions are paused.
  locked?: boolean;
}

// One saved certification: name, issuer, years (+ credential ID), the verification link and/or
// the file (name = download link); Remove (asks first) and Edit.
export function CertificationCard({ item, onEdit, locked }: CertificationCardProps) {
  const remove = useDeleteCertification();
  const [confirming, setConfirming] = useState(false);

  const onRemove = async () => {
    try {
      await remove.mutateAsync(item.id);
      toast.success("Certification removed");
    } catch (e) {
      toast.error(getApiErrorMessage(e, "Could not remove - please try again."));
      setConfirming(false);
    }
  };

  return (
    <article className="rounded-xl border border-outline/40 bg-white p-4 sm:p-5">
      <div className="flex gap-3 sm:gap-4">
        <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-surface-low text-brand sm:size-11">
          <IconAward className="size-5" />
        </span>
        <div className="min-w-0 flex-1">
          <h4 className="text-base font-semibold break-words text-ink">{item.certification}</h4>
          <p className="mt-0.5 text-sm break-words text-ink-soft">{item.issuer}</p>
          <p className="mt-1 flex flex-wrap gap-x-3 gap-y-1 text-xs text-ink-soft">
            <span>{formatCertificationYears(item)}</span>
            {item.credentialId && <span className="break-all">ID: {item.credentialId}</span>}
          </p>
          <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1">
            {item.url && (
              <a
                href={item.url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex max-w-full items-center gap-1.5 text-xs font-medium text-brand hover:underline"
              >
                <IconLink className="size-3.5 shrink-0" />
                <span className="truncate">Verify</span>
              </a>
            )}
            {item.file && (
              <a
                href={item.file.downloadUrl}
                title={`Download ${item.file.name}`}
                className="inline-flex max-w-full items-center gap-1.5 text-xs font-medium text-brand hover:underline"
              >
                <IconFileText className="size-3.5 shrink-0" />
                <span className="truncate">Certificate: {item.file.name}</span>
              </a>
            )}
          </div>
        </div>
      </div>

      <div className="mt-4 flex flex-wrap items-center justify-end gap-2 border-t border-outline/30 pt-3">
        {confirming ? (
          <>
            <span className="mr-auto text-sm text-ink">Remove this certification?</span>
            <Button type="button" variant="ghost" size="sm" disabled={remove.isPending} onClick={() => setConfirming(false)}>
              Keep it
            </Button>
            <Button
              type="button"
              size="sm"
              disabled={remove.isPending}
              onClick={onRemove}
              className="bg-destructive text-white hover:bg-destructive/90"
            >
              {remove.isPending ? <IconLoader className="animate-spin" /> : <IconTrash />}
              Remove
            </Button>
          </>
        ) : (
          <>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              disabled={locked}
              onClick={() => setConfirming(true)}
              className="text-destructive hover:bg-destructive/10 hover:text-destructive"
            >
              <IconTrash /> Remove
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={locked}
              onClick={onEdit}
              className="border-outline/70 bg-white text-ink shadow-none hover:border-brand/60 hover:bg-white hover:text-brand"
            >
              <IconEdit /> Edit
            </Button>
          </>
        )}
      </div>
    </article>
  );
}

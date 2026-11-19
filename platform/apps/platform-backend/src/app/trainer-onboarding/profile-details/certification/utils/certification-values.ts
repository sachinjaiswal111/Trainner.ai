import { lookupsRepository, type CertificationRecord, type CertificationValues, type DbClient } from "@trainerr/dal";
import { BadRequestError } from "@trainerr/http";
import { API_ERROR_CODE, normalizeLookupName, type Certification, type SaveCertificationDto } from "@trainerr/types";
import { toProofFile } from "../../utils/proof-file";

const collapseSpaces = (s: string) => s.trim().replace(/\s+/g, " ");
const pending = (name: string, userId: number) => {
  const clean = collapseSpaces(name);
  return { name: clean, normalizedName: normalizeLookupName(clean), createdByUserId: userId };
};

// A certification needs a file OR a verification link (user decision; also a DB check).
export function assertFileOrLink(hasFile: boolean, url: string | null): void {
  if (!hasFile && !url) {
    throw new BadRequestError("Add the certificate file or its verification link", API_ERROR_CODE.VALIDATION_FAILED);
  }
}

// Inside the save transaction: certification + issuer names -> the existing row with the same
// normalized name, or a new PENDING one; years -> Jan 1st; does_expire = an expiry was given.
export async function buildCertificationValues(
  fields: SaveCertificationDto,
  userId: number,
  fileKey: string | null,
  tx: DbClient,
): Promise<CertificationValues> {
  const certification = await lookupsRepository.findOrCreatePending("certification-names", pending(fields.certification, userId), tx);
  const issuer = await lookupsRepository.findOrCreatePending("issuers", pending(fields.issuer, userId), tx);
  return {
    certificationId: certification.id,
    issuerId: issuer.id,
    issueDate: `${fields.issueYear}-01-01`,
    expiryDate: fields.expiryYear ? `${fields.expiryYear}-01-01` : null,
    doesExpire: fields.expiryYear !== null,
    credentialId: fields.credentialId,
    url: fields.url,
    certificateFileUrl: fileKey,
  };
}

// DB record -> API entity (dates -> years, file -> name + download link).
export async function toCertification(r: CertificationRecord): Promise<Certification> {
  return {
    id: r.id,
    certification: r.certification,
    issuer: r.issuer,
    issueYear: r.issueDate.slice(0, 4),
    expiryYear: r.expiryDate ? r.expiryDate.slice(0, 4) : null,
    credentialId: r.credentialId,
    url: r.url,
    file: r.fileKey ? await toProofFile(r.fileKey) : null,
  };
}

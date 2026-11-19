import { createReadStream } from "node:fs";
import { stat } from "node:fs/promises";
import { DeleteObjectCommand, GetObjectCommand, HeadObjectCommand, PutObjectCommand, S3Client } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import type { Logger } from "@trainerr/logger";

// Object storage on S3 (or LocalStack in development - same code, only the
// config differs). Feature code uses this interface; it knows nothing about
// resumes or users.

export interface S3StorageConfig {
  bucket: string;
  region: string;
  // LocalStack only (http://localhost:4566). Absent = real AWS.
  endpoint?: string;
  // Omit to use the AWS SDK default credential chain.
  credentials?: { accessKeyId: string; secretAccessKey: string };
  timeoutMs?: number;
}

export interface UploadFileInput {
  // Local file to send (e.g. a multer temp file).
  filePath: string;
  // Object key; an existing object with the same key is OVERWRITTEN.
  key: string;
  contentType: string;
  // S3 user metadata (x-amz-meta-*): keys lowercase, values US-ASCII only -
  // encode anything else (e.g. encodeURIComponent).
  metadata?: Record<string, string>;
}

export interface ObjectInfo {
  bytes: number;
  contentType: string | undefined;
  // Keys come back lowercase.
  metadata: Record<string, string>;
}

export interface StoredObject {
  key: string;
  bytes: number;
}

export interface FileStorage {
  // Resolves only when S3 stored the object; otherwise throws S3StorageError.
  upload(input: UploadFileInput): Promise<StoredObject>;
  // Size, type and metadata without downloading (HeadObject); null = no such object.
  getObjectInfo(key: string): Promise<ObjectInfo | null>;
  // Deleting a missing key is not an error (S3 semantics).
  delete(key: string): Promise<void>;
  // Short-lived signed GET link. Opening it DOWNLOADS the file as `fileName`
  // (Content-Disposition: attachment) instead of displaying it. The bucket stays private.
  getDownloadUrl(key: string, fileName: string, expiresInSeconds: number): Promise<string>;
  // Short-lived signed GET link the browser DISPLAYS (Content-Disposition: inline),
  // e.g. as an <img> src. The bucket stays private.
  getViewUrl(key: string, expiresInSeconds: number): Promise<string>;
}

// S3 rejected the request or was unreachable. Safe to log: only the SDK error
// NAME is kept (messages can echo request details).
export class S3StorageError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "S3StorageError";
  }
}

const errorName = (err: unknown) => (err instanceof Error ? err.name : "unknown");

// RFC 6266: ASCII fallback + UTF-8 `filename*` so non-ASCII names survive.
function attachmentDisposition(fileName: string): string {
  const ascii = fileName.replace(/[^\x20-\x7e]/g, "_").replace(/["\\]/g, "_");
  return `attachment; filename="${ascii}"; filename*=UTF-8''${encodeURIComponent(fileName)}`;
}

export function createS3Storage(config: S3StorageConfig, logger: Logger, client?: S3Client): FileStorage {
  const s3 =
    client ??
    new S3Client({
      region: config.region,
      ...(config.credentials ? { credentials: config.credentials } : {}),
      ...(config.endpoint
        ? // LocalStack serves buckets by path (http://host/bucket/key), not as subdomains.
          { endpoint: config.endpoint, forcePathStyle: true }
        : {}),
      requestHandler: { requestTimeout: config.timeoutMs ?? 30_000 },
    });

  return {
    async upload({ filePath, key, contentType, metadata }) {
      // ContentLength is required when streaming a file to PutObject.
      const { size } = await stat(filePath);
      try {
        await s3.send(
          new PutObjectCommand({
            Bucket: config.bucket,
            Key: key,
            Body: createReadStream(filePath),
            ContentLength: size,
            ContentType: contentType,
            ...(metadata ? { Metadata: metadata } : {}),
          }),
        );
      } catch (err) {
        throw new S3StorageError(`S3 PutObject failed: ${errorName(err)}`);
      }
      logger.info("[s3] object stored", { key, bytes: size });
      return { key, bytes: size };
    },

    async getObjectInfo(key) {
      try {
        const head = await s3.send(new HeadObjectCommand({ Bucket: config.bucket, Key: key }));
        return { bytes: head.ContentLength ?? 0, contentType: head.ContentType, metadata: head.Metadata ?? {} };
      } catch (err) {
        // HeadObject has no body, so a missing key surfaces as NotFound (404).
        const status = (err as { $metadata?: { httpStatusCode?: number } }).$metadata?.httpStatusCode;
        if (errorName(err) === "NotFound" || status === 404) return null;
        throw new S3StorageError(`S3 HeadObject failed: ${errorName(err)}`);
      }
    },

    async delete(key) {
      try {
        await s3.send(new DeleteObjectCommand({ Bucket: config.bucket, Key: key }));
      } catch (err) {
        throw new S3StorageError(`S3 DeleteObject failed: ${errorName(err)}`);
      }
      logger.info("[s3] object deleted", { key });
    },

    async getDownloadUrl(key, fileName, expiresInSeconds) {
      // Signed locally (no network call); fails only on bad config/credentials.
      return getSignedUrl(
        s3,
        new GetObjectCommand({ Bucket: config.bucket, Key: key, ResponseContentDisposition: attachmentDisposition(fileName) }),
        { expiresIn: expiresInSeconds },
      );
    },

    async getViewUrl(key, expiresInSeconds) {
      // Signed locally like getDownloadUrl. The stored ContentType is served as-is.
      return getSignedUrl(
        s3,
        new GetObjectCommand({ Bucket: config.bucket, Key: key, ResponseContentDisposition: "inline" }),
        { expiresIn: expiresInSeconds },
      );
    },
  };
}

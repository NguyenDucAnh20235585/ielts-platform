import "server-only";

import { S3Client, GetObjectCommand } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";

import type {
  MediaResolver,
  MediaUrl,
} from "@/shared/test/student-content";

/** Legacy public media resolver for development compatibility. */
export function resolveMediaUrl(objectKey: string): MediaUrl | null {
  const base = process.env.R2_PUBLIC_BASE_URL?.trim();

  if (!base) return null;

  const path = objectKey.split("/").map(encodeURIComponent).join("/");

  return {
    url: base.replace(/\/+$/, "") + "/" + path,
    expires_at: null,
  };
}

/**
 * Signs each unique media key once per payload.
 * No storage request is required to generate a signed URL.
 * Shared content builders remain synchronous and pure.
 */
export async function prepareMediaResolver(
  objectKeys: readonly (string | null | undefined)[],
): Promise<MediaResolver> {
  const keys = [...new Set(
    objectKeys.filter((key): key is string => Boolean(key)),
  )];

  if (keys.length === 0) return () => null;

  // Explicit legacy configuration remains supported.
  if (process.env.R2_PUBLIC_BASE_URL?.trim()) {
    return resolveMediaUrl;
  }

  const accountId = process.env.R2_ACCOUNT_ID?.trim();
  const accessKeyId = process.env.R2_ACCESS_KEY_ID?.trim();
  const secretAccessKey = process.env.R2_SECRET_ACCESS_KEY?.trim();
  const bucket = process.env.R2_BUCKET_NAME?.trim();

  const configured = [
    accountId,
    accessKeyId,
    secretAccessKey,
    bucket,
  ];

  if (configured.every((value) => !value)) {
    return () => null;
  }

  if (!accountId || !accessKeyId || !secretAccessKey || !bucket) {
    throw new Error("Incomplete private R2 configuration.");
  }

  if (!/^[a-f0-9]{32}$/i.test(accountId)) {
    throw new Error("Invalid R2 account ID.");
  }

  const ttl = Number(
    process.env.R2_SIGNED_URL_TTL_SECONDS || "7200",
  );

  if (!Number.isInteger(ttl) || ttl < 60 || ttl > 86400) {
    throw new Error("Invalid R2 signed URL TTL.");
  }

  const client = new S3Client({
    region: "auto",
    endpoint: "https://" + accountId + ".r2.cloudflarestorage.com",
    credentials: { accessKeyId, secretAccessKey },
    forcePathStyle: true,
  });

  const media = new Map<string, MediaUrl>();

  try {
    await Promise.all(keys.map(async (key) => {
      const signingDate = new Date();

      const url = await getSignedUrl(
        client,
        new GetObjectCommand({
          Bucket: bucket,
          Key: key,
        }),
        {
          expiresIn: ttl,
          signingDate,
        },
      );

      media.set(key, {
        url,
        expires_at: new Date(
          signingDate.getTime() + ttl * 1000,
        ).toISOString(),
      });
    }));
  } finally {
    client.destroy();
  }

  return (key) => media.get(key) ?? null;
}

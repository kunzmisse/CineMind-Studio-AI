import {
  DeleteObjectCommand,
  PutObjectCommand,
  S3Client,
} from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";

const enabled = () => process.env.CINEMIND_R2_ENABLED === "true";

export function getR2BucketName() {
  return process.env.CLOUDFLARE_R2_BUCKET || "";
}

export function isR2Enabled() {
  return Boolean(
    enabled() &&
    process.env.CLOUDFLARE_R2_ACCOUNT_ID &&
    process.env.CLOUDFLARE_R2_ACCESS_KEY_ID &&
    process.env.CLOUDFLARE_R2_SECRET_ACCESS_KEY &&
    process.env.CLOUDFLARE_R2_BUCKET &&
    process.env.CLOUDFLARE_R2_ENDPOINT
  );
}

function getR2Client() {
  if (!isR2Enabled()) {
    throw new Error("Cloudflare R2 n'est pas activé ou sa configuration est incomplète.");
  }

  return new S3Client({
    region: "auto",
    endpoint: process.env.CLOUDFLARE_R2_ENDPOINT,
    credentials: {
      accessKeyId: process.env.CLOUDFLARE_R2_ACCESS_KEY_ID!,
      secretAccessKey: process.env.CLOUDFLARE_R2_SECRET_ACCESS_KEY!,
    },
  });
}

export async function uploadR2Object(
  key: string,
  body: Uint8Array,
  contentType: string,
) {
  const bucket = getR2BucketName();
  await getR2Client().send(new PutObjectCommand({
    Bucket: bucket,
    Key: key,
    Body: body,
    ContentType: contentType,
  }));
  return { bucket, key };
}

export async function signR2Object(key: string, expiresIn = 3600) {
  return getSignedUrl(
    getR2Client(),
    new (await import("@aws-sdk/client-s3")).GetObjectCommand({
      Bucket: getR2BucketName(),
      Key: key,
    }),
    { expiresIn },
  );
}

export async function deleteR2Object(key: string) {
  await getR2Client().send(new DeleteObjectCommand({
    Bucket: getR2BucketName(),
    Key: key,
  }));
}

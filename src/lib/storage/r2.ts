import { DeleteObjectCommand, GetObjectCommand, HeadBucketCommand, PutObjectCommand, S3Client } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";

let client: S3Client | null = null;

function config() {
  const endpoint = process.env.CLOUDFLARE_R2_ENDPOINT;
  const bucket = process.env.CLOUDFLARE_R2_BUCKET;
  const accessKeyId = process.env.CLOUDFLARE_R2_ACCESS_KEY_ID;
  const secretAccessKey = process.env.CLOUDFLARE_R2_SECRET_ACCESS_KEY;
  if (!endpoint || !bucket || !accessKeyId || !secretAccessKey) {
    throw new Error("Cloudflare R2 n'est pas entièrement configuré côté serveur.");
  }
  return { endpoint, bucket, accessKeyId, secretAccessKey };
}

function getClient() {
  if (!client) {
    const { endpoint, accessKeyId, secretAccessKey } = config();
    client = new S3Client({
      region: "auto",
      endpoint,
      credentials: { accessKeyId, secretAccessKey },
    });
  }
  return client;
}

export function r2Bucket() {
  return config().bucket;
}

export async function checkR2Connection() {
  const { bucket } = config();
  await getClient().send(new HeadBucketCommand({ Bucket: bucket }));
  return true;
}

export async function uploadR2Object(key: string, body: Uint8Array, contentType: string) {
  const { bucket } = config();
  await getClient().send(new PutObjectCommand({
    Bucket: bucket, Key: key, Body: body, ContentType: contentType,
  }));
  return bucket;
}

export async function getR2ObjectUrl(key: string, expiresIn = 3600) {
  const { bucket } = config();
  return getSignedUrl(getClient(), new GetObjectCommand({
    Bucket: bucket, Key: key,
  }), { expiresIn });
}

export async function deleteR2Object(key: string) {
  const { bucket } = config();
  await getClient().send(new DeleteObjectCommand({ Bucket: bucket, Key: key }));
}

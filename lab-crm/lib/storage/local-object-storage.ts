import { S3Client, PutObjectCommand, GetObjectCommand, DeleteObjectCommand, HeadObjectCommand } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { StorageService, PutObjectInput, StoredObject } from "./types";
import { createHash } from "crypto";

const endpoint = process.env.LOCAL_OBJECT_ENDPOINT || "http://localhost:9000";
const bucket = process.env.LOCAL_OBJECT_BUCKET || "lab-files";
const region = process.env.LOCAL_OBJECT_REGION || "us-east-1";
const accessKeyId = process.env.LOCAL_OBJECT_ACCESS_KEY || "labcrm_minio";
const secretAccessKey = process.env.LOCAL_OBJECT_SECRET_KEY || "labcrm_minio_password";

const s3Client = new S3Client({
  endpoint,
  region,
  credentials: {
    accessKeyId,
    secretAccessKey,
  },
  forcePathStyle: true, // Crucial for MinIO local resolution
});

export class LocalObjectStorageService implements StorageService {
  async putObject(input: PutObjectInput): Promise<StoredObject> {
    const sizeBytes = input.body.length;
    const checksum = createHash("sha256").update(input.body).digest("hex");

    const command = new PutObjectCommand({
      Bucket: bucket,
      Key: input.key,
      Body: input.body,
      ContentType: input.contentType,
    });

    await s3Client.send(command);

    return {
      provider: "LOCAL_OBJECT",
      bucket,
      key: input.key,
      sizeBytes,
      checksum,
    };
  }

  async getObject(key: string): Promise<{ body: Buffer; contentType: string; sizeBytes?: number }> {
    const command = new GetObjectCommand({
      Bucket: bucket,
      Key: key,
    });

    const response = await s3Client.send(command);
    const bytes = await response.Body?.transformToByteArray();
    const buffer = bytes ? Buffer.from(bytes) : Buffer.alloc(0);

    return {
      body: buffer,
      contentType: response.ContentType || "application/octet-stream",
      sizeBytes: response.ContentLength,
    };
  }

  async getSignedReadUrl(key: string, expiresInSeconds: number): Promise<string> {
    const command = new GetObjectCommand({
      Bucket: bucket,
      Key: key,
    });
    return await getSignedUrl(s3Client, command, { expiresIn: expiresInSeconds });
  }

  async deleteObject(key: string): Promise<void> {
    const command = new DeleteObjectCommand({
      Bucket: bucket,
      Key: key,
    });
    await s3Client.send(command);
  }

  async exists(key: string): Promise<boolean> {
    try {
      const command = new HeadObjectCommand({
        Bucket: bucket,
        Key: key,
      });
      await s3Client.send(command);
      return true;
    } catch (error: any) {
      if (error.name === "NotFound" || error.$metadata?.httpStatusCode === 404) {
        return false;
      }
      throw error;
    }
  }
}

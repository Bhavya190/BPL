import { StorageService, PutObjectInput, StoredObject } from "./types";

export class FirebaseStorageService implements StorageService {
  async putObject(input: PutObjectInput): Promise<StoredObject> {
    throw new Error("Firebase storage adapter is not implemented in V1");
  }

  async getObject(key: string): Promise<{ body: Buffer; contentType: string; sizeBytes?: number }> {
    throw new Error("Firebase storage adapter is not implemented in V1");
  }

  async getSignedReadUrl(key: string, expiresInSeconds: number): Promise<string> {
    throw new Error("Firebase storage adapter is not implemented in V1");
  }

  async deleteObject(key: string): Promise<void> {
    throw new Error("Firebase storage adapter is not implemented in V1");
  }

  async exists(key: string): Promise<boolean> {
    throw new Error("Firebase storage adapter is not implemented in V1");
  }
}

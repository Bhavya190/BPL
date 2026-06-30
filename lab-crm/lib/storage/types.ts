export type PutObjectInput = {
  key: string;
  body: Buffer | Uint8Array;
  contentType: string;
  originalName: string;
};

export type StoredObject = {
  provider: "LOCAL_OBJECT" | "FIREBASE";
  bucket: string;
  key: string;
  sizeBytes: number;
  checksum: string;
};

export interface StorageService {
  putObject(input: PutObjectInput): Promise<StoredObject>;
  getObject(key: string): Promise<{ body: Buffer; contentType: string; sizeBytes?: number }>;
  getSignedReadUrl(key: string, expiresInSeconds: number): Promise<string>;
  deleteObject(key: string): Promise<void>;
  exists(key: string): Promise<boolean>;
}

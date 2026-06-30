import { StorageService } from "./types";
import { LocalObjectStorageService } from "./local-object-storage";
import { FirebaseStorageService } from "./firebase-storage";

const provider = process.env.STORAGE_PROVIDER || "local-object";

let storageService: StorageService;

if (provider === "firebase") {
  storageService = new FirebaseStorageService();
} else {
  storageService = new LocalObjectStorageService();
}

export { storageService };
export * from "./types";

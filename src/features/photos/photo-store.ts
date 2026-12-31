/** Where the photo files live. A name is always a generated file name (NF-SEC-19). */
export interface PhotoStore {
  write(fileName: string, bytes: Uint8Array): Promise<void>;
  /** Resolves null when the file is missing. */
  read(fileName: string): Promise<Uint8Array | null>;
  exists(fileName: string): Promise<boolean>;
  /** A missing file is not an error. */
  remove(fileName: string): Promise<void>;
  list(): Promise<string[]>;
  removeAll(): Promise<void>;
  /** The address the screens show. */
  uriOf(fileName: string): string;
}

/** The file system as the file store sees it. The Expo adapter and the tests each provide one. */
export interface FileOps {
  ensureDirectory(path: string): Promise<void>;
  write(path: string, bytes: Uint8Array): Promise<void>;
  /** Rejects when the file is missing. */
  read(path: string): Promise<Uint8Array>;
  exists(path: string): Promise<boolean>;
  /** Rejects when the file is missing. */
  remove(path: string): Promise<void>;
  /** File names inside a folder. Resolves [] when the folder does not exist. */
  list(directory: string): Promise<string[]>;
}

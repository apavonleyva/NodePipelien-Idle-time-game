/**
 * Port interface for reading/writing adventure files.
 * Default: local filesystem via dev-server middleware.
 */

export interface FileEntry {
  path: string;
  isDirectory: boolean;
  size?: number;
  modifiedAt?: string;
}

export interface StoragePort {
  readonly id: string;
  readonly name: string;

  /** List files in a directory. */
  listFiles(dirPath: string): Promise<FileEntry[]>;

  /** Read a file as text (JSON, etc.). */
  readFile(filePath: string): Promise<string>;

  /** Write text content to a file. Creates directories as needed. */
  writeFile(filePath: string, content: string): Promise<void>;

  /** Write binary content (images). */
  writeBinary(filePath: string, data: Uint8Array): Promise<void>;

  /** Check if a file or directory exists. */
  exists(path: string): Promise<boolean>;

  /** Delete a file. */
  deleteFile(filePath: string): Promise<void>;

  /** Create a directory (recursive). */
  mkdir(dirPath: string): Promise<void>;
}

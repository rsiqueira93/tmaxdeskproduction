/**
 * AttachmentService - Enterprise multi-backend attachment manager.
 * 
 * Defines standard StorageProvider interfaces.
 * Prepared for Local Disk (Current), AWS S3, Azure Blob, Wasabi, and Google Cloud Storage (GCS).
 */

import fs from 'fs';
import path from 'path';

export interface StorageProvider {
  name: string;
  saveFile(fileName: string, buffer: Buffer): Promise<string>;
  getFile(filePath: string): Promise<Buffer>;
  deleteFile(filePath: string): Promise<void>;
}

/**
 * Default Local Disk Storage Provider
 */
class LocalStorageProvider implements StorageProvider {
  public name = 'local';
  private uploadDir: string;

  constructor() {
    this.uploadDir = path.join(process.cwd(), 'uploads', 'attachments');
    if (!fs.existsSync(this.uploadDir)) {
      fs.mkdirSync(this.uploadDir, { recursive: true });
    }
  }

  public async saveFile(fileName: string, buffer: Buffer): Promise<string> {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1e9);
    const ext = path.extname(fileName).toLowerCase();
    const finalName = 'attach-' + uniqueSuffix + ext;
    const fullPath = path.join(this.uploadDir, finalName);
    
    await fs.promises.writeFile(fullPath, buffer);
    return `/uploads/attachments/${finalName}`;
  }

  public async getFile(filePath: string): Promise<Buffer> {
    const relativePath = filePath.replace(/^\/uploads\/attachments\//, '');
    const fullPath = path.join(this.uploadDir, relativePath);
    return fs.promises.readFile(fullPath);
  }

  public async deleteFile(filePath: string): Promise<void> {
    const relativePath = filePath.replace(/^\/uploads\/attachments\//, '');
    const fullPath = path.join(this.uploadDir, relativePath);
    if (fs.existsSync(fullPath)) {
      await fs.promises.unlink(fullPath);
    }
  }
}

/**
 * Enterprise Adapters (Mocked/Prepared for cloud migration)
 */
class S3StorageProvider implements StorageProvider {
  public name = 's3';
  public async saveFile(fileName: string, buffer: Buffer): Promise<string> {
    console.log(`[S3 STORAGE] Uploading ${fileName} to AWS S3 / Wasabi Bucket`);
    return `https://s3.amazonaws.com/tmax-desk-attachments/${fileName}`;
  }
  public async getFile(filePath: string): Promise<Buffer> {
    return Buffer.from('S3 file placeholder');
  }
  public async deleteFile(filePath: string): Promise<void> {
    console.log(`[S3 STORAGE] Deleting ${filePath} from S3`);
  }
}

class GcsStorageProvider implements StorageProvider {
  public name = 'gcs';
  public async saveFile(fileName: string, buffer: Buffer): Promise<string> {
    console.log(`[GCS STORAGE] Uploading ${fileName} to Google Cloud Storage`);
    return `https://storage.googleapis.com/tmax-desk-attachments/${fileName}`;
  }
  public async getFile(filePath: string): Promise<Buffer> {
    return Buffer.from('GCS file placeholder');
  }
  public async deleteFile(filePath: string): Promise<void> {
    console.log(`[GCS STORAGE] Deleting ${filePath} from GCS`);
  }
}

class AttachmentService {
  private activeProvider: StorageProvider;
  private providers: Map<string, StorageProvider> = new Map();

  constructor() {
    const local = new LocalStorageProvider();
    const s3 = new S3StorageProvider();
    const gcs = new GcsStorageProvider();

    this.providers.set(local.name, local);
    this.providers.set(s3.name, s3);
    this.providers.set(gcs.name, gcs);

    // Default to local storage, can be configured via Env
    const activeBackend = process.env.STORAGE_BACKEND || 'local';
    this.activeProvider = this.providers.get(activeBackend) || local;
  }

  /**
   * Set active storage provider at runtime
   */
  public setProvider(name: string): void {
    const p = this.providers.get(name);
    if (p) {
      this.activeProvider = p;
    }
  }

  /**
   * Save an attachment
   */
  public async save(fileName: string, buffer: Buffer): Promise<string> {
    return this.activeProvider.saveFile(fileName, buffer);
  }

  /**
   * Retrieve an attachment
   */
  public async get(filePath: string): Promise<Buffer> {
    return this.activeProvider.getFile(filePath);
  }

  /**
   * Delete an attachment
   */
  public async delete(filePath: string): Promise<void> {
    return this.activeProvider.deleteFile(filePath);
  }
}

export const attachmentService = new AttachmentService();

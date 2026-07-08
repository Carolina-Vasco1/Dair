import { S3Client, PutObjectCommand, GetObjectCommand } from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import { randomUUID } from 'crypto';

interface StorageConfig {
  accountId: string;
  accessKeyId: string;
  secretAccessKey: string;
  bucketName: string;
}

export class StorageClient {
  private s3: S3Client;
  private bucketName: string;

  constructor(config: StorageConfig) {
    this.bucketName = config.bucketName;
    this.s3 = new S3Client({
      region: 'auto',
      endpoint: `https://${config.accountId}.r2.cloudflarestorage.com`,
      credentials: {
        accessKeyId: config.accessKeyId,
        secretAccessKey: config.secretAccessKey,
      },
    });
  }

  /**
   * Genera una key única y organizada por usuario/fecha.
   * Evita colisiones y facilita limpieza/auditoría futura.
   */
  buildKey(userId: string, fileName: string): string {
    const ext = fileName.split('.').pop() ?? 'm4a';
    const datePrefix = new Date().toISOString().slice(0, 10);
    return `audios/${userId}/${datePrefix}/${randomUUID()}.${ext}`;
  }

  /**
   * URL prefirmada para que el CLIENTE suba directo (PUT).
   * Expira en 5 minutos: suficiente para subir un audio de varios MB
   * en una conexión razonable, sin dejar la URL abierta indefinidamente.
   */
  async getPresignedUploadUrl(key: string, mimeType: string): Promise<string> {
    const command = new PutObjectCommand({
      Bucket: this.bucketName,
      Key: key,
      ContentType: mimeType,
    });
    return getSignedUrl(this.s3, command, { expiresIn: 300 });
  }

  /**
   * URL prefirmada de LECTURA, usada por el backend para descargar
   * el audio y enviarlo a Whisper (o por el cliente para reproducirlo).
   */
  async getPresignedDownloadUrl(key: string): Promise<string> {
    const command = new GetObjectCommand({ Bucket: this.bucketName, Key: key });
    return getSignedUrl(this.s3, command, { expiresIn: 3600 });
  }
}
import * as FileSystem from 'expo-file-system';
import { apiClient } from './client';

interface PresignedUrlResponse {
  uploadUrl: string;
  storageKey: string;
  audioRecordId: string;
}

export interface AudioHistoryItem {
  id: string;
  status: 'PENDING' | 'TRANSCRIBING' | 'SUMMARIZING' | 'COMPLETED' | 'FAILED';
  createdAt: string;
  category?: string; // 💡 Opcional en caso de registros antiguos sin mapear
  summary?: { executiveSummary: string };
}

export const audioService = {
  // 💡 Modificado: Ahora recibe la categoría y la inyecta al backend
  async requestUploadUrl(fileName: string, mimeType: string, durationSec: number, category: string): Promise<PresignedUrlResponse> {
    const { data } = await apiClient.post('/audio/upload-url', { 
      fileName, 
      mimeType, 
      durationSec, 
      category 
    });
    return data;
  },

  async uploadFile(localUri: string, uploadUrl: string): Promise<void> {
    await FileSystem.uploadAsync(uploadUrl, localUri, {
      httpMethod: 'PUT',
      uploadType: FileSystem.FileSystemUploadType.BINARY_CONTENT,
    });
  },

  async confirmUpload(audioRecordId: string) {
    const { data } = await apiClient.post(`/audio/${audioRecordId}/confirm`);
    return data;
  },

  // 💡 Creado/Corregido: El método dinámico que te faltaba para resolver la pantalla [id].tsx
  async getRecordingDetails(id: string) {
    const { data } = await apiClient.get(`/audio/recordings/${id}`);
    return data;
  },

  async getStatus(audioRecordId: string) {
    const { data } = await apiClient.get(`/audio/${audioRecordId}/status`);
    return data;
  },

  async getHistory(): Promise<AudioHistoryItem[]> {
    const { data } = await apiClient.get('/audio/history');
    return data;
  },
};
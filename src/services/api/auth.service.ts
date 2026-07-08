import { apiClient } from './client';

interface AuthResponse {
  user: { id: string; email: string; name: string | null };
  accessToken: string;
  refreshToken: string;
}

export const authService = {
  async register(email: string, password: string, name?: string): Promise<AuthResponse> {
    // 💡 Quitamos el prefijo '/auth' si tu apiClient ya apunta a '.../api/auth'
    // O dejamos '/auth/register' si tu apiClient apunta a la raíz '...:3000/api'
    const { data } = await apiClient.post<AuthResponse>('/auth/register', { email, password, name });
    return data;
  },

  async login(email: string, password: string): Promise<AuthResponse> {
    const { data } = await apiClient.post<AuthResponse>('/auth/login', { email, password });
    return data;
  },

  async logout(refreshToken: string): Promise<void> {
    await apiClient.post('/auth/logout', { refreshToken });
  },
};
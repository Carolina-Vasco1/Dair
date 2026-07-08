import { useCallback } from 'react';
import { useAuthStore, getRefreshToken, authStoreActions } from '../store/authStore';
import { authService } from '../services/api/auth.service';

export function useAuth() {
  // 1. Extraemos SOLO los datos que cambian (el estado reactivo)
  const user = useAuthStore((state) => state.user);
  const accessToken = useAuthStore((state) => state.accessToken);
  const isHydrated = useAuthStore((state) => state.isHydrated);

  // 2. Definimos login usando las acciones externas (no necesitan estar en las dependencias)
  const login = useCallback(async (email: string, password: string) => {
    const result = await authService.login(email, password);
    await authStoreActions.setSession(result.user, result.accessToken, result.refreshToken);
  }, []); // ⚡ Array vacío porque authStoreActions es un objeto estático global

  // 3. Definimos register limpiando las dependencias
  const register = useCallback(async (email: string, password: string, name?: string) => {
    const result = await authService.register(email, password, name);
    await authStoreActions.setSession(result.user, result.accessToken, result.refreshToken);
  }, []);

  // 4. Definimos logout limpiando las dependencias
  const logout = useCallback(async () => {
    const refreshToken = getRefreshToken(); // No requería un 'await', es sincrónico leyendo memoria
    if (refreshToken) {
      await authService.logout(refreshToken).catch(() => {
        // Si el logout en el backend falla, igual limpiamos localmente
      });
    }
    await authStoreActions.clearSession();
  }, []);

  return {
    user,
    isAuthenticated: !!accessToken,
    isHydrated,
    login,
    register,
    logout,
  };
}
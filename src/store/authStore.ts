import { useSyncExternalStore } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';

export interface AuthUser {
  id: string;
  email: string;
  name: string | null;
}

export interface AuthStoreState {
  user: AuthUser | null;
  accessToken: string | null;
  refreshToken: string | null;
  isHydrated: boolean;
}

const STORAGE_KEY = 'auth-session';
const listeners = new Set<() => void>();

// 1. Keep State completely separated from Actions for clean snapshots
let currentState: AuthStoreState = {
  user: null,
  accessToken: null,
  refreshToken: null,
  isHydrated: false,
};

function emit() {
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

// 2. getSnapshot now returns a completely stable reference if unchanged
function getSnapshot(): AuthStoreState {
  return currentState;
}

// 3. Define Actions externally, updating the top-level pointer on write
export const authStoreActions = {
  hydrate: async () => {
    try {
      const raw = await AsyncStorage.getItem(STORAGE_KEY);
      if (!raw) {
        currentState = { ...currentState, isHydrated: true };
        return;
      }

      const parsed = JSON.parse(raw) as { user: AuthUser; accessToken: string; refreshToken: string };
      currentState = {
        user: parsed.user,
        accessToken: parsed.accessToken,
        refreshToken: parsed.refreshToken,
        isHydrated: true,
      };
    } catch {
      currentState = { user: null, accessToken: null, refreshToken: null, isHydrated: true };
    } finally {
      emit();
    }
  },
  setSession: async (user: AuthUser, accessToken: string, refreshToken: string) => {
    currentState = { user, accessToken, refreshToken, isHydrated: true };
    await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify({ user, accessToken, refreshToken }));
    emit();
  },
  clearSession: async () => {
    currentState = { user: null, accessToken: null, refreshToken: null, isHydrated: true };
    await AsyncStorage.removeItem(STORAGE_KEY);
    emit();
  },
  updateAccessToken: (accessToken: string) => {
    currentState = { ...currentState, accessToken };
    emit();
  },
};

// 4. Update the hook signature to merge State + Actions safely
export function useAuthStore<T = AuthStoreState & typeof authStoreActions>(
  selector?: (state: AuthStoreState & typeof authStoreActions) => T
): T {
  const state = useSyncExternalStore(subscribe, getSnapshot, getSnapshot);
  const combined = { ...state, ...authStoreActions };
  
  // If a selector is provided, apply it to optimize re-renders
  return selector ? selector(combined) : (combined as unknown as T);
}

useAuthStore.getState = () => ({ ...currentState, ...authStoreActions });

export function getRefreshToken() {
  return currentState.refreshToken;
}
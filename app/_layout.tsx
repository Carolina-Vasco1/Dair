import { useEffect } from 'react';
import { Slot, useRouter, useSegments } from 'expo-router';
import { useAuthStore, authStoreActions } from '../src/store/authStore';

export default function RootLayout() {
  const segments = useSegments();
  const router = useRouter();
  
  // Use a precise selector to prevent unnecessary re-runs
  const { accessToken, isHydrated } = useAuthStore((state) => ({
    accessToken: state.accessToken,
    isHydrated: state.isHydrated
  }));

  useEffect(() => {
    authStoreActions.hydrate();
  }, []); // Run exactly once on native mount

  useEffect(() => {
    if (!isHydrated) return; 

    const inAuthGroup = segments[0] === '(auth)';

    if (!accessToken && !inAuthGroup) {
      router.replace('/(auth)/login');
    } else if (accessToken && inAuthGroup) {
      router.replace('/(tabs)');
    }
  }, [accessToken, isHydrated, segments, router]);

  if (!isHydrated) {
    return null; 
  }

  return <Slot />;
}
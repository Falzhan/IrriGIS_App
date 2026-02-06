import { Slot, useRouter, useSegments } from 'expo-router';
import { useEffect } from 'react';
import { PaperProvider } from 'react-native-paper';
import { SessionProvider, useSession } from '../context/ctx';

function RootLayoutNav() {
  const { session, isLoading } = useSession();
  const segments = useSegments();
  const router = useRouter();

  useEffect(() => {
    if (isLoading) return;

    // FIX 1: Cast to 'string' to allow comparison with any string
    const inAuthGroup = (segments[0] as string) === '(auth)';

    if (!session && !inAuthGroup) {
      // FIX 2: Cast to 'any' to bypass strict route checking
      router.replace('/(auth)/' as any);
    } else if (session && inAuthGroup) {
      // FIX 3: Cast to 'any' here as well
      router.replace('/(tabs)/' as any);
    }
  }, [session, segments, isLoading]);

  return <Slot />;
}

export default function RootLayout() {
  return (
    <PaperProvider>
      <SessionProvider>
        <RootLayoutNav />
      </SessionProvider>
    </PaperProvider>
  );
}
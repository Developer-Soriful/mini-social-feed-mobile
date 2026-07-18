import React, { useEffect } from "react";
import { Stack, useRouter, useSegments } from "expo-router";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { AuthProvider, useAuth } from "../providers/AuthProvider";
import { ThemeProvider } from "../providers/ThemeProvider";
import { configureNotificationHandling } from "../services/notification/fcmService";
import * as Notifications from "expo-notifications";

function AppNavigation() {
  const segments = useSegments();
  const router = useRouter();
  const { token, loading } = useAuth();

  useEffect(() => {
    const subscription = Notifications.addNotificationResponseReceivedListener((response) => {
      const data = response.notification.request.content.data;
      if (data && data.postId) {
        setTimeout(() => {
          router.push(`/post/${data.postId}` as any);
        }, 300);
      }
    });
    return () => {
      subscription.remove();
    };
  }, [router]);

  useEffect(() => {
    if (loading) return;

    const inAuthGroup = segments[0] === "(auth)";

    if (!token && !inAuthGroup) {
      // Redirect to login if user is not authenticated and is trying to access a protected route
      router.replace("/(auth)/login" as any);
    } else if (token && inAuthGroup) {
      // Redirect to feed if user is authenticated and is trying to access auth screens
      router.replace("/(tabs)" as any);
    }
  }, [token, loading, segments]);

  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="index" />
      <Stack.Screen name="(auth)" />
      <Stack.Screen name="(tabs)" />
      <Stack.Screen name="post/[id]" />
    </Stack>
  );
}

export default function RootLayout() {
  useEffect(() => {
    configureNotificationHandling();
  }, []);

  return (
    <SafeAreaProvider>
      <ThemeProvider>
        <AuthProvider>
          <AppNavigation />
        </AuthProvider>
      </ThemeProvider>
    </SafeAreaProvider>
  );
}

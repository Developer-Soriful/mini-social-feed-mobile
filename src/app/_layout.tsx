import React, { useEffect, useRef } from "react";
import { Stack, useRouter, useSegments } from "expo-router";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { AuthProvider, useAuth } from "../providers/AuthProvider";
import { ThemeProvider } from "../providers/ThemeProvider";
import { configureNotificationHandling } from "../services/notification/fcmService";
import { ErrorBoundary } from "../shared/components/ErrorBoundary";
import * as Notifications from "expo-notifications";

function AppNavigation() {
  const segments = useSegments();
  const router = useRouter();
  const { token, loading } = useAuth();
  const pendingPostId = useRef<string | null>(null);
  useEffect(() => {
    if (!loading && token && pendingPostId.current) {
      const postId = pendingPostId.current;
      pendingPostId.current = null;
      router.push(`/post/${postId}` as any);
    }
  }, [loading, token, router]);

  // Handle push notification tap → deep-link to post
  useEffect(() => {
    const subscription = Notifications.addNotificationResponseReceivedListener((response) => {
      const data = response.notification.request.content.data;
      if (data && data.postId) {
        if (!loading && token) {
          // Navigator is ready — navigate immediately
          router.push(`/post/${data.postId}` as any);
        } else {
          // Navigator not ready yet — queue for later
          pendingPostId.current = data.postId as string;
        }
      }
    });
    return () => {
      subscription.remove();
    };
  }, [router, loading, token]);

  useEffect(() => {
    if (loading) return;

    const inAuthGroup = segments[0] === "(auth)";

    if (!token && !inAuthGroup) {
      router.replace("/(auth)/login" as any);
    } else if (token && inAuthGroup) {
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
    <ErrorBoundary>
      <SafeAreaProvider>
        <ThemeProvider>
          <AuthProvider>
            <AppNavigation />
          </AuthProvider>
        </ThemeProvider>
      </SafeAreaProvider>
    </ErrorBoundary>
  );
}

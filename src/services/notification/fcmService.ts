import * as Device from "expo-device";
import { Platform } from "react-native";

let Notifications: any = null;
try {
  Notifications = require("expo-notifications");
} catch (e) {
  console.warn("expo-notifications is not supported in this environment (e.g. Expo Go SDK 53+).");
}

export const registerForPushNotificationsAsync = async (): Promise<string | null> => {
  if (Platform.OS === "web") {
    return null;
  }

  if (!Device.isDevice || !Notifications) {
    console.log("Push notifications disabled: Running in simulator, web, or Expo Go.");
    return null;
  }

  try {
    const { status: existingStatus } = await Notifications.getPermissionsAsync();
    let finalStatus = existingStatus;

    if (existingStatus !== "granted") {
      const { status } = await Notifications.requestPermissionsAsync();
      finalStatus = status;
    }

    if (finalStatus !== "granted") {
      console.log("Failed to get push token for push notification!");
      return null;
    }

    // Retrieve device token (which FCM accepts)
    const tokenData = await Notifications.getDevicePushTokenAsync();
    return tokenData.data;
  } catch (error) {
    console.warn("FCM registration skipped (Expected in dev without google-services.json):", error);
    return null;
  }
};

export const configureNotificationHandling = () => {
  if (!Notifications) return;
  
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowAlert: true,
      shouldPlaySound: true,
      shouldSetBadge: false,
      shouldShowBanner: true,
      shouldShowList: true,
    }),
  });
};

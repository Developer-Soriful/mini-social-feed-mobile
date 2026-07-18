import { useState, useEffect, useCallback } from "react";
import { Alert } from "react-native";
import { useRouter } from "expo-router";
import { notificationService, DBNotification } from "../services/api/notificationService";
import { getCleanErrorMessage } from "../services/api/apiClient";

export const useNotifications = () => {
  const router = useRouter();
  const [notificationsModalVisible, setNotificationsModalVisible] = useState(false);
  const [notifications, setNotifications] = useState<DBNotification[]>([]);
  const [notificationsLoading, setNotificationsLoading] = useState(false);

  const fetchNotificationsCount = useCallback(async () => {
    try {
      const list = await notificationService.getNotifications();
      setNotifications(list);
    } catch (e) {
      console.warn("Error fetching notifications count:", e);
    }
  }, []);

  useEffect(() => {
    fetchNotificationsCount();
    // Poll for notifications count every 30 seconds
    const interval = setInterval(fetchNotificationsCount, 30000);
    return () => clearInterval(interval);
  }, [fetchNotificationsCount]);

  const handleOpenNotifications = async () => {
    setNotificationsModalVisible(true);
    setNotificationsLoading(true);
    try {
      const list = await notificationService.getNotifications();
      setNotifications(list);
      // Mark all as read after fetching them
      if (list.some((n) => !n.isRead)) {
        await notificationService.markAsRead();
        setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
      }
    } catch (e) {
      console.warn("Error fetching notifications:", e);
    } finally {
      setNotificationsLoading(false);
    }
  };

  const handlePressNotification = (item: DBNotification) => {
    setNotificationsModalVisible(false);
    if (item.post && item.post._id) {
      router.push(`/post/${item.post._id}` as any);
    } else {
      Alert.alert("Post Not Available", "This post is no longer available.");
    }
  };

  const handleDeleteNotification = async (notificationId: string) => {
    try {
      await notificationService.deleteNotification(notificationId);
      setNotifications((prev) => prev.filter((n) => n._id !== notificationId));
    } catch (e) {
      Alert.alert("Delete Notification Error", getCleanErrorMessage(e));
    }
  };

  return {
    notifications,
    setNotifications,
    notificationsLoading,
    notificationsModalVisible,
    setNotificationsModalVisible,
    fetchNotificationsCount,
    handleOpenNotifications,
    handlePressNotification,
    handleDeleteNotification,
  };
};

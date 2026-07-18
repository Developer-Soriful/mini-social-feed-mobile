import { apiClient } from "./apiClient";

export interface DBNotification {
  _id: string;
  recipient: string;
  sender: {
    _id: string;
    username: string;
    email: string;
  };
  type: "like" | "comment";
  post: {
    _id: string;
    text: string;
  };
  isRead: boolean;
  text: string;
  createdAt: string;
  updatedAt: string;
}

export const notificationService = {
  getNotifications: async (): Promise<DBNotification[]> => {
    const response = await apiClient.get("/notifications");
    return response.data.data;
  },

  markAsRead: async (): Promise<void> => {
    await apiClient.patch("/notifications/read");
  },

  deleteNotification: async (id: string): Promise<void> => {
    await apiClient.delete(`/notifications/${id}`);
  },
};

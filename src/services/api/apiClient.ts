import axios from "axios";
import { storage } from "../../utils/storage";

// Resolve local development backend IP dynamically
const baseUrl = process.env.EXPO_PUBLIC_BASE_URL || "https://adjusted-irrigation-sport-ferry.trycloudflare.com";
console.log("baseUrl", baseUrl);
// Fallback to localhost if hostIp is not found
const BASE_URL = `${baseUrl}/api`;

export const apiClient = axios.create({
  baseURL: BASE_URL,
  timeout: 15000,
  headers: {
    "Content-Type": "application/json",
  },
});

// Interceptor to inject JWT token in request headers
apiClient.interceptors.request.use(
  async (config) => {
    try {
      const token = await storage.getItem("auth_token");
      if (token) {
        config.headers.Authorization = `Bearer ${token}`;
      }
    } catch (e) {
      console.error("Error fetching auth token from storage:", e);
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

let logoutCallback: (() => void) | null = null;

export const setLogoutCallback = (cb: () => void) => {
  logoutCallback = cb;
};

// Interceptor to handle global errors (like 401 Unauthorized logouts)
apiClient.interceptors.response.use(
  (response) => response,
  async (error) => {
    if (error.response && error.response.status === 401) {
      try {
        await storage.removeItem("auth_token");
        await storage.removeItem("auth_user");
        if (logoutCallback) {
          logoutCallback();
        }
      } catch (e) {
        console.error("Error clearing auth items on 401 status:", e);
      }
    }
    return Promise.reject(error);
  }
);

export const getCleanErrorMessage = (error: any): string => {
  if (error.response?.data?.message) {
    return error.response.data.message;
  }
  if (error.response?.data?.errors && Array.isArray(error.response.data.errors)) {
    return error.response.data.errors.map((e: any) => e.message).join("\n");
  }
  if (error.message === "Network Error") {
    return "Cannot connect to the server. Ensure the backend is running and reachable on your network.";
  }
  return error.message || "An unexpected error occurred.";
};

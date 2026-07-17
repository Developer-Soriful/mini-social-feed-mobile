import axios from "axios";
import { storage } from "../../utils/storage";
import Constants from "expo-constants";

// Resolve local development backend IP dynamically
const debuggerHost = Constants.expoConfig?.hostUri;
const hostIp = debuggerHost ? debuggerHost.split(":")[0] : "localhost";

// Fallback to localhost if hostIp is not found
const BASE_URL = `http://${hostIp}:5000/api`;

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

// Interceptor to handle global errors (like 401 Unauthorized logouts)
apiClient.interceptors.response.use(
  (response) => response,
  async (error) => {
    if (error.response && error.response.status === 401) {
      try {
        await storage.removeItem("auth_token");
        await storage.removeItem("auth_user");
      } catch (e) {
        console.error("Error clearing auth items on 401 status:", e);
      }
    }
    return Promise.reject(error);
  }
);

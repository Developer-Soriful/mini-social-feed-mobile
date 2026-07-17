import React, { createContext, useContext, useState, useEffect } from "react";
import { storage } from "../utils/storage";
import { apiClient } from "../services/api/apiClient";

interface User {
  id: string;
  username: string;
  email: string;
  fcmToken?: string;
}

interface AuthContextType {
  user: User | null;
  token: string | null;
  loading: boolean;
  login: (email: string, password: string, fcmToken?: string) => Promise<void>;
  signup: (username: string, email: string, password: string, fcmToken?: string) => Promise<void>;
  logout: () => Promise<void>;
  updateFcmToken: (fcmToken: string) => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>({
    id: "mock-user-id",
    username: "guestuser",
    email: "guest@example.com",
    fcmToken: "mock-fcm-token",
  });
  const [token, setToken] = useState<string | null>("mock-jwt-token");
  const [loading, setLoading] = useState<boolean>(false);

  // Load active session from storage on app mount
  useEffect(() => {
    const loadStorageData = async () => {
      try {
        const storedToken = await storage.getItem("auth_token");
        const storedUser = await storage.getItem("auth_user");

        if (storedToken && storedUser) {
          setToken(storedToken);
          setUser(JSON.parse(storedUser));
        }
      } catch (error) {
        console.error("Error loading auth data from storage:", error);
      }
    };

    loadStorageData();
  }, []);

  const login = async (email: string, password: string, fcmToken?: string) => {
    try {
      const userData = {
        id: "mock-user-id",
        username: email.split("@")[0] || "guestuser",
        email: email,
        fcmToken: fcmToken || "mock-token",
      };
      const jwtToken = "mock-jwt-token";

      await storage.setItem("auth_token", jwtToken);
      await storage.setItem("auth_user", JSON.stringify(userData));

      setToken(jwtToken);
      setUser(userData);
    } catch (error: any) {
      throw new Error("Login failed");
    }
  };

  const signup = async (username: string, email: string, password: string, fcmToken?: string) => {
    try {
      const userData = {
        id: "mock-user-id",
        username: username,
        email: email,
        fcmToken: fcmToken || "mock-token",
      };
      const jwtToken = "mock-jwt-token";

      await storage.setItem("auth_token", jwtToken);
      await storage.setItem("auth_user", JSON.stringify(userData));

      setToken(jwtToken);
      setUser(userData);
    } catch (error: any) {
      throw new Error("Signup failed");
    }
  };

  const logout = async () => {
    try {
      await storage.removeItem("auth_token");
      await storage.removeItem("auth_user");
      setToken(null);
      setUser(null);
    } catch (error) {
      console.error("Error during logout:", error);
    }
  };

  const updateFcmToken = async (fcmToken: string) => {
    if (!user || !token) return;
    try {
      // Save update to local profile cache
      const updatedUser = { ...user, fcmToken };
      await storage.setItem("auth_user", JSON.stringify(updatedUser));
      setUser(updatedUser);
    } catch (error) {
      console.error("Error updating local FCM token state:", error);
    }
  };

  return (
    <AuthContext.Provider value={{ user, token, loading, login, signup, logout, updateFcmToken }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
};

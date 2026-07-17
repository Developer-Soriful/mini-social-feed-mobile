import { createContext, useContext, useState, useEffect } from "react";
import { storage } from "../utils/storage";
import { apiClient, setLogoutCallback } from "../services/api/apiClient";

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
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [loading, setLoading] = useState<boolean>(true);

  // Load active session from storage on app mount
  useEffect(() => {
    // Sync React Auth State with API client's automatic 401 unauthorized logout
    setLogoutCallback(() => {
      setToken(null);
      setUser(null);
    });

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
      } finally {
        setLoading(false);
      }
    };

    loadStorageData();
  }, []);

  const login = async (email: string, password: string, fcmToken?: string) => {
    try {
      const response = await apiClient.post("/auth/login", {
        email,
        password,
        fcmToken,
      });

      const { token: jwtToken, user: userData } = response.data.data;

      await storage.setItem("auth_token", jwtToken);
      await storage.setItem("auth_user", JSON.stringify(userData));

      setToken(jwtToken);
      setUser(userData);
    } catch (error: any) {
      console.warn("Login request failed:", error);
      let errorMsg = "Login failed. Please check your credentials.";
      if (error.response?.data?.message) {
        errorMsg = error.response.data.message;
      } else if (error.message === "Network Error") {
        errorMsg = "Cannot connect to the server. Ensure the backend is running and reachable on your network.";
      } else if (error.message) {
        errorMsg = error.message;
      }
      throw new Error(errorMsg);
    }
  };

  const signup = async (username: string, email: string, password: string, fcmToken?: string) => {
    try {
      const response = await apiClient.post("/auth/signup", {
        username,
        email,
        password,
        fcmToken,
      });

      const { token: jwtToken, user: userData } = response.data.data;

      await storage.setItem("auth_token", jwtToken);
      await storage.setItem("auth_user", JSON.stringify(userData));

      setToken(jwtToken);
      setUser(userData);
    } catch (error: any) {
      console.warn("Signup request failed:", error);
      let errorMsg = "Signup failed. Please try again.";
      if (error.response?.data?.message) {
        errorMsg = error.response.data.message;
      } else if (error.message === "Network Error") {
        errorMsg = "Cannot connect to the server. Ensure the backend is running and reachable on your network.";
      } else if (error.message) {
        errorMsg = error.message;
      }
      throw new Error(errorMsg);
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

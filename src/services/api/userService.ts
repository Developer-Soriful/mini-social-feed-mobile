/**
 * userService — API layer for user profile operations.
 *
 * Responsibilities:
 *  - Fetch the authenticated user's profile
 *  - Update mutable profile fields (username, bio)
 *
 * All network concerns are centralised here; consumers never import apiClient directly.
 */

import { apiClient } from "./apiClient";

// ─── Domain Types ────────────────────────────────────────────────────────────

export interface UserProfile {
  id: string;
  username: string;
  email: string;
  bio?: string;
  headline?: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface UpdateProfilePayload {
  username?: string;
  bio?: string;
  headline?: string;
}

// ─── Service ─────────────────────────────────────────────────────────────────

export const userService = {
  /**
   * GET /users/profile
   * Returns the authenticated user's full profile.
   */
  getProfile: async (): Promise<UserProfile> => {
    const response = await apiClient.get("/users/profile");
    return response.data.data;
  },

  /**
   * PATCH /users/profile
   * Updates mutable profile fields. Sends only the provided fields.
   */
  updateProfile: async (payload: UpdateProfilePayload): Promise<UserProfile> => {
    const response = await apiClient.patch("/users/profile", payload);
    return response.data.data;
  },
};

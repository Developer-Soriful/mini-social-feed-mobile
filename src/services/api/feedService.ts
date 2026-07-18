export interface PostAuthor {
  _id: string;
  username: string;
  email: string;
  headline?: string;
  fcmToken?: string;
}

export interface Post {
  _id: string;
  text: string;
  author: PostAuthor;
  likesCount: number;
  commentsCount: number;
  isLiked: boolean;   // persisted: true if the requesting user has liked this post
  createdAt: string;
  updatedAt: string;
}

export interface Comment {
  _id: string;
  userId: {
    _id: string;
    username: string;
    email: string;
  } | any;
  postId: string;
  text: string;
  createdAt: string;
  updatedAt: string;
}

import { apiClient } from "./apiClient";

export const feedService = {
  getFeed: async (page = 1, limit = 10, username?: string, strict?: boolean): Promise<{ posts: Post[]; total: number; page: number; limit: number }> => {
    const response = await apiClient.get("/posts", {
      params: { page, limit, username, strict },
    });
    return response.data.data;
  },

  createPost: async (text: string): Promise<Post> => {
    const response = await apiClient.post("/posts", { text });
    return response.data.data;
  },

  toggleLike: async (postId: string): Promise<{ liked: boolean }> => {
    const response = await apiClient.post(`/posts/${postId}/like`);
    return response.data.data;
  },

  addComment: async (postId: string, text: string): Promise<Comment> => {
    const response = await apiClient.post(`/posts/${postId}/comment`, { text });
    return response.data.data;
  },

  getComments: async (postId: string): Promise<Comment[]> => {
    const response = await apiClient.get(`/posts/${postId}/comments`);
    return response.data.data;
  },

  updatePost: async (postId: string, text: string): Promise<Post> => {
    const response = await apiClient.put(`/posts/${postId}`, { text });
    return response.data.data;
  },

  deletePost: async (postId: string): Promise<void> => {
    await apiClient.delete(`/posts/${postId}`);
  }
};

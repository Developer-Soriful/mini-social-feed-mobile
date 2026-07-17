export interface PostAuthor {
  _id: string;
  username: string;
  email: string;
  fcmToken?: string;
}

export interface Post {
  _id: string;
  text: string;
  author: PostAuthor;
  likesCount: number;
  commentsCount: number;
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

// Local mock data cache for review mode
let mockPosts: Post[] = [
  {
    _id: "post-1",
    text: "Building a production-grade React Native app using Expo and clean architecture! 🚀",
    author: { _id: "author-1", username: "alex", email: "alex@example.com" },
    likesCount: 12,
    commentsCount: 2,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
  {
    _id: "post-2",
    text: "Just completed the Express/TS backend. Clean architecture makes scaling simple.",
    author: { _id: "author-2", username: "sarah", email: "sarah@example.com" },
    likesCount: 8,
    commentsCount: 1,
    createdAt: new Date(Date.now() - 3600000).toISOString(),
    updatedAt: new Date(Date.now() - 3600000).toISOString(),
  },
  {
    _id: "post-3",
    text: "Reviewing the mobile app UI/UX system today. Stripe-like clean theme looks gorgeous!",
    author: { _id: "author-3", username: "dev_john", email: "john@example.com" },
    likesCount: 15,
    commentsCount: 0,
    createdAt: new Date(Date.now() - 7200000).toISOString(),
    updatedAt: new Date(Date.now() - 7200000).toISOString(),
  }
];

let mockComments: Record<string, Comment[]> = {
  "post-1": [
    {
      _id: "comment-1",
      userId: { _id: "user-comment-1", username: "sophia", email: "sophia@example.com" },
      postId: "post-1",
      text: "This looks amazing!",
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    },
    {
      _id: "comment-2",
      userId: { _id: "user-comment-2", username: "liam", email: "liam@example.com" },
      postId: "post-1",
      text: "Agreed, the typography looks great.",
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    }
  ],
  "post-2": [
    {
      _id: "comment-3",
      userId: { _id: "user-comment-1", username: "sophia", email: "sophia@example.com" },
      postId: "post-2",
      text: "Clean architecture repositories are indeed highly maintainable.",
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    }
  ]
};

export const feedService = {
  getFeed: async (page = 1, limit = 10, username?: string): Promise<{ posts: Post[]; total: number; page: number; limit: number }> => {
    // Simulate delay
    await new Promise((resolve) => setTimeout(resolve, 800));

    let filteredPosts = [...mockPosts];
    if (username && username.trim().length > 0) {
      const search = username.trim().toLowerCase();
      filteredPosts = filteredPosts.filter((post) => 
        post.author?.username?.toLowerCase().includes(search)
      );
    }

    // Sort newest first
    filteredPosts.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

    const startIndex = (page - 1) * limit;
    const paginatedPosts = filteredPosts.slice(startIndex, startIndex + limit);

    return {
      posts: paginatedPosts,
      total: filteredPosts.length,
      page,
      limit,
    };
  },

  createPost: async (text: string): Promise<Post> => {
    await new Promise((resolve) => setTimeout(resolve, 500));

    const newPost: Post = {
      _id: `post-${Date.now()}`,
      text,
      author: { _id: "mock-user-id", username: "guestuser", email: "guest@example.com" },
      likesCount: 0,
      commentsCount: 0,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    // Prepend to posts list
    mockPosts = [newPost, ...mockPosts];
    return newPost;
  },

  toggleLike: async (postId: string): Promise<{ liked: boolean }> => {
    await new Promise((resolve) => setTimeout(resolve, 200));

    let liked = false;
    mockPosts = mockPosts.map((post) => {
      if (post._id === postId) {
        // Toggle likes
        const isCurrentlyLiked = (post as any).isLikedLocal;
        const newLikesCount = isCurrentlyLiked ? post.likesCount - 1 : post.likesCount + 1;
        liked = !isCurrentlyLiked;
        return {
          ...post,
          likesCount: newLikesCount,
          isLikedLocal: liked,
        } as any;
      }
      return post;
    });

    return { liked };
  },

  addComment: async (postId: string, text: string): Promise<Comment> => {
    await new Promise((resolve) => setTimeout(resolve, 300));

    // If text is empty, treat as fetch comments request (fallback helper)
    if (!text) {
      const list = mockComments[postId] || [];
      return list[0] || ({} as Comment);
    }

    const newComment: Comment = {
      _id: `comment-${Date.now()}`,
      userId: { _id: "mock-user-id", username: "guestuser", email: "guest@example.com" },
      postId,
      text,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    if (!mockComments[postId]) {
      mockComments[postId] = [];
    }

    mockComments[postId] = [newComment, ...mockComments[postId]];

    // Increment count on post
    mockPosts = mockPosts.map((post) => {
      if (post._id === postId) {
        return {
          ...post,
          commentsCount: post.commentsCount + 1,
        };
      }
      return post;
    });

    return newComment;
  },

  // Helper to get all comments for a post
  getComments: async (postId: string): Promise<Comment[]> => {
    await new Promise((resolve) => setTimeout(resolve, 400));
    return mockComments[postId] || [];
  }
};

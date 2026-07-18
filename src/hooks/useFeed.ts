import { useState, useEffect, useCallback, useRef } from "react";
import { Alert } from "react-native";
import { feedService, Post } from "../services/api/feedService";
import { getCleanErrorMessage } from "../services/api/apiClient";

export const useFeed = (fetchNotificationsCount?: () => void) => {
  const [posts, setPosts] = useState<Post[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);

  // Search Filter state
  const [usernameFilter, setUsernameFilter] = useState("");
  const [committedFilter, setCommittedFilter] = useState("");
  const committedFilterRef = useRef("");

  // Edit post state
  const [editModalVisible, setEditModalVisible] = useState(false);
  const [editingPost, setEditingPost] = useState<Post | null>(null);
  const [editText, setEditText] = useState("");
  const [editSubmitting, setEditSubmitting] = useState(false);

  const fetchFeed = useCallback(
    async (pageNum: number, shouldRefresh = false, filterOverride?: string) => {
      const filter = filterOverride !== undefined ? filterOverride : committedFilterRef.current;
      try {
        if (pageNum === 1 && !shouldRefresh && !filter) setLoading(true);
        const data = await feedService.getFeed(pageNum, 10, filter || undefined, filter ? true : false);

        if (shouldRefresh || pageNum === 1) {
          setPosts(data.posts);
        } else {
          setPosts((prev) => [...prev, ...data.posts]);
        }
        setHasMore(data.posts.length === 10);
      } catch (error) {
        console.warn("Error fetching feed:", error);
        Alert.alert("Feed Error", getCleanErrorMessage(error));
      } finally {
        setLoading(false);
        setRefreshing(false);
        setLoadingMore(false);
      }
    },
    []
  );

  // Initial feed load
  useEffect(() => {
    fetchFeed(1, true);
  }, [fetchFeed]);

  // Debounced search trigger
  useEffect(() => {
    const delayDebounceFn = setTimeout(() => {
      setCommittedFilter(usernameFilter.trim());
    }, 150);

    return () => clearTimeout(delayDebounceFn);
  }, [usernameFilter]);

  // Refetch on search commit
  useEffect(() => {
    committedFilterRef.current = committedFilter;
    setPage(1);
    fetchFeed(1, true, committedFilter);
  }, [committedFilter, fetchFeed]);

  const handleRefresh = useCallback(() => {
    setRefreshing(true);
    setPage(1);
    fetchFeed(1, true);
    if (fetchNotificationsCount) {
      fetchNotificationsCount();
    }
  }, [fetchFeed, fetchNotificationsCount]);

  const handleLoadMore = useCallback(() => {
    if (!hasMore || loadingMore || loading) return;
    const nextPage = page + 1;
    setPage(nextPage);
    setLoadingMore(true);
    fetchFeed(nextPage);
  }, [page, hasMore, loadingMore, loading, fetchFeed]);

  const handleLike = async (postId: string) => {
    // Optimistic UI update
    setPosts((prevPosts) =>
      prevPosts.map((post) => {
        if (post._id === postId) {
          return {
            ...post,
            likesCount: post.isLiked ? post.likesCount - 1 : post.likesCount + 1,
            isLiked: !post.isLiked,
          };
        }
        return post;
      })
    );

    try {
      await feedService.toggleLike(postId);
    } catch (error) {
      console.warn("Error liking post:", error);
      Alert.alert("Like Error", getCleanErrorMessage(error));
      // Revert on failure
      setPosts((prevPosts) =>
        prevPosts.map((post) => {
          if (post._id === postId) {
            return {
              ...post,
              likesCount: post.isLiked ? post.likesCount - 1 : post.likesCount + 1,
              isLiked: !post.isLiked,
            };
          }
          return post;
        })
      );
    }
  };

  const handleDeletePost = async (postId: string) => {
    try {
      await feedService.deletePost(postId);
      setPosts((prev) => prev.filter((p) => p._id !== postId));
      Alert.alert("Success", "Post deleted successfully!");
    } catch (e) {
      Alert.alert("Error", getCleanErrorMessage(e));
    }
  };

  const handleSaveEdit = async () => {
    if (!editingPost || !editText.trim()) return;
    setEditSubmitting(true);
    try {
      const updatedPost = await feedService.updatePost(editingPost._id, editText);
      setPosts((prev) =>
        prev.map((p) => (p._id === editingPost._id ? { ...p, text: updatedPost.text } : p))
      );
      setEditModalVisible(false);
      Alert.alert("Success", "Post updated successfully!");
    } catch (e) {
      Alert.alert("Error", getCleanErrorMessage(e));
    } finally {
      setEditSubmitting(false);
    }
  };

  const handleApplyFilter = () => {
    setCommittedFilter(usernameFilter.trim());
  };

  const handleClearFilter = () => {
    setUsernameFilter("");
    setCommittedFilter("");
  };

  return {
    posts,
    setPosts,
    loading,
    refreshing,
    loadingMore,
    hasMore,
    usernameFilter,
    setUsernameFilter,
    handleClearFilter,
    handleApplyFilter,
    handleRefresh,
    handleLoadMore,
    handleLike,
    handleDeletePost,
    handleSaveEdit,
    editModalVisible,
    setEditModalVisible,
    editingPost,
    setEditingPost,
    editText,
    setEditText,
    editSubmitting,
  };
};

import { useState, useEffect, useCallback, useRef } from "react";
import {
  StyleSheet,
  View,
  FlatList,
  TextInput,
  TouchableOpacity,
  ActivityIndicator,
  Modal,
  KeyboardAvoidingView,
  Platform,
  StatusBar,
  Alert,
} from "react-native";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { useAuth } from "../../providers/AuthProvider";
import { useTheme } from "../../providers/ThemeProvider";
import { Text } from "../../shared/components/ui/Text";
import { Button } from "../../shared/components/ui/Button";
import { Skeleton } from "../../shared/components/ui/Skeleton";
import { Card } from "../../shared/components/ui/Card";
import { feedService, Post, Comment } from "../../services/api/feedService";
import { getCleanErrorMessage } from "../../services/api/apiClient";
import { Ionicons } from "@expo/vector-icons";
import { notificationService, DBNotification } from "../../services/api/notificationService";

const getAvatarColor = (username: string) => {
  const colorsList = ["#0077B5", "#004182", "#313D4B", "#56687A", "#0084B1", "#02587F"];
  let sum = 0;
  for (let i = 0; i < username.length; i++) {
    sum += username.charCodeAt(i);
  }
  return colorsList[sum % colorsList.length];
};

export default function FeedScreen() {
  const { user } = useAuth();
  const { colors, tokens, isDark } = useTheme();
  const insets = useSafeAreaInsets();
  const router = useRouter();

  // Feed State
  const [posts, setPosts] = useState<Post[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);

  // submitted search term that drives the actual API call.
  const [usernameFilter, setUsernameFilter] = useState("");
  const [committedFilter, setCommittedFilter] = useState("");
  const committedFilterRef = useRef("");

  // Comments Modal State
  const [commentsModalVisible, setCommentsModalVisible] = useState(false);
  const [selectedPost, setSelectedPost] = useState<Post | null>(null);
  const [comments, setComments] = useState<Comment[]>([]);
  const [commentsLoading, setCommentsLoading] = useState(false);
  const [newCommentText, setNewCommentText] = useState("");
  const [commentSubmitting, setCommentSubmitting] = useState(false);

  // Edit Post State
  const [editModalVisible, setEditModalVisible] = useState(false);
  const [editingPost, setEditingPost] = useState<Post | null>(null);
  const [editText, setEditText] = useState("");
  const [editSubmitting, setEditSubmitting] = useState(false);

  const handlePostOptions = (post: Post) => {
    Alert.alert(
      "Manage Post",
      "Choose an action for this post:",
      [
        {
          text: "Edit Post",
          onPress: () => {
            setEditingPost(post);
            setEditText(post.text);
            setEditModalVisible(true);
          },
        },
        {
          text: "Delete Post",
          style: "destructive",
          onPress: () => confirmDeletePost(post),
        },
        {
          text: "Cancel",
          style: "cancel",
        },
      ]
    );
  };

  const confirmDeletePost = (post: Post) => {
    Alert.alert(
      "Delete Post",
      "Are you sure you want to delete this post? This action cannot be undone.",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Delete",
          style: "destructive",
          onPress: () => handleDeletePost(post._id)
        }
      ]
    );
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
      setPosts((prev) => prev.map((p) => p._id === editingPost._id ? { ...p, text: updatedPost.text } : p));
      setEditModalVisible(false);
      Alert.alert("Success", "Post updated successfully!");
    } catch (e) {
      Alert.alert("Error", getCleanErrorMessage(e));
    } finally {
      setEditSubmitting(false);
    }
  };

  // Notifications State
  const [notificationsModalVisible, setNotificationsModalVisible] = useState(false);
  const [notifications, setNotifications] = useState<DBNotification[]>([]);
  const [notificationsLoading, setNotificationsLoading] = useState(false);

  const fetchNotificationsCount = async () => {
    try {
      const list = await notificationService.getNotifications();
      setNotifications(list);
    } catch (e) {
      console.warn("Error fetching notifications count:", e);
    }
  };

  useEffect(() => {
    fetchNotificationsCount();
    // Poll for notifications count every 30 seconds
    const interval = setInterval(fetchNotificationsCount, 30000);
    return () => clearInterval(interval);
  }, []);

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

  const fetchFeed = useCallback(
    async (pageNum: number, shouldRefresh = false, filterOverride?: string) => {
      const filter = filterOverride !== undefined ? filterOverride : committedFilterRef.current;
      try {
        if (pageNum === 1 && !shouldRefresh) setLoading(true);
        const data = await feedService.getFeed(pageNum, 10, filter || undefined);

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

  useEffect(() => {
    fetchFeed(1, true);
  }, [fetchFeed]);

  // Refetch whenever the committed search filter changes
  useEffect(() => {
    committedFilterRef.current = committedFilter;
    setPage(1);
    fetchFeed(1, true, committedFilter);
  }, [committedFilter, fetchFeed]);

  const handleRefresh = () => {
    setRefreshing(true);
    setPage(1);
    fetchFeed(1, true);
    fetchNotificationsCount();
  };

  const handleLoadMore = () => {
    if (!hasMore || loadingMore || loading) return;
    const nextPage = page + 1;
    setPage(nextPage);
    setLoadingMore(true);
    fetchFeed(nextPage);
  };

  const handleApplyFilter = () => {
    const trimmed = usernameFilter.trim();
    setCommittedFilter(trimmed);
  };

  const handleClearFilter = () => {
    setUsernameFilter("");
    setCommittedFilter("");
  };

  const handleLike = async (postId: string) => {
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
      // Revert optimistic update on failure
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

  const handleOpenComments = async (post: Post) => {
    setSelectedPost(post);
    setCommentsModalVisible(true);
    setCommentsLoading(true);
    setComments([]);

    try {
      const list = await feedService.getComments(post._id);
      setComments(list);
    } catch (e) {
      console.warn("Error fetching comments:", e);
      Alert.alert("Comments Error", getCleanErrorMessage(e));
    } finally {
      setCommentsLoading(false);
    }
  };

  const handleAddComment = async () => {
    if (!selectedPost || !newCommentText.trim()) return;

    setCommentSubmitting(true);
    try {
      const comment = await feedService.addComment(selectedPost._id, newCommentText);
      setComments((prev) => [comment, ...prev]);

      setPosts((prevPosts) =>
        prevPosts.map((post) => {
          if (post._id === selectedPost._id) {
            return {
              ...post,
              commentsCount: post.commentsCount + 1,
            };
          }
          return post;
        })
      );

      setNewCommentText("");
    } catch (error) {
      console.warn("Error adding comment:", error);
      Alert.alert("Comment Error", getCleanErrorMessage(error));
    } finally {
      setCommentSubmitting(false);
    }
  };

  const renderPost = ({ item }: { item: Post }) => {
    const isLiked = item.isLiked;
    const authorName = item.author?.username || "anonymous";
    const avatarCol = getAvatarColor(authorName);

    return (
      <Card style={styles.linkedinCard} variant="outlined">
        {/* Post header containing User Details & Headline */}
        <View style={styles.postHeader}>
          <TouchableOpacity
            activeOpacity={0.85}
            onPress={() => router.push(`/post/${item._id}` as any)}
            style={{ flexDirection: "row", flex: 1, alignItems: "center" }}
          >
            <View style={[styles.avatarCircle, { backgroundColor: avatarCol }]}>
              <Text variant="subheading" weight="bold" style={styles.avatarText}>
                {authorName.substring(0, 1).toUpperCase()}
              </Text>
            </View>
            <View style={styles.metaColumn}>
              <Text variant="body" weight="bold" style={styles.username}>
                {authorName}
              </Text>
              {!!item.author?.headline && (
                <Text
                  variant="caption"
                  color="textSecondary"
                  style={styles.headline}
                  numberOfLines={1}
                >
                  {item.author.headline}
                </Text>
              )}
              <Text variant="caption" color="textSecondary">
                {new Date(item.createdAt).toLocaleDateString()}
              </Text>
            </View>
          </TouchableOpacity>

          {/* Post Options Menu Trigger for own posts */}
          {item.author?._id === user?.id && (
            <TouchableOpacity
              style={styles.postMenuBtn}
              onPress={() => handlePostOptions(item)}
            >
              <Ionicons name="ellipsis-horizontal" size={20} color={colors.textSecondary} />
            </TouchableOpacity>
          )}
        </View>

        {/* Clickable Text body */}
        <TouchableOpacity
          activeOpacity={0.85}
          onPress={() => router.push(`/post/${item._id}` as any)}
        >
          <Text variant="body" style={[styles.postText, { color: colors.textPrimary }]}>
            {item.text}
          </Text>
        </TouchableOpacity>

        {/* Social Counts Line */}
        <View style={[styles.countsLine, { borderBottomColor: colors.border }]}>
          <View style={styles.likeCountRow}>
            {item.likesCount > 0 && (
              <>
                <Ionicons name="thumbs-up" size={12} color={colors.primary} />
                <Text variant="caption" color="textSecondary" style={{ marginLeft: 4 }}>
                  {item.likesCount}
                </Text>
              </>
            )}
          </View>
          <View>
            {item.commentsCount > 0 && (
              <Text variant="caption" color="textSecondary">
                {item.commentsCount} {item.commentsCount === 1 ? "comment" : "comments"}
              </Text>
            )}
          </View>
        </View>

        {/* LinkedIn-style Interactive actions row */}
        <View style={styles.actionsRow}>
          <TouchableOpacity
            activeOpacity={tokens.opacity.active}
            style={styles.actionBtn}
            onPress={() => handleLike(item._id)}
          >
            <Ionicons
              name={isLiked ? "thumbs-up" : "thumbs-up-outline"}
              size={18}
              color={isLiked ? colors.primary : colors.textSecondary}
            />
            <Text variant="caption" color={isLiked ? "primary" : "textSecondary"} weight="bold" style={styles.actionText}>
              Like
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            activeOpacity={tokens.opacity.active}
            style={styles.actionBtn}
            onPress={() => handleOpenComments(item)}
          >
            <Ionicons name="chatbubble-ellipses-outline" size={17} color={colors.textSecondary} />
            <Text variant="caption" color="textSecondary" weight="bold" style={styles.actionText}>
              Comment
            </Text>
          </TouchableOpacity>
        </View>
      </Card>
    );
  };

  const renderHeader = () => (
    <View style={[styles.header, { borderBottomColor: colors.border, backgroundColor: colors.surface }]}>
      <View style={styles.topRow}>
        <View style={styles.searchBarContainer}>
          <View style={[styles.searchField, { backgroundColor: colors.background, borderColor: colors.border }]}>
            <Ionicons name="search" size={16} color={colors.textSecondary} style={{ marginRight: 8 }} />
            <TextInput
              placeholder="Search by username..."
              placeholderTextColor={colors.placeholder}
              style={[styles.searchInput, { color: colors.textPrimary }]}
              value={usernameFilter}
              onChangeText={setUsernameFilter}
              onSubmitEditing={handleApplyFilter}
              returnKeyType="search"
              autoCapitalize="none"
              autoCorrect={false}
            />
            {usernameFilter ? (
              <TouchableOpacity onPress={handleClearFilter} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
                <Ionicons name="close-circle" size={16} color={colors.textSecondary} />
              </TouchableOpacity>
            ) : null}
          </View>
        </View>

        {/* Notifications Bell Button */}
        <TouchableOpacity
          activeOpacity={tokens.opacity.active}
          onPress={handleOpenNotifications}
          style={[styles.notificationsBtn]}
        >
          <Ionicons name="notifications" size={22} color={colors.textSecondary} />
          {notifications.some((n) => !n.isRead) && (
            <View style={[styles.badgeIndicator, { backgroundColor: colors.error }]} />
          )}
        </TouchableOpacity>
      </View>
    </View>
  );

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]} edges={["top", "left", "right"]}>
      <StatusBar barStyle={isDark ? "light-content" : "dark-content"} />
      {renderHeader()}

      {loading && posts.length === 0 ? (
        <View style={{ padding: 12 }}>
          <Skeleton height={180} borderRadius={8} style={{ marginBottom: 12 }} />
          <Skeleton height={180} borderRadius={8} style={{ marginBottom: 12 }} />
        </View>
      ) : (
        <FlatList
          data={posts}
          renderItem={renderPost}
          keyExtractor={(item) => item._id}
          contentContainerStyle={styles.listContainer}
          refreshing={refreshing}
          onRefresh={handleRefresh}
          onEndReached={handleLoadMore}
          onEndReachedThreshold={0.4}
          ListFooterComponent={
            loadingMore ? <ActivityIndicator size="small" color={colors.primary} style={{ margin: 20 }} /> : null
          }
          ListEmptyComponent={
            <View style={styles.emptyState}>
              <Ionicons name="newspaper-outline" size={40} color={colors.textDisabled} />
              <Text variant="subheading" color="textSecondary" style={{ marginTop: 12 }}>
                No updates available.
              </Text>
            </View>
          }
        />
      )}

      {/* Discussion Modal */}
      <Modal visible={commentsModalVisible} animationType="slide" transparent>
        <KeyboardAvoidingView
          behavior={Platform.OS === "ios" ? "padding" : "padding"}
          style={styles.modalOverlay}
        >
          <TouchableOpacity
            activeOpacity={1}
            style={styles.backdrop}
            onPress={() => setCommentsModalVisible(false)}
          />
          <View style={[styles.modalContent, { backgroundColor: colors.surface, paddingBottom: Math.max(insets.bottom, 16) }]}>
            <View style={[styles.sheetHandle, { backgroundColor: colors.border }]} />

            <View style={styles.modalHeader}>
              <Text variant="heading" weight="bold">Comments</Text>
              <TouchableOpacity onPress={() => setCommentsModalVisible(false)}>
                <Ionicons name="close" size={22} color={colors.textPrimary} />
              </TouchableOpacity>
            </View>

            <View style={styles.modalBody}>
              {commentsLoading ? (
                <ActivityIndicator size="large" color={colors.primary} style={{ margin: 32 }} />
              ) : (
                <FlatList
                  data={comments}
                  keyExtractor={(item, index) => index.toString()}
                  renderItem={({ item }) => {
                    const cAuthor = item.userId?.username || "guestuser";
                    return (
                      <View style={[styles.commentItem, { borderBottomColor: colors.border }]}>
                        <View style={[styles.commentAvatar, { backgroundColor: getAvatarColor(cAuthor) }]}>
                          <Text variant="caption" weight="bold" style={styles.avatarText}>
                            {cAuthor.substring(0, 1).toUpperCase()}
                          </Text>
                        </View>
                        <View style={styles.commentContent}>
                          <Text variant="body" weight="bold">@{cAuthor}</Text>
                          <Text variant="caption" color="textSecondary">Member of Mini Social</Text>
                          <Text variant="body" color="textPrimary" style={{ marginTop: 4 }}>{item.text}</Text>
                        </View>
                      </View>
                    );
                  }}
                  ListEmptyComponent={
                    <View style={styles.emptyComments}>
                      <Text color="textSecondary">Be the first to comment on this update!</Text>
                    </View>
                  }
                />
              )}
            </View>

            <View style={[styles.commentInputContainer, { borderTopColor: colors.border, backgroundColor: colors.surface, paddingBottom: 0 }]}>
              <TextInput
                placeholder="Add a comment..."
                placeholderTextColor={colors.placeholder}
                style={[styles.commentInput, { color: colors.textPrimary, borderColor: colors.border, backgroundColor: colors.background }]}
                value={newCommentText}
                onChangeText={setNewCommentText}
                maxLength={280}
              />
              <Button
                title="Post"
                onPress={handleAddComment}
                loading={commentSubmitting}
                disabled={!newCommentText.trim()}
                style={styles.commentSendButton}
              />
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      {/* Edit Post Modal */}
      <Modal visible={editModalVisible} animationType="fade" transparent>
        <KeyboardAvoidingView
          behavior={Platform.OS === "ios" ? "padding" : "padding"}
          style={styles.modalOverlay}
        >
          <TouchableOpacity activeOpacity={1} style={styles.backdrop} onPress={() => setEditModalVisible(false)} />
          <View style={[styles.modalContent, { backgroundColor: colors.surface, height: 260 }]}>
            <View style={[styles.sheetHandle, { backgroundColor: colors.border }]} />
            <View style={styles.modalHeader}>
              <Text variant="heading" weight="bold">Edit Post</Text>
              <TouchableOpacity onPress={() => setEditModalVisible(false)}>
                <Ionicons name="close" size={22} color={colors.textPrimary} />
              </TouchableOpacity>
            </View>

            <TextInput
              multiline
              maxLength={500}
              placeholder="Update your post content..."
              placeholderTextColor={colors.placeholder}
              style={[styles.editInput, { color: colors.textPrimary, borderColor: colors.border, backgroundColor: colors.background }]}
              value={editText}
              onChangeText={setEditText}
            />

            <View style={styles.editActionRow}>
              <Button
                title="Save Changes"
                onPress={handleSaveEdit}
                loading={editSubmitting}
                disabled={!editText.trim() || editSubmitting}
                style={{ flex: 1 }}
              />
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      {/* Notifications Modal */}
      <Modal visible={notificationsModalVisible} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <TouchableOpacity
            activeOpacity={1}
            style={styles.backdrop}
            onPress={() => setNotificationsModalVisible(false)}
          />
          <View style={[styles.modalContent, { backgroundColor: colors.surface, paddingBottom: Math.max(insets.bottom, 16) }]}>
            <View style={[styles.sheetHandle, { backgroundColor: colors.border }]} />

            <View style={styles.modalHeader}>
              <Text variant="heading" weight="bold">Notifications</Text>
              <TouchableOpacity onPress={() => setNotificationsModalVisible(false)}>
                <Ionicons name="close" size={22} color={colors.textPrimary} />
              </TouchableOpacity>
            </View>

            <View style={styles.modalBody}>
              {notificationsLoading ? (
                <ActivityIndicator size="large" color={colors.primary} style={{ margin: 32 }} />
              ) : (
                <FlatList
                  data={notifications}
                  keyExtractor={(item) => item._id}
                  renderItem={({ item }) => (
                    <View style={[styles.commentItem, { borderBottomColor: colors.border, paddingVertical: 14, flexDirection: "row", alignItems: "center" }]}>
                      <TouchableOpacity
                        activeOpacity={0.7}
                        onPress={() => handlePressNotification(item)}
                        style={{ flexDirection: "row", flex: 1, alignItems: "center", opacity: item.isRead ? 0.7 : 1 }}
                      >
                        <View style={[styles.commentAvatar, { backgroundColor: colors.primary }]}>
                          <Ionicons name={item.type === "like" ? "thumbs-up" : "chatbubble-ellipses"} size={16} color="#FFFFFF" />
                        </View>
                        <View style={styles.commentContent}>
                          <Text variant="body" weight="bold">{item.type === "like" ? "New Like! ❤️" : "New Comment! 💬"}</Text>
                          <Text variant="body" color="textSecondary" style={{ marginTop: 2 }} numberOfLines={2}>{item.text}</Text>
                          <Text variant="caption" color="textDisabled" style={{ marginTop: 4 }}>{new Date(item.createdAt || "").toLocaleString()}</Text>
                        </View>
                      </TouchableOpacity>

                      <TouchableOpacity
                        onPress={() => handleDeleteNotification(item._id)}
                        style={{ padding: 8 }}
                      >
                        <Ionicons name="trash-outline" size={18} color={colors.error} />
                      </TouchableOpacity>
                    </View>
                  )}
                  ListEmptyComponent={
                    <View style={styles.emptyComments}>
                      <Text color="textSecondary">No notifications yet.</Text>
                    </View>
                  }
                />
              )}
            </View>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderBottomWidth: 1,
  },
  topRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  searchBarContainer: {
    flex: 1,
    marginRight: 12,
  },
  searchField: {
    flexDirection: "row",
    alignItems: "center",
    borderWidth: 1,
    borderRadius: 4,
    paddingHorizontal: 10,
    height: 36,
  },
  searchInput: {
    flex: 1,
    fontSize: 14,
    height: "100%",
    padding: 0,
  },
  notificationsBtn: {
    padding: 4,
    position: "relative",
  },
  badgeIndicator: {
    position: "absolute",
    top: 2,
    right: 2,
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  listContainer: {
    padding: 8,
  },
  linkedinCard: {
    marginBottom: 8,
    padding: 12,
    borderRadius: 8,
  },
  postHeader: {
    flexDirection: "row",
    marginBottom: 10,
  },
  avatarCircle: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: "center",
    justifyContent: "center",
  },
  avatarText: {
    color: "#FFFFFF",
  },
  metaColumn: {
    marginLeft: 12,
    justifyContent: "center",
    flex: 1,
  },
  username: {
    fontSize: 14,
  },
  headline: {
    fontSize: 12,
    lineHeight: 16,
    marginTop: 2,
  },
  postText: {
    fontSize: 14,
    lineHeight: 20,
    marginBottom: 10,
  },
  countsLine: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingBottom: 8,
    borderBottomWidth: 1,
    marginBottom: 8,
  },
  likeCountRow: {
    flexDirection: "row",
    alignItems: "center",
  },
  actionsRow: {
    flexDirection: "row",
    justifyContent: "space-around",
    paddingTop: 4,
  },
  actionBtn: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 6,
    paddingHorizontal: 16,
  },
  actionText: {
    marginLeft: 8,
  },
  emptyState: {
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 80,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.5)",
    justifyContent: "flex-end",
  },
  backdrop: {
    flex: 1,
  },
  modalContent: {
    height: "65%",
    borderTopLeftRadius: 16,
    borderTopRightRadius: 16,
    padding: 16,
    paddingTop: 8,
  },
  sheetHandle: {
    width: 40,
    height: 4,
    borderRadius: 2,
    alignSelf: "center",
    marginBottom: 12,
  },
  modalHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 16,
  },
  modalBody: {
    flex: 1,
  },
  commentItem: {
    flexDirection: "row",
    paddingVertical: 12,
    borderBottomWidth: 1,
  },
  commentAvatar: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: "center",
    justifyContent: "center",
    marginRight: 12,
  },
  commentContent: {
    flex: 1,
  },
  emptyComments: {
    alignItems: "center",
    paddingVertical: 40,
  },
  commentInputContainer: {
    borderTopWidth: 1,
    paddingTop: 12,
    paddingBottom: Platform.OS === "ios" ? 12 : 0,
    flexDirection: "row",
    alignItems: "center",
  },
  commentInput: {
    flex: 1,
    borderWidth: 1,
    borderRadius: 4,
    height: 40,
    paddingHorizontal: 12,
    marginRight: 10,
    fontSize: 14,
  },
  commentSendButton: {
    height: 40,
    borderRadius: 4,
  },
  postMenuBtn: {
    padding: 8,
    marginTop: -16,
    marginRight: -8,
  },
  editInput: {
    borderWidth: 1,
    borderRadius: 8,
    padding: 12,
    fontSize: 15,
    height: 110,
    textAlignVertical: "top",
    marginBottom: 16,
  },
  editActionRow: {
    flexDirection: "row",
    alignItems: "center",
  },
});

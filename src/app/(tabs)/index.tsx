import { useState, useCallback } from "react";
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
import { useFeed } from "../../hooks/useFeed";
import { useNotifications } from "../../hooks/useNotifications";
import { useResponsive } from "../../hooks/useResponsive";

const getAvatarColor = (username: string) => {
  const colorsList = ["#0077B5", "#004182", "#313D4B", "#56687A", "#0084B1", "#02587F"];
  let sum = 0;
  for (let i = 0; i < username.length; i++) sum += username.charCodeAt(i);
  return colorsList[sum % colorsList.length];
};

export default function FeedScreen() {
  const { user } = useAuth();
  const { colors, tokens, isDark } = useTheme();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { isTablet, contentWidth, avatarSize, fontSize } = useResponsive();

  const {
    notifications,
    notificationsLoading,
    notificationsModalVisible,
    setNotificationsModalVisible,
    fetchNotificationsCount,
    handleOpenNotifications,
    handlePressNotification,
    handleDeleteNotification,
  } = useNotifications();

  const {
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
  } = useFeed(fetchNotificationsCount);

  const [commentsModalVisible, setCommentsModalVisible] = useState(false);
  const [selectedPost, setSelectedPost] = useState<Post | null>(null);
  const [comments, setComments] = useState<Comment[]>([]);
  const [commentsLoading, setCommentsLoading] = useState(false);
  const [newCommentText, setNewCommentText] = useState("");
  const [commentSubmitting, setCommentSubmitting] = useState(false);

  const handlePostOptions = (post: Post) => {
    Alert.alert("Manage Post", "Choose an action for this post:", [
      { text: "Edit Post", onPress: () => { setEditingPost(post); setEditText(post.text); setEditModalVisible(true); } },
      { text: "Delete Post", style: "destructive", onPress: () => confirmDeletePost(post) },
      { text: "Cancel", style: "cancel" },
    ]);
  };

  const confirmDeletePost = (post: Post) => {
    Alert.alert("Delete Post", "Are you sure you want to delete this post? This action cannot be undone.", [
      { text: "Cancel", style: "cancel" },
      { text: "Delete", style: "destructive", onPress: () => handleDeletePost(post._id) },
    ]);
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
        prevPosts.map((p) =>
          p._id === selectedPost._id ? { ...p, commentsCount: p.commentsCount + 1 } : p
        )
      );
      setNewCommentText("");
    } catch (error) {
      Alert.alert("Comment Error", getCleanErrorMessage(error));
    } finally {
      setCommentSubmitting(false);
    }
  };

  // Modal sheet style — on tablet: centered card, on phone: bottom sheet
  const modalSheetStyle = isTablet
    ? [styles.modalContentTablet, { backgroundColor: colors.surface }]
    : [styles.modalContent, { backgroundColor: colors.surface, paddingBottom: Math.max(insets.bottom, 16) }];

  const renderPost = useCallback(({ item }: { item: Post }) => {
    const isLiked = item.isLiked;
    const authorName = item.author?.username || "anonymous";
    const avatarCol = getAvatarColor(authorName);
    const cardAvatarSize = isTablet ? 52 : 44;

    return (
      <Card style={[styles.linkedinCard, isTablet && styles.linkedinCardTablet]} variant="outlined">
        <View style={styles.postHeader}>
          <TouchableOpacity
            activeOpacity={0.85}
            onPress={() => router.push(`/post/${item._id}` as any)}
            style={{ flexDirection: "row", flex: 1, alignItems: "center" }}
          >
            <View style={[styles.avatarCircle, { backgroundColor: avatarCol, width: cardAvatarSize, height: cardAvatarSize, borderRadius: cardAvatarSize / 2 }]}>
              <Text variant="subheading" weight="bold" style={styles.avatarText}>
                {authorName.substring(0, 1).toUpperCase()}
              </Text>
            </View>
            <View style={styles.metaColumn}>
              <Text variant="body" weight="bold" style={[styles.username, isTablet && { fontSize: fontSize.body }]}>
                {authorName}
              </Text>
              {!!item.author?.headline && (
                <Text variant="caption" color="textSecondary" style={styles.headline} numberOfLines={1}>
                  {item.author.headline}
                </Text>
              )}
              <Text variant="caption" color="textSecondary">
                {new Date(item.createdAt).toLocaleDateString()}
              </Text>
            </View>
          </TouchableOpacity>
          {item.author?._id === user?.id && (
            <TouchableOpacity style={styles.postMenuBtn} onPress={() => handlePostOptions(item)}>
              <Ionicons name="ellipsis-horizontal" size={20} color={colors.textSecondary} />
            </TouchableOpacity>
          )}
        </View>

        <TouchableOpacity activeOpacity={0.85} onPress={() => router.push(`/post/${item._id}` as any)}>
          <Text variant="body" style={[styles.postText, { color: colors.textPrimary, fontSize: isTablet ? 16 : 14, lineHeight: isTablet ? 24 : 20 }]}>
            {item.text}
          </Text>
        </TouchableOpacity>

        <View style={[styles.countsLine, { borderBottomColor: colors.border }]}>
          <View style={styles.likeCountRow}>
            {item.likesCount > 0 && (
              <>
                <Ionicons name="thumbs-up" size={12} color={colors.primary} />
                <Text variant="caption" color="textSecondary" style={{ marginLeft: 4 }}>{item.likesCount}</Text>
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

        <View style={styles.actionsRow}>
          <TouchableOpacity activeOpacity={tokens.opacity.active} style={styles.actionBtn} onPress={() => handleLike(item._id)}>
            <Ionicons name={isLiked ? "thumbs-up" : "thumbs-up-outline"} size={isTablet ? 20 : 18} color={isLiked ? colors.primary : colors.textSecondary} />
            <Text variant="caption" color={isLiked ? "primary" : "textSecondary"} weight="bold" style={styles.actionText}>Like</Text>
          </TouchableOpacity>
          <TouchableOpacity activeOpacity={tokens.opacity.active} style={styles.actionBtn} onPress={() => handleOpenComments(item)}>
            <Ionicons name="chatbubble-ellipses-outline" size={isTablet ? 19 : 17} color={colors.textSecondary} />
            <Text variant="caption" color="textSecondary" weight="bold" style={styles.actionText}>Comment</Text>
          </TouchableOpacity>
        </View>
      </Card>
    );
  }, [posts, isTablet, colors, user]);

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]} edges={["top", "left", "right"]}>
      <StatusBar barStyle={isDark ? "light-content" : "dark-content"} />

      {/* Header — centered on tablet */}
      <View style={[styles.header, { borderBottomColor: colors.border, backgroundColor: colors.surface }]}>
        <View style={[styles.topRow, isTablet && { maxWidth: contentWidth, width: contentWidth, alignSelf: "center" }]}>
          <View style={styles.searchBarContainer}>
            <View style={[styles.searchField, { backgroundColor: colors.background, borderColor: colors.border }]}>
              <Ionicons name="search" size={16} color={colors.textSecondary} style={{ marginRight: 8 }} />
              <TextInput
                placeholder="Search by username..."
                placeholderTextColor={colors.placeholder}
                style={[styles.searchInput, { color: colors.textPrimary, fontSize: isTablet ? 15 : 14 }]}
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
          <TouchableOpacity activeOpacity={tokens.opacity.active} onPress={handleOpenNotifications} style={styles.notificationsBtn}>
            <Ionicons name="notifications" size={isTablet ? 24 : 22} color={colors.textSecondary} />
            {notifications.some((n) => !n.isRead) && (
              <View style={[styles.badgeIndicator, { backgroundColor: colors.error }]} />
            )}
          </TouchableOpacity>
        </View>
      </View>

      {loading && posts.length === 0 ? (
        <View style={[{ padding: 12 }, isTablet && { alignItems: "center" }]}>
          <View style={isTablet ? { width: contentWidth } : undefined}>
            <Skeleton height={180} borderRadius={8} style={{ marginBottom: 12 }} />
            <Skeleton height={180} borderRadius={8} style={{ marginBottom: 12 }} />
            <Skeleton height={180} borderRadius={8} />
          </View>
        </View>
      ) : (
        <FlatList
          data={posts}
          renderItem={renderPost}
          keyExtractor={(item) => item._id}
          contentContainerStyle={[
            styles.listContainer,
            isTablet && { alignItems: "center", paddingHorizontal: 16 },
          ]}
          // On tablet: wrap each item in its own centered column
          style={styles.list}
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

      {/* Comments Modal */}
      <Modal visible={commentsModalVisible} animationType="slide" transparent>
        <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : "padding"} style={isTablet ? styles.modalOverlayTablet : styles.modalOverlay}>
          <TouchableOpacity activeOpacity={1} style={styles.backdrop} onPress={() => setCommentsModalVisible(false)} />
          <View style={modalSheetStyle}>
            {!isTablet && <View style={[styles.sheetHandle, { backgroundColor: colors.border }]} />}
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
            <View style={[styles.commentInputContainer, { borderTopColor: colors.border, backgroundColor: colors.surface }]}>
              <TextInput
                placeholder="Add a comment..."
                placeholderTextColor={colors.placeholder}
                style={[styles.commentInput, { color: colors.textPrimary, borderColor: colors.border, backgroundColor: colors.background }]}
                value={newCommentText}
                onChangeText={setNewCommentText}
                maxLength={280}
              />
              <Button title="Post" onPress={handleAddComment} loading={commentSubmitting} disabled={!newCommentText.trim()} style={styles.commentSendButton} />
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      {/* Edit Post Modal */}
      <Modal visible={editModalVisible} animationType="fade" transparent>
        <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : "padding"} style={isTablet ? styles.modalOverlayTablet : styles.modalOverlay}>
          <TouchableOpacity activeOpacity={1} style={styles.backdrop} onPress={() => setEditModalVisible(false)} />
          <View style={[isTablet ? styles.modalContentTablet : styles.modalContent, { backgroundColor: colors.surface, height: isTablet ? undefined : 260 }]}>
            {!isTablet && <View style={[styles.sheetHandle, { backgroundColor: colors.border }]} />}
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
              <Button title="Save Changes" onPress={handleSaveEdit} loading={editSubmitting} disabled={!editText.trim() || editSubmitting} style={{ flex: 1 }} />
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      {/* Notifications Modal */}
      <Modal visible={notificationsModalVisible} animationType="slide" transparent>
        <View style={isTablet ? styles.modalOverlayTablet : styles.modalOverlay}>
          <TouchableOpacity activeOpacity={1} style={styles.backdrop} onPress={() => setNotificationsModalVisible(false)} />
          <View style={[isTablet ? styles.modalContentTablet : styles.modalContent, { backgroundColor: colors.surface, paddingBottom: isTablet ? 16 : Math.max(insets.bottom, 16) }]}>
            {!isTablet && <View style={[styles.sheetHandle, { backgroundColor: colors.border }]} />}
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
                      <TouchableOpacity onPress={() => handleDeleteNotification(item._id)} style={{ padding: 8 }}>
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
  container: { flex: 1 },
  list: { flex: 1 },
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
  searchBarContainer: { flex: 1, marginRight: 12 },
  searchField: {
    flexDirection: "row",
    alignItems: "center",
    borderWidth: 1,
    borderRadius: 4,
    paddingHorizontal: 10,
    height: 40,
  },
  searchInput: { flex: 1, height: "100%", padding: 0 },
  notificationsBtn: { padding: 4, position: "relative" },
  badgeIndicator: { position: "absolute", top: 2, right: 2, width: 8, height: 8, borderRadius: 4 },
  listContainer: { padding: 8 },
  linkedinCard: { marginBottom: 8, padding: 12, borderRadius: 8 },
  linkedinCardTablet: { width: 680, borderRadius: 12, padding: 16, marginBottom: 10 },
  postHeader: { flexDirection: "row", marginBottom: 10 },
  avatarCircle: { alignItems: "center", justifyContent: "center" },
  avatarText: { color: "#FFFFFF" },
  metaColumn: { marginLeft: 12, justifyContent: "center", flex: 1 },
  username: { fontSize: 14 },
  headline: { fontSize: 12, lineHeight: 16, marginTop: 2 },
  postText: { marginBottom: 10 },
  countsLine: { flexDirection: "row", justifyContent: "space-between", paddingBottom: 8, borderBottomWidth: 1, marginBottom: 8 },
  likeCountRow: { flexDirection: "row", alignItems: "center" },
  actionsRow: { flexDirection: "row", justifyContent: "space-around", paddingTop: 4 },
  actionBtn: { flexDirection: "row", alignItems: "center", paddingVertical: 6, paddingHorizontal: 16 },
  actionText: { marginLeft: 8 },
  emptyState: { alignItems: "center", justifyContent: "center", paddingVertical: 80 },
  // Phone modals — bottom sheet
  modalOverlay: { flex: 1, backgroundColor: "rgba(0,0,0,0.5)", justifyContent: "flex-end" },
  modalContent: { height: "65%", borderTopLeftRadius: 16, borderTopRightRadius: 16, padding: 16, paddingTop: 8 },
  // Tablet modals — centered card
  modalOverlayTablet: { flex: 1, backgroundColor: "rgba(0,0,0,0.5)", justifyContent: "center", alignItems: "center" },
  modalContentTablet: { width: 560, maxHeight: "75%", borderRadius: 16, padding: 24 },
  backdrop: { flex: 1 },
  sheetHandle: { width: 40, height: 4, borderRadius: 2, alignSelf: "center", marginBottom: 12 },
  modalHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 16 },
  modalBody: { flex: 1 },
  commentItem: { flexDirection: "row", paddingVertical: 12, borderBottomWidth: 1 },
  commentAvatar: { width: 36, height: 36, borderRadius: 18, alignItems: "center", justifyContent: "center", marginRight: 12 },
  commentContent: { flex: 1 },
  emptyComments: { alignItems: "center", paddingVertical: 40 },
  commentInputContainer: { borderTopWidth: 1, paddingTop: 12, flexDirection: "row", alignItems: "center" },
  commentInput: { flex: 1, borderWidth: 1, borderRadius: 4, height: 40, paddingHorizontal: 12, marginRight: 10, fontSize: 14 },
  commentSendButton: { height: 40, borderRadius: 4 },
  postMenuBtn: { padding: 8, marginTop: -16, marginRight: -8 },
  editInput: { borderWidth: 1, borderRadius: 8, padding: 12, fontSize: 15, height: 110, textAlignVertical: "top", marginBottom: 16 },
  editActionRow: { flexDirection: "row", alignItems: "center" },
});

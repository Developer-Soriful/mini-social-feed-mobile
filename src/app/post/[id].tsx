import React, { useEffect, useState } from "react";
import {
  StyleSheet,
  View,
  ScrollView,
  TextInput,
  TouchableOpacity,
  KeyboardAvoidingView,
  Platform,
  Alert,
} from "react-native";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useTheme } from "../../providers/ThemeProvider";
import { useAuth } from "../../providers/AuthProvider";
import { Text } from "../../shared/components/ui/Text";
import { Card } from "../../shared/components/ui/Card";
import { Button } from "../../shared/components/ui/Button";
import { Skeleton } from "../../shared/components/ui/Skeleton";
import { feedService, Post, Comment } from "../../services/api/feedService";
import { apiClient, getCleanErrorMessage } from "../../services/api/apiClient";
import { Ionicons } from "@expo/vector-icons";

export default function PostDetailsScreen() {
  const { id } = useLocalSearchParams();
  const router = useRouter();
  const { user } = useAuth();
  const { colors, tokens, isDark } = useTheme();
  const insets = useSafeAreaInsets();

  const [post, setPost] = useState<Post | null>(null);
  const [comments, setComments] = useState<Comment[]>([]);
  const [loading, setLoading] = useState(true);
  const [commentsLoading, setCommentsLoading] = useState(true);
  const [newCommentText, setNewCommentText] = useState("");
  const [commentSubmitting, setCommentSubmitting] = useState(false);
  // No separate liked state — isLiked lives inside the post object (server-provided)

  useEffect(() => {
    if (!id) return;

    const fetchPostDetails = async () => {
      try {
        setLoading(true);
        const response = await apiClient.get(`/posts/${id}`);
        setPost(response.data.data);  // isLiked is already baked in from the server
      } catch (error) {
        console.warn("Error fetching post details:", error);
        Alert.alert("Error", getCleanErrorMessage(error), [
          { text: "Go Back", onPress: () => router.back() }
        ]);
      } finally {
        setLoading(false);
      }
    };

    const fetchComments = async () => {
      try {
        setCommentsLoading(true);
        const list = await feedService.getComments(id as string);
        setComments(list);
      } catch (error) {
        console.warn("Error loading comments:", error);
      } finally {
        setCommentsLoading(false);
      }
    };

    fetchPostDetails();
    fetchComments();
  }, [id]);

  const handleLike = async () => {
    if (!post) return;

    // Optimistic update — toggle isLiked and adjust count immediately
    setPost((prev) => {
      if (!prev) return null;
      return {
        ...prev,
        isLiked: !prev.isLiked,
        likesCount: prev.isLiked ? prev.likesCount - 1 : prev.likesCount + 1,
      };
    });

    try {
      await feedService.toggleLike(post._id);
    } catch (error) {
      console.warn("Error toggling like:", error);
      Alert.alert("Like Error", getCleanErrorMessage(error));
      // Revert on failure
      setPost((prev) => {
        if (!prev) return null;
        return {
          ...prev,
          isLiked: !prev.isLiked,
          likesCount: prev.isLiked ? prev.likesCount - 1 : prev.likesCount + 1,
        };
      });
    }
  };

  const handleAddComment = async () => {
    if (!post || !newCommentText.trim()) return;

    setCommentSubmitting(true);
    try {
      const comment = await feedService.addComment(post._id, newCommentText);
      setComments((prev) => [comment, ...prev]);
      setPost((prev) => {
        if (!prev) return null;
        return {
          ...prev,
          commentsCount: prev.commentsCount + 1,
        };
      });
      setNewCommentText("");
    } catch (error) {
      console.warn("Error adding comment:", error);
      Alert.alert("Comment Error", getCleanErrorMessage(error));
    } finally {
      setCommentSubmitting(false);
    }
  };

  const getAvatarColor = (username: string) => {
    const colorsList = ["#0077B5", "#004182", "#313D4B", "#56687A", "#0084B1", "#02587F"];
    let sum = 0;
    for (let i = 0; i < username.length; i++) {
      sum += username.charCodeAt(i);
    }
    return colorsList[sum % colorsList.length];
  };

  const authorName = post?.author?.username || "anonymous";

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]} edges={["top", "left", "right"]}>
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        style={styles.keyboardContainer}
        keyboardVerticalOffset={Platform.OS === "ios" ? 64 : 0}
      >
        {/* Navigation Header */}
        <View style={[styles.header, { borderBottomColor: colors.border, backgroundColor: colors.surface }]}>
          <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
            <Ionicons name="arrow-back" size={24} color={colors.textPrimary} />
          </TouchableOpacity>
          <Text variant="subheading" weight="bold">Post Details</Text>
          <View style={{ width: 40 }} />
        </View>

        <ScrollView contentContainerStyle={styles.scrollContainer} keyboardShouldPersistTaps="handled">
          {loading ? (
            <Card style={styles.linkedinCard} variant="outlined">
              <View style={styles.postHeader}>
                <Skeleton height={40} width={40} borderRadius={20} />
                <View style={[styles.metaColumn, { marginLeft: 12 }]}>
                  <Skeleton height={16} width={120} style={{ marginBottom: 6 }} />
                  <Skeleton height={12} width={180} />
                </View>
              </View>
              <Skeleton height={20} style={{ marginTop: 12, marginBottom: 8 }} />
              <Skeleton height={20} width="80%" style={{ marginBottom: 12 }} />
            </Card>
          ) : (
            post && (
              <Card style={styles.linkedinCard} variant="outlined">
                <View style={styles.postHeader}>
                  <View style={[styles.avatarCircle, { backgroundColor: getAvatarColor(authorName) }]}>
                    <Text variant="subheading" weight="bold" style={styles.avatarText}>
                      {authorName.substring(0, 1).toUpperCase()}
                    </Text>
                  </View>
                  <View style={styles.metaColumn}>
                    <Text variant="body" weight="bold" style={styles.username}>
                      {authorName}
                    </Text>
                    {!!(post.author as any)?.headline && (
                      <Text
                        variant="caption"
                        color="textSecondary"
                        style={styles.headline}
                        numberOfLines={1}
                      >
                        {(post.author as any).headline}
                      </Text>
                    )}
                    <Text variant="caption" color="textSecondary">
                      {new Date(post.createdAt).toLocaleDateString()}
                    </Text>
                  </View>
                </View>

                <Text variant="body" style={[styles.postText, { color: colors.textPrimary }]}>
                  {post.text}
                </Text>

                <View style={[styles.countsLine, { borderBottomColor: colors.border }]}>
                  <View style={styles.likeCountRow}>
                    {post.likesCount > 0 && (
                      <>
                        <Ionicons name="thumbs-up" size={12} color={colors.primary} />
                        <Text variant="caption" color="textSecondary" style={{ marginLeft: 4 }}>
                          {post.likesCount}
                        </Text>
                      </>
                    )}
                  </View>
                  <Text variant="caption" color="textSecondary">
                    {post.commentsCount} comments
                  </Text>
                </View>

                <View style={styles.cardActions}>
                  <TouchableOpacity style={styles.actionBtn} onPress={handleLike}>
                    <Ionicons
                      name={post.isLiked ? "thumbs-up" : "thumbs-up-outline"}
                      size={20}
                      color={post.isLiked ? colors.primary : colors.textSecondary}
                    />
                    <Text
                      variant="caption"
                      weight="bold"
                      style={[styles.actionText, { color: post.isLiked ? colors.primary : colors.textSecondary }]}
                    >
                      Like
                    </Text>
                  </TouchableOpacity>

                  <View style={styles.actionBtn}>
                    <Ionicons name="chatbubble-outline" size={19} color={colors.textSecondary} />
                    <Text variant="caption" weight="bold" style={[styles.actionText, { color: colors.textSecondary }]}>
                      Comment
                    </Text>
                  </View>
                </View>
              </Card>
            )
          )}

          {/* Comments Section */}
          <Text variant="subheading" weight="bold" style={styles.sectionTitle}>
            Discussion
          </Text>

          {commentsLoading ? (
            <View style={{ paddingHorizontal: 16 }}>
              <Skeleton height={60} style={{ marginBottom: 8, borderRadius: 6 }} />
              <Skeleton height={60} style={{ marginBottom: 8, borderRadius: 6 }} />
            </View>
          ) : (
            <View style={styles.commentsList}>
              {comments.map((item, index) => {
                const cAuthor = item.userId?.username || "guestuser";
                return (
                  <View key={index} style={[styles.commentItem, { borderBottomColor: colors.border }]}>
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
              })}
              {comments.length === 0 && (
                <View style={styles.emptyComments}>
                  <Text color="textSecondary">Be the first to share your thoughts!</Text>
                </View>
              )}
            </View>
          )}
        </ScrollView>

        {/* Reply Toolbar Anchored to Keyboard */}
        <View style={[styles.commentInputContainer, { borderTopColor: colors.border, backgroundColor: colors.surface, paddingBottom: Math.max(insets.bottom, 12) }]}>
          <TextInput
            placeholder="Write a comment..."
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
            disabled={!newCommentText.trim() || commentSubmitting}
            style={styles.commentSendButton}
          />
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  keyboardContainer: {
    flex: 1,
  },
  header: {
    height: 56,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    borderBottomWidth: 1,
  },
  backBtn: {
    padding: 4,
  },
  scrollContainer: {
    paddingBottom: 24,
  },
  linkedinCard: {
    padding: 16,
    margin: 8,
    borderRadius: 8,
  },
  postHeader: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 12,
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
    fontSize: 18,
  },
  metaColumn: {
    marginLeft: 12,
    flex: 1,
  },
  username: {
    fontSize: 14,
  },
  headline: {
    fontSize: 11,
    marginTop: 1,
  },
  postText: {
    fontSize: 15,
    lineHeight: 20,
    marginBottom: 12,
  },
  countsLine: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingBottom: 8,
    borderBottomWidth: 1,
    marginBottom: 8,
  },
  likeCountRow: {
    flexDirection: "row",
    alignItems: "center",
  },
  cardActions: {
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
  sectionTitle: {
    fontSize: 16,
    paddingHorizontal: 16,
    marginTop: 16,
    marginBottom: 12,
  },
  commentsList: {
    paddingHorizontal: 16,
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
    paddingHorizontal: 16,
    flexDirection: "row",
    alignItems: "center",
  },
  commentInput: {
    flex: 1,
    borderWidth: 1,
    borderRadius: 99,
    height: 40,
    paddingHorizontal: 16,
    marginRight: 10,
    fontSize: 14,
  },
  commentSendButton: {
    height: 40,
    borderRadius: 20,
    paddingHorizontal: 16,
  },
});

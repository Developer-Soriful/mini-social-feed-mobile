import React, { useEffect, useState } from "react";
import { StyleSheet, View, FlatList, TouchableOpacity, ActivityIndicator, ScrollView } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useAuth } from "../../providers/AuthProvider";
import { useTheme } from "../../providers/ThemeProvider";
import { Text } from "../../shared/components/ui/Text";
import { Card } from "../../shared/components/ui/Card";
import { feedService, Post } from "../../services/api/feedService";
import { Ionicons } from "@expo/vector-icons";

export default function ProfileScreen() {
  const { user, logout } = useAuth();
  const { colors, tokens, isDark, toggleTheme } = useTheme();

  const [myPosts, setMyPosts] = useState<Post[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchMyPosts = async () => {
      if (!user) return;
      try {
        setLoading(true);
        const data = await feedService.getFeed(1, 10, user.username);
        setMyPosts(data.posts);
      } catch (error) {
        console.error("Error fetching user posts:", error);
      } finally {
        setLoading(false);
      }
    };
    fetchMyPosts();
  }, [user]);

  const renderPostItem = ({ item }: { item: Post }) => (
    <Card style={styles.activityCard} variant="outlined">
      <Text variant="caption" color="textSecondary" style={{ marginBottom: 4 }}>
        Posted • {new Date(item.createdAt).toLocaleDateString()}
      </Text>
      <Text variant="body" style={[styles.postText, { color: colors.textPrimary }]}>
        {item.text}
      </Text>
      <View style={styles.postMeta}>
        <View style={styles.metaItem}>
          <Ionicons name="thumbs-up-outline" size={14} color={colors.textSecondary} />
          <Text variant="caption" color="textSecondary" style={{ marginLeft: 4 }}>
            {item.likesCount}
          </Text>
        </View>
        <View style={styles.metaItem}>
          <Ionicons name="chatbubble-outline" size={13} color={colors.textSecondary} />
          <Text variant="caption" color="textSecondary" style={{ marginLeft: 4 }}>
            {item.commentsCount}
          </Text>
        </View>
      </View>
    </Card>
  );

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]} edges={["top", "left", "right"]}>
      <ScrollView contentContainerStyle={styles.scrollContainer}>

        {/* LinkedIn Header Profile Card */}
        <Card style={styles.profileHeaderCard} variant="outlined">
          {/* Cover Photo Banner */}
          <View style={[styles.coverBanner, { backgroundColor: colors.primary }]} />

          <View style={styles.profileInfoContainer}>
            {/* Overlapping Avatar */}
            <View style={[styles.avatarLarge, { borderColor: colors.surface }]}>
              <Text variant="heading" weight="bold" style={styles.avatarText}>
                {user?.username?.substring(0, 1).toUpperCase() || "U"}
              </Text>
            </View>

            <Text variant="title" weight="bold" style={styles.fullName}>
              @{user?.username || "guestuser"}
            </Text>
            <Text variant="body" color="textSecondary" style={styles.headline}>
              Software Enthusiast & Member of Mini Social Network
            </Text>
            <Text variant="caption" color="textDisabled" style={styles.location}>
              San Francisco Bay Area • Contact info
            </Text>

            {/* LinkedIn style CTA Action Buttons */}
            <View style={styles.actionRow}>
              <TouchableOpacity
                style={[styles.primaryCTA, { backgroundColor: colors.primary }]}
                onPress={toggleTheme}
              >
                <Ionicons name={isDark ? "sunny-outline" : "moon-outline"} size={16} color="#FFFFFF" />
                <Text variant="caption" color="#FFFFFF" weight="bold" style={{ marginLeft: 6 }}>
                  {isDark ? "Light Mode" : "Dark Mode"}
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.secondaryCTA, { borderColor: colors.primary }]}
                onPress={logout}
              >
                <Ionicons name="log-out-outline" size={16} color={colors.primary} />
                <Text variant="caption" color="primary" weight="bold" style={{ marginLeft: 6 }}>
                  Sign Out
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </Card>

        {/* LinkedIn-style About card */}
        <Card style={styles.aboutCard} variant="outlined">
          <Text variant="subheading" weight="bold" style={styles.cardTitle}>
            About
          </Text>
          <Text variant="body" color="textSecondary" style={styles.aboutText}>
            Passionate developer building responsive interfaces and clean modular services. Currently reviewing the Mini Social Feed App UI/UX layouts.
          </Text>
        </Card>

        {/* LinkedIn-style Activity Section */}
        <Card style={styles.activitySectionCard} variant="outlined">
          <Text variant="subheading" weight="bold" style={styles.cardTitle}>
            Activity
          </Text>
          <Text variant="caption" color="textSecondary" style={{ marginBottom: 12 }}>
            Your shared updates and interactions
          </Text>

          {loading ? (
            <ActivityIndicator size="small" color={colors.primary} style={{ margin: 16 }} />
          ) : (
            <FlatList
              data={myPosts}
              renderItem={renderPostItem}
              keyExtractor={(item) => item._id}
              scrollEnabled={false}
              ListEmptyComponent={
                <View style={styles.emptyState}>
                  <Text color="textSecondary">You haven't posted any updates yet.</Text>
                </View>
              }
            />
          )}
        </Card>

      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  scrollContainer: {
    padding: 8,
  },
  profileHeaderCard: {
    padding: 0,
    overflow: "hidden",
    marginBottom: 8,
    borderRadius: 8,
  },
  coverBanner: {
    height: 90,
    opacity: 0.85,
  },
  profileInfoContainer: {
    paddingHorizontal: 16,
    paddingBottom: 20,
    position: "relative",
  },
  avatarLarge: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: "#0A66C2",
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 4,
    marginTop: -40,
    marginBottom: 10,
  },
  avatarText: {
    color: "#FFFFFF",
    fontSize: 32,
  },
  fullName: {
    fontSize: 20,
  },
  headline: {
    marginTop: 2,
    fontSize: 14,
    lineHeight: 18,
  },
  location: {
    marginTop: 4,
    fontSize: 12,
  },
  actionRow: {
    flexDirection: "row",
    marginTop: 16,
  },
  primaryCTA: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 8,
    paddingHorizontal: 18,
    borderRadius: 99,
    marginRight: 8,
  },
  secondaryCTA: {
    flexDirection: "row",
    alignItems: "center",
    borderWidth: 1,
    paddingVertical: 8,
    paddingHorizontal: 18,
    borderRadius: 99,
  },
  aboutCard: {
    padding: 16,
    marginBottom: 8,
    borderRadius: 8,
  },
  cardTitle: {
    fontSize: 16,
    marginBottom: 8,
  },
  aboutText: {
    lineHeight: 20,
  },
  activitySectionCard: {
    padding: 16,
    borderRadius: 8,
    marginBottom: 16,
  },
  activityCard: {
    padding: 12,
    marginBottom: 8,
    borderRadius: 6,
    backgroundColor: "transparent",
  },
  postText: {
    lineHeight: 18,
    fontSize: 14,
  },
  postMeta: {
    flexDirection: "row",
    marginTop: 8,
  },
  metaItem: {
    flexDirection: "row",
    alignItems: "center",
    marginRight: 16,
  },
  emptyState: {
    alignItems: "center",
    paddingVertical: 32,
  },
});

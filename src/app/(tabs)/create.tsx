import React, { useState } from "react";
import {
  StyleSheet,
  View,
  TextInput,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  Alert,
  TouchableOpacity,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { useTheme } from "../../providers/ThemeProvider";
import { useAuth } from "../../providers/AuthProvider";
import { Text } from "../../shared/components/ui/Text";
import { feedService } from "../../services/api/feedService";
import { getCleanErrorMessage } from "../../services/api/apiClient";
import { Ionicons } from "@expo/vector-icons";

export default function CreatePostScreen() {
  const router = useRouter();
  const { user } = useAuth();
  const { colors, tokens } = useTheme();

  const [text, setText] = useState("");
  const [loading, setLoading] = useState(false);

  const maxLength = 500;
  const charsRemaining = maxLength - text.length;

  const handleCreatePost = async () => {
    if (!text.trim()) {
      Alert.alert("Error", "Post content cannot be empty.");
      return;
    }

    setLoading(true);
    try {
      await feedService.createPost(text);
      setText("");
      router.replace("/(tabs)" as any);
    } catch (error: any) {
      Alert.alert("Error", getCleanErrorMessage(error));
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.surface }]} edges={["top", "left", "right"]}>
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        style={styles.keyboardContainer}
        keyboardVerticalOffset={Platform.OS === "ios" ? 64 : 0}
      >
        {/* Modern Publish Header */}
        <View style={[styles.header, { borderBottomColor: colors.border }]}>
          <TouchableOpacity onPress={() => router.back()} style={styles.closeBtn}>
            <Ionicons name="close-outline" size={26} color={colors.textPrimary} />
          </TouchableOpacity>
          <Text variant="subheading" weight="bold" style={{ color: colors.textPrimary }}>Share Post</Text>
          <TouchableOpacity
            onPress={handleCreatePost}
            disabled={!text.trim() || loading}
            style={[
              styles.headerPostBtn,
              { backgroundColor: text.trim() ? colors.primary : colors.border }
            ]}
          >
            <Text variant="caption" weight="bold" color={text.trim() ? "#FFFFFF" : "textDisabled"}>
              Post
            </Text>
          </TouchableOpacity>
        </View>

        <ScrollView
          contentContainerStyle={styles.scrollContainer}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {/* User Row with Bio Card */}
          <View style={styles.userRow}>
            <View style={[styles.avatarSmall, { backgroundColor: colors.primary }]}>
              <Text variant="body" weight="bold" style={{ color: "#FFFFFF", fontSize: 16 }}>
                {user?.username?.substring(0, 1).toUpperCase() || "U"}
              </Text>
            </View>
            <View style={styles.userInfo}>
              <Text variant="body" weight="bold" style={{ color: colors.textPrimary }}>@{user?.username || "guestuser"}</Text>

              <View style={styles.tagRow}>
                <TouchableOpacity style={[styles.audienceBtn, { borderColor: colors.border }]}>
                  <Ionicons name="earth-outline" size={12} color={colors.primary} />
                  <Text variant="caption" color="primary" weight="bold" style={{ marginLeft: 4, fontSize: 11 }}>
                    Anyone
                  </Text>
                  <Ionicons name="chevron-down" size={10} color={colors.primary} style={{ marginLeft: 4 }} />
                </TouchableOpacity>

                <TouchableOpacity style={[styles.audienceBtn, { borderColor: colors.border, marginLeft: 8 }]}>
                  <Ionicons name="time-outline" size={12} color={colors.textSecondary} />
                  <Text variant="caption" color="textSecondary" style={{ marginLeft: 4, fontSize: 11 }}>
                    Instant
                  </Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>

          {/* Text Editor */}
          <TextInput
            placeholder="What's on your mind? Share an update, idea, or finding..."
            placeholderTextColor={colors.placeholder}
            multiline
            style={[styles.input, { color: colors.textPrimary }]}
            value={text}
            onChangeText={setText}
            maxLength={maxLength}
            autoFocus
          />
        </ScrollView>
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
  closeBtn: {
    padding: 4,
  },
  headerPostBtn: {
    paddingVertical: 6,
    paddingHorizontal: 18,
    borderRadius: 99,
  },
  scrollContainer: {
    padding: 16,
    flexGrow: 1,
  },
  userRow: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 16,
  },
  avatarSmall: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: "center",
    justifyContent: "center",
  },
  userInfo: {
    marginLeft: 12,
  },
  tagRow: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 4,
  },
  audienceBtn: {
    flexDirection: "row",
    alignItems: "center",
    borderWidth: 1,
    borderRadius: 99,
    paddingVertical: 3,
    paddingHorizontal: 10,
  },
  input: {
    fontSize: 18,
    lineHeight: 24,
    textAlignVertical: "top",
    flex: 1,
    minHeight: 250,
    marginTop: 8,
  },
  toolbarFooter: {
    borderTopWidth: 1,
    paddingVertical: 12,
    paddingHorizontal: 16,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  toolbarLeft: {
    flexDirection: "row",
    alignItems: "center",
  },
  toolbarIcon: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: "center",
    justifyContent: "center",
  },
  toolbarRight: {
    justifyContent: "center",
    alignItems: "center",
  },
});

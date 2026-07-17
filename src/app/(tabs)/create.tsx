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
import { Button } from "../../shared/components/ui/Button";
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
      >
        {/* LinkedIn-style Share Post Header */}
        <View style={[styles.header, { borderBottomColor: colors.border }]}>
          <TouchableOpacity onPress={() => router.back()} style={styles.closeBtn}>
            <Ionicons name="close" size={24} color={colors.textPrimary} />
          </TouchableOpacity>
          <Text variant="subheading" weight="bold">Share post</Text>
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

        <ScrollView contentContainerStyle={styles.scrollContainer} keyboardShouldPersistTaps="handled">
          {/* User Meta Row */}
          <View style={styles.userRow}>
            <View style={[styles.avatarSmall, { backgroundColor: colors.primary }]}>
              <Text variant="body" weight="bold" style={{ color: "#FFFFFF" }}>
                {user?.username?.substring(0, 1).toUpperCase() || "U"}
              </Text>
            </View>
            <View style={styles.userInfo}>
              <Text variant="body" weight="bold">@{user?.username || "guestuser"}</Text>
              {/* LinkedIn audience target button */}
              <TouchableOpacity style={[styles.audienceBtn, { borderColor: colors.border }]}>
                <Ionicons name="earth" size={12} color={colors.textSecondary} />
                <Text variant="caption" color="textSecondary" weight="bold" style={{ marginLeft: 4 }}>
                  Anyone
                </Text>
                <Ionicons name="caret-down" size={10} color={colors.textSecondary} style={{ marginLeft: 4 }} />
              </TouchableOpacity>
            </View>
          </View>

          {/* Text Editor */}
          <TextInput
            placeholder="What do you want to talk about?"
            placeholderTextColor={colors.placeholder}
            multiline
            style={[styles.input, { color: colors.textPrimary }]}
            value={text}
            onChangeText={setText}
            maxLength={maxLength}
          />
        </ScrollView>

        <View style={[styles.optionsFooter, { borderTopColor: colors.border }]}>
          <Text variant="caption" color={charsRemaining < 50 ? colors.error : "textSecondary"}>
            {charsRemaining} characters remaining
          </Text>

          <View style={styles.iconsRow}>
            <TouchableOpacity style={styles.optionIcon}>
              <Ionicons name="image-outline" size={20} color={colors.textSecondary} />
            </TouchableOpacity>
            <TouchableOpacity style={styles.optionIcon}>
              <Ionicons name="videocam-outline" size={20} color={colors.textSecondary} />
            </TouchableOpacity>
            <TouchableOpacity style={styles.optionIcon}>
              <Ionicons name="calendar-outline" size={20} color={colors.textSecondary} />
            </TouchableOpacity>
            <TouchableOpacity style={styles.optionIcon}>
              <Ionicons name="ellipsis-horizontal-outline" size={20} color={colors.textSecondary} />
            </TouchableOpacity>
          </View>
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
    height: 52,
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
    paddingHorizontal: 16,
    borderRadius: 99,
  },
  scrollContainer: {
    padding: 16,
    flexGrow: 1,
  },
  userRow: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 20,
  },
  avatarSmall: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: "center",
    justifyContent: "center",
  },
  userInfo: {
    marginLeft: 12,
  },
  audienceBtn: {
    flexDirection: "row",
    alignItems: "center",
    borderWidth: 1,
    borderRadius: 99,
    paddingVertical: 2,
    paddingHorizontal: 8,
    marginTop: 4,
  },
  input: {
    fontSize: 16,
    lineHeight: 22,
    textAlignVertical: "top",
    flex: 1,
    minHeight: 200,
  },
  optionsFooter: {
    borderTopWidth: 1,
    padding: 16,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  iconsRow: {
    flexDirection: "row",
  },
  optionIcon: {
    marginLeft: 16,
    padding: 4,
  },
});

import { useState } from "react";
import {
  StyleSheet,
  View,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  TouchableOpacity,
  Image,
  Alert,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Link, useRouter } from "expo-router";
import { useAuth } from "../../providers/AuthProvider";
import { useTheme } from "../../providers/ThemeProvider";
import { Text } from "../../shared/components/ui/Text";
import { Input } from "../../shared/components/ui/Input";
import { Button } from "../../shared/components/ui/Button";
import { registerForPushNotificationsAsync } from "../../services/notification/fcmService";

export default function SignupScreen() {
  const { signup } = useAuth();
  const { colors, tokens } = useTheme();
  const router = useRouter();

  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  const handleSignup = async () => {
    if (!username || !email || !password) {
      setErrorMsg("Please fill in all fields.");
      return;
    }

    if (username.length < 3) {
      setErrorMsg("Username must be at least 3 characters.");
      return;
    }

    if (password.length < 6) {
      setErrorMsg("Password must be at least 6 characters.");
      return;
    }

    setLoading(true);
    setErrorMsg("");

    try {
      // Attempt to register FCM token
      const fcmToken = await registerForPushNotificationsAsync() || "";
      await signup(username, email, password, fcmToken);

      // Alert user of successful account creation and redirect to login page
      Alert.alert(
        "Account Created",
        "Your account has been created successfully! Please sign in with your credentials.",
        [{ text: "OK", onPress: () => router.replace("/(auth)/login" as any) }]
      );
    } catch (e: any) {
      setErrorMsg(e.message || "Signup failed.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]} edges={["top", "bottom", "left", "right"]}>
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        style={styles.container}
      >
        <ScrollView contentContainerStyle={styles.scrollContainer} keyboardShouldPersistTaps="handled">
          <View style={styles.logoContainer}>
            <Image
              source={require("../../../assets/images/logo.png")}
              style={styles.logo}
              resizeMode="contain"
            />
          </View>

          <View style={styles.headerContainer}>
            <Text variant="display" weight="bold" style={styles.title}>
              Get Started
            </Text>
            <Text variant="subheading" color="textSecondary" style={styles.subtitle}>
              Create your account to start sharing updates
            </Text>
          </View>

          <View style={[styles.formContainer, { backgroundColor: colors.card, borderRadius: tokens.borderRadius.lg, padding: tokens.spacing.xl, ...tokens.shadows.sm }]}>
            {errorMsg ? (
              <Text color={colors.error} style={styles.errorText} weight="medium">
                {errorMsg}
              </Text>
            ) : null}

            <Input
              label="Username"
              placeholder="johndoe"
              autoCapitalize="none"
              autoCorrect={false}
              value={username}
              onChangeText={setUsername}
            />

            <Input
              label="Email Address"
              placeholder="you@example.com"
              keyboardType="email-address"
              autoCapitalize="none"
              value={email}
              onChangeText={setEmail}
            />

            <Input
              label="Password"
              placeholder="At least 6 characters"
              secureTextEntry
              autoCapitalize="none"
              value={password}
              onChangeText={setPassword}
            />

            <Button title="Create Account" onPress={handleSignup} loading={loading} style={styles.button} />

            <View style={styles.footerContainer}>
              <Text color="textSecondary" variant="caption">
                Already have an account?{" "}
              </Text>
              <Link href={"/(auth)/login" as any} asChild>
                <TouchableOpacity>
                  <Text color="primary" variant="caption" weight="bold">
                    Sign In
                  </Text>
                </TouchableOpacity>
              </Link>
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  scrollContainer: {
    flexGrow: 1,
    justifyContent: "center",
    padding: 24,
  },
  headerContainer: {
    marginBottom: 36,
  },
  title: {
    letterSpacing: -1,
    marginBottom: 8,
  },
  subtitle: {
    lineHeight: 22,
  },
  formContainer: {
    width: "100%",
  },
  errorText: {
    marginBottom: 16,
    textAlign: "center",
  },
  button: {
    marginTop: 8,
  },
  footerContainer: {
    flexDirection: "row",
    justifyContent: "center",
    marginTop: 20,
  },
  logoContainer: {
    alignItems: "center",
    marginBottom: 20,
  },
  logo: {
    width: 80,
    height: 80,
    borderRadius: 16,
  },
});

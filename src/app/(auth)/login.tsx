import { useState } from "react";
import {
  StyleSheet,
  View,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  TouchableOpacity,
  Image,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Link } from "expo-router";
import { useAuth } from "../../providers/AuthProvider";
import { useTheme } from "../../providers/ThemeProvider";
import { Text } from "../../shared/components/ui/Text";
import { Input } from "../../shared/components/ui/Input";
import { Button } from "../../shared/components/ui/Button";
import { registerForPushNotificationsAsync } from "../../services/notification/fcmService";
import { useResponsive } from "../../hooks/useResponsive";


export default function LoginScreen() {
  const { login } = useAuth();
  const { colors, tokens } = useTheme();
  const { isTablet, contentWidth, fontSize } = useResponsive();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  const handleLogin = async () => {
    if (!email || !password) {
      setErrorMsg("Please fill in all fields.");
      return;
    }

    setLoading(true);
    setErrorMsg("");

    try {
      // Attempt to register FCM token
      const fcmToken = await registerForPushNotificationsAsync() || "";
      await login(email, password, fcmToken);
    } catch (e: any) {
      setErrorMsg(e.message || "Invalid credentials.");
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
        <ScrollView contentContainerStyle={[styles.scrollContainer, isTablet && styles.scrollContainerTablet]} keyboardShouldPersistTaps="handled">
          <View style={[styles.formColumn, isTablet && { width: contentWidth, alignSelf: "center" }]}>
            <View style={styles.logoContainer}>
              <Image
                source={require("../../../assets/images/logo.png")}
                style={[styles.logo, isTablet && styles.logoTablet]}
                resizeMode="contain"
              />
            </View>

            <View style={styles.headerContainer}>
              <Text variant="display" weight="bold" style={[styles.title, isTablet && { fontSize: fontSize.display }]}>
                Welcome Back
              </Text>
              <Text variant="subheading" color="textSecondary" style={[styles.subtitle, isTablet && { fontSize: fontSize.subheading }]}>
                Sign in to check your social feed
              </Text>
            </View>

            <View style={[styles.formContainer, { backgroundColor: colors.card, borderRadius: tokens.borderRadius.lg, padding: isTablet ? tokens.spacing.xxl : tokens.spacing.xl, ...tokens.shadows.sm }]}>
              {errorMsg ? (
                <Text color={colors.error} style={styles.errorText} weight="medium">
                  {errorMsg}
                </Text>
              ) : null}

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
                placeholder="Enter your password"
                secureTextEntry
                autoCapitalize="none"
                value={password}
                onChangeText={setPassword}
              />

              <Button title="Sign In" onPress={handleLogin} loading={loading} style={styles.button} />
              <View style={styles.footerContainer}>
                <Text color="textSecondary" variant="caption">
                  Don't have an account?{" "}
                </Text>
                <Link href={"/(auth)/signup" as any} asChild>
                  <TouchableOpacity>
                    <Text color="primary" variant="caption" weight="bold">
                      Sign Up
                    </Text>
                  </TouchableOpacity>
                </Link>
              </View>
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
  scrollContainerTablet: {
    paddingHorizontal: 40,
    paddingVertical: 48,
  },
  formColumn: {
    width: "100%",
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
  logoTablet: {
    width: 110,
    height: 110,
    borderRadius: 22,
  },
});


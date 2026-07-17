import React from "react";
import { TouchableOpacity, ActivityIndicator, StyleSheet, ViewStyle, TextStyle } from "react-native";
import { useTheme } from "../../../providers/ThemeProvider";
import { Text } from "./Text";

interface ButtonProps {
  onPress: () => void;
  title: string;
  variant?: "primary" | "secondary" | "outline" | "danger" | "ghost";
  loading?: boolean;
  disabled?: boolean;
  style?: ViewStyle;
  textStyle?: TextStyle;
}

export const Button: React.FC<ButtonProps> = ({
  onPress,
  title,
  variant = "primary",
  loading = false,
  disabled = false,
  style,
  textStyle,
}) => {
  const { colors, tokens } = useTheme();

  const getStyles = () => {
    let buttonStyle: ViewStyle = {
      height: tokens.heights.button,
      borderRadius: tokens.borderRadius.md,
      alignItems: "center",
      justifyContent: "center",
      paddingHorizontal: tokens.spacing.lg,
      flexDirection: "row",
    };

    let btnTextStyle: TextStyle = {
      fontWeight: "600",
    };

    let loaderColor = "#ffffff";

    switch (variant) {
      case "primary":
        buttonStyle.backgroundColor = colors.primary;
        btnTextStyle.color = "#ffffff";
        break;
      case "secondary":
        buttonStyle.backgroundColor = colors.secondary;
        btnTextStyle.color = "#ffffff";
        break;
      case "outline":
        buttonStyle.backgroundColor = "transparent";
        buttonStyle.borderWidth = 1;
        buttonStyle.borderColor = colors.border;
        btnTextStyle.color = colors.textPrimary;
        loaderColor = colors.textPrimary;
        break;
      case "danger":
        buttonStyle.backgroundColor = colors.error;
        btnTextStyle.color = "#ffffff";
        break;
      case "ghost":
        buttonStyle.backgroundColor = "transparent";
        btnTextStyle.color = colors.primary;
        loaderColor = colors.primary;
        break;
    }

    if (disabled || loading) {
      buttonStyle.opacity = tokens.opacity.disabled;
    }

    return { buttonStyle, btnTextStyle, loaderColor };
  };

  const { buttonStyle, btnTextStyle, loaderColor } = getStyles();

  return (
    <TouchableOpacity
      onPress={onPress}
      disabled={disabled || loading}
      activeOpacity={tokens.opacity.active}
      style={[buttonStyle, style]}
    >
      {loading ? (
        <ActivityIndicator size="small" color={loaderColor} />
      ) : (
        <Text style={[btnTextStyle, textStyle]} color={btnTextStyle.color as string} weight="bold">
          {title}
        </Text>
      )}
    </TouchableOpacity>
  );
};

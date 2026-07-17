import React from "react";
import { Text as RNText, TextProps, StyleSheet } from "react-native";
import { useTheme } from "../../../providers/ThemeProvider";

interface CustomTextProps extends TextProps {
  variant?: "caption" | "body" | "subheading" | "heading" | "title" | "display";
  weight?: "regular" | "medium" | "bold";
  color?: "primary" | "secondary" | "textPrimary" | "textSecondary" | "textDisabled" | "error" | string;
  align?: "auto" | "left" | "right" | "center" | "justify";
}

export const Text: React.FC<CustomTextProps> = ({
  variant = "body",
  weight = "regular",
  color = "textPrimary",
  align = "auto",
  style,
  children,
  ...props
}) => {
  const { colors, tokens } = useTheme();

  const textColor = (colors[color as keyof typeof colors] || color) as string;

  const textStyle = [
    {
      fontFamily: tokens.typography.fonts[weight],
      fontSize: tokens.typography.sizes[variant],
      lineHeight: tokens.typography.lineHeights[variant],
      color: textColor,
      textAlign: align,
    },
    style,
  ];

  return (
    <RNText style={textStyle} {...props}>
      {children}
    </RNText>
  );
};

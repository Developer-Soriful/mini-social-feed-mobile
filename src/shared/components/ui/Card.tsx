import { View, ViewProps, StyleSheet } from "react-native";
import { useTheme } from "../../../providers/ThemeProvider";

interface CardProps extends ViewProps {
  variant?: "elevated" | "outlined" | "flat";
  children: React.ReactNode;
}

export const Card: React.FC<CardProps> = ({ variant = "outlined", children, style, ...props }) => {
  const { colors, tokens } = useTheme();

  const cardStyle = [
    styles.card,
    {
      borderRadius: tokens.borderRadius.lg,
      padding: tokens.spacing.lg,
      backgroundColor: colors.card,
    },
    variant === "outlined" && {
      borderWidth: 1,
      borderColor: colors.border,
    },
    variant === "elevated" && {
      ...tokens.shadows.md,
    },
    variant === "flat" && {
      backgroundColor: colors.background,
    },
    style,
  ];

  return (
    <View style={cardStyle} {...props}>
      {children}
    </View>
  );
};

const styles = StyleSheet.create({
  card: {
    width: "100%",
  },
});

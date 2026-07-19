import React from "react";
import { View, StyleSheet } from "react-native";
import { useResponsive } from "../../../hooks/useResponsive";

interface Props {
  children: React.ReactNode;
  style?: object;
}

/**
 * ResponsiveContainer
 * On phone:  renders children full-width (no-op wrapper).
 * On tablet: centers children in a max-width column, giving a professional
 *            content-column layout similar to LinkedIn tablet / iPad apps.
 */
export const ResponsiveContainer: React.FC<Props> = ({ children, style }) => {
  const { isTablet, contentWidth } = useResponsive();

  if (!isTablet) {
    return <>{children}</>;
  }

  return (
    <View style={styles.outer}>
      <View style={[{ width: contentWidth }, style]}>
        {children}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  outer: {
    flex: 1,
    alignItems: "center",
    width: "100%",
  },
});

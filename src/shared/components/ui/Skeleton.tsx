import React, { useEffect, useRef } from "react";
import { Animated, ViewStyle, StyleSheet } from "react-native";
import { useTheme } from "../../../providers/ThemeProvider";

interface SkeletonProps {
  width?: number | string;
  height?: number | string;
  borderRadius?: number;
  style?: ViewStyle;
}

export const Skeleton: React.FC<SkeletonProps> = ({ width = "100%", height = 20, borderRadius, style }) => {
  const { colors, tokens } = useTheme();
  const opacity = useRef(new Animated.Value(0.3)).current;

  useEffect(() => {
    const pulse = Animated.sequence([
      Animated.timing(opacity, {
        toValue: 0.7,
        duration: 800,
        useNativeDriver: true,
      }),
      Animated.timing(opacity, {
        toValue: 0.3,
        duration: 800,
        useNativeDriver: true,
      }),
    ]);

    Animated.loop(pulse).start();
  }, [opacity]);

  return (
    <Animated.View
      style={[
        {
          width: width as any,
          height: height as any,
          borderRadius: borderRadius ?? tokens.borderRadius.sm,
          backgroundColor: colors.border,
          opacity: opacity,
        },
        style,
      ]}
    />
  );
};

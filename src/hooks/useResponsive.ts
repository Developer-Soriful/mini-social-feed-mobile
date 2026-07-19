import { useWindowDimensions } from "react-native";

const TABLET_BREAKPOINT = 768;
const MAX_CONTENT_WIDTH = 680;

export type Responsive = ReturnType<typeof useResponsive>;

export const useResponsive = () => {
  const { width, height } = useWindowDimensions();
  const isTablet = width >= TABLET_BREAKPOINT;
  const contentWidth = isTablet ? Math.min(MAX_CONTENT_WIDTH, width * 0.85) : width;


  const rs = <T,>(phone: T, tablet: T): T => (isTablet ? tablet : phone);

  return {
    isTablet,
    width,
    height,
    contentWidth,
    rs,
    // common responsive values
    horizontalPadding: isTablet ? 0 : 16,
    cardRadius: isTablet ? 16 : 12,
    avatarSize: isTablet ? 52 : 44,
    fontSize: {
      caption: isTablet ? 14 : 12,
      body: isTablet ? 16 : 14,
      subheading: isTablet ? 18 : 16,
      heading: isTablet ? 22 : 20,
      title: isTablet ? 28 : 24,
      display: isTablet ? 38 : 32,
    },
  };
};

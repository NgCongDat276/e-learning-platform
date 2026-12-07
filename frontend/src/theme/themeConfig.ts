import { theme as antdTheme } from "antd";
import type { ThemeConfig } from "antd";

export type ThemeMode = "light" | "dark";

interface Palette {
  layout: string;
  container: string;
  text: string;
  textSecondary: string;
  border: string;
  tooltip: string;
  shadow: string;
}

const PALETTES: Record<ThemeMode, Palette> = {
  light: {
    layout: "#fcfff7", // Cream (Page canvas)
    container: "#ffffff", // Paper White (Cards, modals)
    text: "#262626", // Ink (Primary text)
    textSecondary: "#525252", // Muted (Descriptions, meta)
    border: "#e5e5e5", // Rule (Dividers, borders)
    tooltip: "#262626", // Ink background for Tooltips
    shadow: "#262626",
  },
  dark: {
    layout: "#141414",
    container: "#1f1f1f",
    text: "#f0f0f0",
    textSecondary: "#b3b3b3",
    border: "#3d3d3d",
    tooltip: "#3d3d3d",
    shadow: "#000000",
  },
};

/**
 * LMS Theme Configuration for Ant Design v6
 * Strictly based on: .agents/skills/ui-design-system/references/DESIGN.md
 * The dark variant keeps the same brand colors on a dark canvas.
 */
export const getThemeConfig = (mode: ThemeMode): ThemeConfig => {
  const palette = PALETTES[mode];

  return {
    algorithm: mode === "dark" ? antdTheme.darkAlgorithm : antdTheme.defaultAlgorithm,
    token: {
      // 1. Brand Palette
      colorPrimary: "#a3e635", // Lime Sprint (Primary Action)
      colorTextLightSolid: "#ffffff", // Crisp white text on dark solid elements (Tooltips, solid badges, etc.)
      colorBgSpotlight: palette.tooltip,
      colorBgLayout: palette.layout,
      colorBgContainer: palette.container,
      colorText: palette.text,
      colorTextSecondary: palette.textSecondary,
      colorBorder: palette.border,
      colorBorderSecondary: palette.border,

      // 2. Feedback / Learning Status
      colorSuccess: "#059669", // Completed, Passed quiz
      colorError: "#ef4444", // Failed, Expired, Input error
      colorWarning: "#f59e0b", // Due soon, Warning
      colorInfo: "#2563eb", // Instructor note, info

      // 3. Typography & Shapes
      fontFamily: `'Geist', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif`,
      borderRadius: 4, // 4px for buttons, inputs
      controlHeight: 40, // 40px default height
      controlHeightLG: 46, // 46px large buttons
    },
    components: {
      Button: {
        borderRadius: 4,
        fontWeight: 500,
        primaryColor: "#262626", // CRITICAL: Ink text on Lime background for primary button
        primaryShadow: `2px 2px 0px 0px ${palette.shadow}`, // Hard offset shadow for primary CTA
      },
      Input: {
        borderRadius: 4,
        colorBorder: palette.border,
      },
      Card: {
        borderRadiusLG: 8, // 8px for cards
        colorBorderSecondary: palette.border,
      },
      Tag: {
        borderRadiusSM: 9999, // Pill tags
      },
      Progress: {
        defaultColor: "#a3e635", // Lime progress stroke
      },
      Collapse: {
        borderRadiusLG: 8,
        colorBorder: palette.border,
      },
    },
  };
};

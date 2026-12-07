import { theme as antdTheme } from "antd";
import type { ThemeConfig } from "antd";

export type ThemeMode = "light" | "dark";

interface Palette {
  layout: string;
  container: string;
  text: string;
  textSecondary: string;
  textMuted: string;
  success: string;
  error: string;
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
    textMuted: "#6b6b6b", // Captions, placeholders (5.3:1 on white)
    success: "#047857",
    error: "#dc2626",
    border: "#e5e5e5", // Rule (Dividers, borders)
    tooltip: "#262626", // Ink background for Tooltips
    shadow: "#262626",
  },
  dark: {
    layout: "#141414",
    container: "#1f1f1f",
    text: "#f0f0f0",
    textSecondary: "#b3b3b3",
    textMuted: "#9a9a9a",
    success: "#34d399",
    error: "#f87171",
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
      colorTextDescription: palette.textMuted,
      colorTextTertiary: palette.textMuted,
      colorTextPlaceholder: palette.textMuted,
      colorBorder: palette.border,
      colorBorderSecondary: palette.border,

      // 2. Feedback / Learning Status
      colorSuccess: palette.success, // Completed, Passed quiz
      colorError: palette.error, // Failed, Expired, Input error
      colorWarning: "#f59e0b", // Due soon, Warning
      colorInfo: "#2563eb", // Instructor note, info

      // 3. Typography & Shapes
      fontSizeHeading1: 30, // page titles are h1 but keep the h2 size the design uses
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
      // Lime on a light surface is 1.5:1, so the selected nav/tab label stays ink; lime stays on the indicator line.
      Menu: {
        itemSelectedColor: palette.text,
        horizontalItemSelectedColor: palette.text,
        itemHoverColor: palette.text,
        horizontalItemHoverColor: palette.text,
      },
      Tabs: {
        itemSelectedColor: palette.text,
        itemHoverColor: palette.text,
        itemActiveColor: palette.text,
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

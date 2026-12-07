import React from "react";
import { Typography, Button, Progress, Tooltip, Divider, theme } from "antd";
import { HomeIcon, PanelLeftCloseIcon, PanelLeftOpenIcon, TrophyIcon } from "../../../components/icons";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { useIsMobile } from "../../../hooks/useIsMobile";
import { LanguageSwitcher } from "../../../components/LanguageSwitcher";
import { ThemeToggle } from "../../../components/ThemeToggle";
import { useThemeMode } from "../../../theme/useThemeMode";

const { Text } = Typography;

interface LearningHeaderProps {
  courseTitle: string;
  lessonTitle: string;
  courseSlug: string;
  progressPercent: number;
  completedLessons: number;
  totalLessons: number;
  sidebarCollapsed: boolean;
  onToggleSidebar: () => void;
}

export const LearningHeader: React.FC<LearningHeaderProps> = ({
  courseTitle,
  lessonTitle,
  // courseSlug,
  progressPercent,
  completedLessons,
  totalLessons,
  sidebarCollapsed,
  onToggleSidebar,
}) => {
  const { t } = useTranslation("learning");
  const { token } = theme.useToken();
  const isMobile = useIsMobile();
  const { mode } = useThemeMode();

  return (
    <header
      style={{
        height: 64,
        backgroundColor:
          mode === "dark" ? "var(--c-surface)" : token.colorPrimaryBg,
        borderBottom: `1px solid ${token.colorBorder}`, // #e5e5e5
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        padding: isMobile ? "0 12px" : "0 24px",
        position: "sticky",
        top: 0,
        zIndex: 100,
        boxShadow: "0 1px 2px 0 rgba(0, 0, 0, 0.03)",
      }}
    >
      {/* Left: Back button & Course / Lesson Title */}
      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: isMobile ? 10 : 14,
          minWidth: 0,
        }}
      >
        <Tooltip title={t("header.backToHome")}>
          <Link to={`/`}>
            <Button
              type="default"
              aria-label={t("header.backToHome")}
              icon={
                <HomeIcon
                  style={{ color: token.colorText, fontSize: 15 }}
                />
              }
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                backgroundColor: token.colorBgContainer,
                borderColor: token.colorBorder,
                borderRadius: 4,
                height: 38,
                width: 38,
                boxShadow: "1px 1px 0px 0px var(--c-shadow)",
              }}
            />
          </Link>
        </Tooltip>

        {!isMobile && (
          <Divider
            type="vertical"
            style={{ borderColor: token.colorBorder, height: 26 }}
          />
        )}

        <div style={{ minWidth: 0 }}>
          {!isMobile && (
            <Text
              type="secondary"
              style={{
                fontSize: 12,
                fontWeight: 500,
                display: "block",
                whiteSpace: "nowrap",
                overflow: "hidden",
                textOverflow: "ellipsis",
              }}
            >
              {courseTitle}
            </Text>
          )}
          <Text
            strong
            style={{
              color: token.colorText,
              fontSize: 15,
              display: "block",
              whiteSpace: "nowrap",
              overflow: "hidden",
              textOverflow: "ellipsis",
              letterSpacing: -0.2,
            }}
          >
            {lessonTitle}
          </Text>
        </div>
      </div>

      {/* Right: Progress Tracker & Sidebar Toggle */}
      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: isMobile ? 10 : 18,
          flexShrink: 0,
        }}
      >
        {/* Progress Indicator */}
        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          {isMobile ? (
            <Text
              style={{ color: token.colorText, fontSize: 12, fontWeight: 700 }}
            >
              {progressPercent}%
            </Text>
          ) : (
            <div
              style={{
                display: "flex",
                flexDirection: "column",
                alignItems: "flex-end",
              }}
            >
              <Text
                style={{
                  color: token.colorText,
                  fontSize: 13,
                  fontWeight: 700,
                }}
              >
                {t("header.lessonsProgress", { completed: completedLessons, total: totalLessons, percent: progressPercent })}
              </Text>
              <Text type="secondary" style={{ fontSize: 12 }}>
                {progressPercent === 100 ? t("header.completed") : t("header.inProgress")}
              </Text>
            </div>
          )}

          <Progress
            percent={progressPercent}
            size="small"
            strokeColor="#059669"
            trailColor="var(--c-border)"
            style={{ width: isMobile ? 48 : 100, margin: 0 }}
            showInfo={false}
          />

          {progressPercent === 100 && (
            <Tooltip title={t("header.allCompletedCongrats")}>
              <TrophyIcon style={{ color: "var(--c-success-text)", fontSize: 18 }} />
            </Tooltip>
          )}
        </div>

        {!isMobile && (
          <>
            <LanguageSwitcher />
            <ThemeToggle />
            <Divider
              type="vertical"
              style={{ borderColor: token.colorBorder, height: 26 }}
            />
          </>
        )}

        {/* Sidebar Toggle Button */}
        <Tooltip
          title={
            sidebarCollapsed ? t("header.expandSidebar") : t("header.collapseSidebar")
          }
        >
          <Button
            aria-label={sidebarCollapsed ? t("header.expandSidebar") : t("header.collapseSidebar")}
            type="default"
            icon={
              sidebarCollapsed ? (
                <PanelLeftOpenIcon
                  style={{ color: token.colorText, fontSize: 15 }}
                />
              ) : (
                <PanelLeftCloseIcon
                  style={{ color: token.colorText, fontSize: 15 }}
                />
              )
            }
            onClick={onToggleSidebar}
            style={{
              backgroundColor: token.colorBgContainer,
              borderColor: token.colorBorder,
              borderRadius: 4,
              height: 38,
              width: 38,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              boxShadow: "1px 1px 0px 0px var(--c-shadow)",
            }}
          />
        </Tooltip>
      </div>
    </header>
  );
};

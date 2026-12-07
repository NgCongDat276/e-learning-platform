import React from "react";
import { Typography, Collapse, Tag, Drawer, theme } from "antd";
import { CircleCheckIcon } from "../../../components/icons";
import { useTranslation } from "react-i18next";
import type {
  ClassroomLesson,
  ClassroomChapter,
} from "../../../types/enrollment.types";
import { useIsMobile } from "../../../hooks/useIsMobile";

const { Title, Text } = Typography;

interface LearningSidebarProps {
  chapters: ClassroomChapter[];
  activeLessonId?: string;
  totalLessons: number;
  collapsed: boolean;
  onSelectLesson: (lesson: ClassroomLesson) => void;
  onClose: () => void;
  formatDuration: (seconds?: number | null) => string;
}

export const LearningSidebar: React.FC<LearningSidebarProps> = ({
  chapters,
  activeLessonId,
  totalLessons,
  collapsed,
  onSelectLesson,
  onClose,
  formatDuration,
}) => {
  const { t } = useTranslation("learning");
  const { token } = theme.useToken();
  const isMobile = useIsMobile();

  const body = (
    <>
      {/* Sidebar Header */}
      <div
        style={{
          padding: "20px 20px 16px 20px",
          borderBottom: `1px solid ${token.colorBorder}`,
          backgroundColor: "var(--c-surface-alt)",
        }}
      >
        <Title
          level={4}
          style={{ margin: 0, fontSize: 16, letterSpacing: -0.3 }}
        >
          {t("sidebar.title")}
        </Title>
        <Text
          type="secondary"
          style={{ fontSize: 12, marginTop: 4, display: "block" }}
        >
          {t("sidebar.chapterCount", { count: chapters.length })} · {t("sidebar.lessonCount", { count: totalLessons })}
        </Text>
      </div>

      {/* Chapters & Lessons Tree Accordion */}
      <div style={{ flex: 1, overflowY: "auto", padding: "12px" }}>
        <Collapse
          defaultActiveKey={chapters.map((ch) => ch.id)}
          ghost
          expandIconPosition="end"
          items={chapters.map((chapter, chIdx) => {
            const chapterCompletedCount = chapter.lessons.filter(
              (l) => l.is_completed,
            ).length;

            return {
              key: chapter.id,
              label: (
                <div style={{ display: "flex", flexDirection: "column" }}>
                  <Text strong style={{ color: token.colorText, fontSize: 14 }}>
                    {t("sidebar.chapterLabel", { number: chIdx + 1, title: chapter.title })}
                  </Text>
                  <Text type="secondary" style={{ fontSize: 12 }}>
                    {t("sidebar.chapterCompleted", { completed: chapterCompletedCount, total: chapter.lessons.length })}
                  </Text>
                </div>
              ),
              children: (
                <div
                  style={{ display: "flex", flexDirection: "column", gap: 4 }}
                >
                  {chapter.lessons.map((lesson, lIdx) => {
                    const isActive = activeLessonId === lesson.id;

                    return (
                      <div
                        key={lesson.id}
                        onClick={() => onSelectLesson(lesson)}
                        style={{
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "space-between",
                          padding: "10px 12px",
                          borderRadius: 4,
                          cursor: "pointer",
                          backgroundColor: isActive ? "var(--c-success-bg)" : "transparent",
                          borderLeft: isActive
                            ? "3px solid #a3e635"
                            : "3px solid transparent",
                          border: isActive
                            ? "1px solid var(--c-success-border)"
                            : "1px solid transparent",
                          borderLeftWidth: isActive ? 3 : 1,
                          transition: "all 0.15s ease",
                        }}
                      >
                        <div
                          style={{
                            display: "flex",
                            alignItems: "center",
                            gap: 10,
                            minWidth: 0,
                          }}
                        >
                          {/* Completion Checkmark */}
                          {lesson.is_completed ? (
                            <CircleCheckIcon
                              style={{
                                color: "var(--c-success-text)",
                                fontSize: 16,
                                flexShrink: 0,
                              }}
                            />
                          ) : (
                            <div
                              style={{
                                width: 16,
                                height: 16,
                                borderRadius: 9999,
                                border: `1.5px solid ${token.colorBorder}`,
                                flexShrink: 0,
                                backgroundColor: token.colorBgContainer,
                              }}
                            />
                          )}

                          {/* Lesson Title */}
                          <div style={{ minWidth: 0 }}>
                            <Text
                              style={{
                                color: isActive
                                  ? token.colorText
                                  : lesson.is_completed
                                    ? token.colorTextSecondary
                                    : token.colorText,
                                fontSize: 13,
                                fontWeight: isActive ? 700 : 400,
                                display: "block",
                                whiteSpace: "nowrap",
                                overflow: "hidden",
                                textOverflow: "ellipsis",
                              }}
                            >
                              {chIdx + 1}.{lIdx + 1} {lesson.title}
                            </Text>
                          </div>
                        </div>

                        {/* Duration or Type Badge */}
                        <div style={{ flexShrink: 0, marginLeft: 8 }}>
                          {lesson.lesson_type === "video" ? (
                            <Text type="secondary" style={{ fontSize: 11 }}>
                              {formatDuration(lesson.duration_seconds)}
                            </Text>
                          ) : lesson.lesson_type === "quiz" ? (
                            <Tag
                              style={{
                                fontSize: 10,
                                borderRadius: 4,
                                margin: 0,
                                backgroundColor: "var(--c-warning-bg)",
                                borderColor: "var(--c-warning-border)",
                                color: "var(--c-warning-text)",
                                fontWeight: 600,
                              }}
                            >
                              {t("sidebar.quiz")}
                            </Tag>
                          ) : (
                            <Text type="secondary" style={{ fontSize: 11 }}>
                              {t("sidebar.read")}
                            </Text>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              ),
            };
          })}
        />
      </div>
    </>
  );

  if (isMobile) {
    return (
      <Drawer
        open={!collapsed}
        onClose={onClose}
        placement="right"
        size="85%"
        styles={{ body: { padding: 0 } }}
      >
        {body}
      </Drawer>
    );
  }

  if (collapsed) return null;

  return (
    <aside
      style={{
        width: "23%",
        minWidth: 360,
        flexShrink: 0,
        backgroundColor: token.colorBgContainer, // #ffffff
        borderLeft: `1px solid ${token.colorBorder}`, // #e5e5e5
        overflowY: "auto",
        display: "flex",
        flexDirection: "column",
        boxShadow: "-1px 0 3px 0 rgba(0, 0, 0, 0.02)",
      }}
    >
      {body}
    </aside>
  );
};

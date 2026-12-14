import React, { useState, useEffect } from "react";
import { Typography, Space, Button, Tag, Skeleton, theme } from "antd";
import {
  CircleCheckIcon,
  ClockIcon,
  DownloadIcon,
  ExternalLinkIcon,
  FileTextIcon,
} from "../../../components/icons";
import { useTranslation } from "react-i18next";
import { getLessonResourcesApi } from "../../../api/lesson-resource.api";
import type {
  ClassroomLesson,
  ClassroomChapter,
} from "../../../types/enrollment.types";
import type { LessonResource } from "../../../types/ai-tutor.types";
import { QuizEngine } from "./quizz_lesson";
import { LessonCommentsSection } from "./comments";

const { Title, Text, Paragraph } = Typography;

const LESSON_TYPE_LABEL_KEYS: Record<string, string> = {
  video: "lessonContent.typeVideo",
  text: "lessonContent.typeText",
  quiz: "lessonContent.typeQuiz",
};

function formatFileSize(bytes?: number | null): string {
  if (!bytes || bytes <= 0) return "";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function getFileExtensionLabel(fileName: string, mimeType: string): string {
  const match = fileName.match(/\.([a-z0-9]+)$/i);
  if (match) return match[1].toUpperCase();
  if (mimeType === "application/pdf") return "PDF";
  return "FILE";
}

interface LessonContentProps {
  lesson: ClassroomLesson;
  chapter: ClassroomChapter | null;
  togglingCompletion: boolean;
  onToggleComplete: () => void;
  formatDuration: (seconds?: number | null) => string;
  onTakingQuizChange?: (taking: boolean) => void;
}

export const LessonContent: React.FC<LessonContentProps> = ({
  lesson,
  chapter,
  togglingCompletion,
  onToggleComplete,
  formatDuration,
  onTakingQuizChange,
}) => {
  const { t } = useTranslation("learning");
  const { token } = theme.useToken();
  const [takingQuizLessonId, setTakingQuizLessonId] = useState<string | null>(
    null
  );
  const [resourceState, setResourceState] = useState<{
    lessonId: string | null;
    items: LessonResource[];
  }>({ lessonId: null, items: [] });

  useEffect(() => {
    if (lesson.lesson_type === "quiz") return;

    let ignore = false;
    const loadResources = async () => {
      try {
        const res = await getLessonResourcesApi(lesson.id);
        if (!ignore) {
          setResourceState({
            lessonId: lesson.id,
            items: res.success && res.data ? res.data : [],
          });
        }
      } catch {
        if (!ignore) {
          setResourceState({ lessonId: lesson.id, items: [] });
        }
      }
    };

    void loadResources();

    return () => {
      ignore = true;
    };
  }, [lesson.id, lesson.lesson_type]);

  const resources =
    lesson.lesson_type === "quiz" || resourceState.lessonId !== lesson.id
      ? []
      : resourceState.items;
  const loadingResources =
    lesson.lesson_type !== "quiz" && resourceState.lessonId !== lesson.id;

  const isTakingQuiz =
    lesson.lesson_type === "quiz" && takingQuizLessonId === lesson.id;

  const showLegacyTextPdf =
    lesson.lesson_type === "text" &&
    Boolean(lesson.content_url) &&
    !resources.some((r) => r.file_url === lesson.content_url);

  return (
    <div style={{ marginTop: 0 }}>
      {/* 1. Header Bar: Meta Info & Mark as Complete Button */}
      <div
        style={{
          display: "flex",
          alignItems: "flex-start",
          justifyContent: "space-between",
          flexWrap: "wrap",
          gap: 16,
          paddingBottom: 20,
          borderBottom: `1px solid ${token.colorBorder}`,
          marginBottom: 24,
        }}
      >
        <div>
          <Space size="middle" wrap style={{ marginBottom: 8 }}>
            <Tag
              style={{
                borderRadius: 9999,
                fontWeight: 700,
                fontSize: 12,
                textTransform: "uppercase",
                backgroundColor:
                  lesson.lesson_type === "video"
                    ? "var(--c-info-bg)"
                    : lesson.lesson_type === "quiz"
                      ? "var(--c-warning-bg)"
                      : "var(--c-success-bg)",
                color:
                  lesson.lesson_type === "video"
                    ? "var(--c-info-text)"
                    : lesson.lesson_type === "quiz"
                      ? "var(--c-warning-text)"
                      : "var(--c-success-text)",
                border: `1px solid ${
                  lesson.lesson_type === "video"
                    ? "var(--c-info-border)"
                    : lesson.lesson_type === "quiz"
                      ? "var(--c-warning-border)"
                      : "var(--c-success-border)"
                }`,
              }}
            >
              {LESSON_TYPE_LABEL_KEYS[lesson.lesson_type]
                ? t(LESSON_TYPE_LABEL_KEYS[lesson.lesson_type])
                : lesson.lesson_type}
            </Tag>

            {chapter && (
              <Text type="secondary" style={{ fontSize: 13 }}>
                {t("lessonContent.chapter")}:{" "}
                <Text strong style={{ color: token.colorText }}>
                  {chapter.title}
                </Text>
              </Text>
            )}

            {lesson.duration_seconds ? (
              <Space size={4}>
                <ClockIcon
                  style={{ color: token.colorTextSecondary, fontSize: 12 }}
                />
                <Text type="secondary" style={{ fontSize: 12 }}>
                  {formatDuration(lesson.duration_seconds)}
                </Text>
              </Space>
            ) : null}
          </Space>

          <Title
            level={1}
            style={{ margin: 0, fontSize: 26, letterSpacing: -0.5 }}
          >
            {lesson.title}
          </Title>
        </div>

        {/* Complete button for video/text, or Passed badge for quiz */}
        {lesson.lesson_type === "quiz" ? (
          lesson.is_completed ? (
            <Tag
              style={{
                borderRadius: 4,
                fontWeight: 600,
                fontSize: 13,
                padding: "6px 14px",
                backgroundColor: "var(--c-success-bg)",
                border: "1px solid var(--c-success-border)",
                color: "var(--c-success-text)",
                display: "inline-flex",
                alignItems: "center",
                gap: 6,
              }}
            >
              <CircleCheckIcon style={{ color: "var(--c-success-text)" }} />
              {t("lessonContent.assessmentPassed")}
            </Tag>
          ) : null
        ) : (
          <Button
            size="middle"
            loading={togglingCompletion}
            icon={
              lesson.is_completed ? (
                <CircleCheckIcon style={{ color: "var(--c-success-text)" }} />
              ) : (
                <CircleCheckIcon />
              )
            }
            onClick={onToggleComplete}
            style={{
              borderRadius: 4,
              fontWeight: 600,
              backgroundColor: lesson.is_completed
                ? "var(--c-success-bg)"
                : token.colorBgContainer,
              borderColor: lesson.is_completed ? "var(--c-success-border)" : token.colorBorder,
              color: lesson.is_completed ? "var(--c-success-text)" : token.colorText,
              boxShadow: "1px 1px 0px 0px var(--c-shadow)",
            }}
          >
            {lesson.is_completed ? t("lessonContent.completed") : t("lessonContent.markCompleted")}
          </Button>
        )}
      </div>

      {/* 2. Reading Article / Text Notes Content */}
      {lesson.lesson_content && (
        <div
          style={{
            backgroundColor: token.colorBgContainer,
            padding: "28px 32px",
            borderRadius: 8,
            border: `1px solid ${token.colorBorder}`,
            boxShadow: "1px 1px 0px 0px var(--c-shadow)",
            marginBottom: 24,
          }}
        >
          <Title
            level={4}
            style={{
              marginTop: 0,
              marginBottom: 16,
              fontSize: 18,
              letterSpacing: -0.3,
            }}
          >
            {t("lessonContent.walkthroughTitle")}
          </Title>
          <Paragraph
            style={{
              fontSize: 16,
              lineHeight: 1.7,
              color: token.colorText,
              whiteSpace: "pre-wrap",
              margin: 0,
            }}
          >
            {lesson.lesson_content}
          </Paragraph>
        </div>
      )}

      {/* 3. Lesson Materials & Downloads (for both video & text lessons) */}
      {lesson.lesson_type !== "quiz" &&
        (loadingResources || resources.length > 0) && (
          <div
            style={{
              backgroundColor: token.colorBgContainer,
              border: `1px solid ${token.colorBorder}`,
              borderRadius: 8,
              padding: "20px 24px",
              boxShadow: "1px 1px 0px 0px var(--c-shadow)",
              marginBottom: 24,
            }}
          >
            <div
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                flexWrap: "wrap",
                gap: 8,
                marginBottom: 14,
              }}
            >
              <Space size={8} align="center">
                <FileTextIcon
                  style={{ fontSize: 18, color: token.colorText }}
                />
                <Title
                  level={4}
                  style={{
                    margin: 0,
                    fontSize: 16,
                    letterSpacing: -0.3,
                  }}
                >
                  {t("lessonContent.materialsTitle")}
                </Title>
              </Space>

              {!loadingResources && resources.length > 0 && (
                <Tag
                  style={{
                    borderRadius: 9999,
                    margin: 0,
                    fontSize: 12,
                    fontWeight: 600,
                    backgroundColor: token.colorBgLayout,
                    color: token.colorText,
                    border: `1px solid ${token.colorText}`,
                  }}
                >
                  {t("lessonContent.materialsCount", {
                    count: resources.length,
                  })}
                </Tag>
              )}
            </div>

            {loadingResources ? (
              <Skeleton active paragraph={{ rows: 2 }} title={false} />
            ) : (
              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "repeat(auto-fill, minmax(280px, 1fr))",
                  gap: 12,
                }}
              >
                {resources.map((resource) => {
                  const ext = getFileExtensionLabel(
                    resource.file_name,
                    resource.mime_type
                  );
                  const isPdf =
                    ext === "PDF" || resource.mime_type === "application/pdf";
                  const sizeText = formatFileSize(resource.file_size);

                  return (
                    <div
                      key={resource.id}
                      style={{
                        padding: "12px 14px",
                        borderRadius: 8,
                        border: `1px solid ${token.colorBorder}`,
                        backgroundColor: token.colorBgLayout,
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "space-between",
                        gap: 12,
                      }}
                    >
                      <div
                        style={{
                          display: "flex",
                          alignItems: "center",
                          gap: 12,
                          minWidth: 0,
                          flex: 1,
                        }}
                      >
                        <div
                          style={{
                            width: 40,
                            height: 40,
                            borderRadius: 6,
                            backgroundColor: isPdf
                              ? "var(--c-success-bg)"
                              : "var(--c-info-bg)",
                            border: `1px solid ${
                              isPdf
                                ? "var(--c-success-border)"
                                : "var(--c-info-border)"
                            }`,
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "center",
                            flexShrink: 0,
                          }}
                        >
                          <FileTextIcon
                            style={{
                              fontSize: 18,
                              color: isPdf
                                ? "var(--c-success-text)"
                                : "var(--c-info-text)",
                            }}
                          />
                        </div>

                        <div style={{ minWidth: 0, flex: 1 }}>
                          <Text
                            strong
                            ellipsis={{ tooltip: resource.file_name }}
                            style={{
                              fontSize: 14,
                              display: "block",
                              color: token.colorText,
                            }}
                          >
                            {resource.file_name}
                          </Text>
                          <Text type="secondary" style={{ fontSize: 12 }}>
                            {sizeText ? `${ext} · ${sizeText}` : ext}
                          </Text>
                        </div>
                      </div>

                      <a
                        href={resource.file_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        style={{ flexShrink: 0 }}
                      >
                        <Button
                          size="small"
                          type={isPdf ? "primary" : "default"}
                          icon={isPdf ? <ExternalLinkIcon /> : <DownloadIcon />}
                          style={
                            isPdf
                              ? {
                                  borderRadius: 4,
                                  fontWeight: 700,
                                  backgroundColor: token.colorPrimary,
                                  color: "var(--c-ink-fixed)",
                                  border: `1px solid ${token.colorText}`,
                                  boxShadow: "var(--shadow-hard)",
                                }
                              : {
                                  borderRadius: 4,
                                  fontWeight: 600,
                                  backgroundColor: token.colorBgContainer,
                                  color: token.colorText,
                                  borderColor: token.colorText,
                                  boxShadow: "1px 1px 0px 0px var(--c-shadow)",
                                }
                          }
                        >
                          {isPdf
                            ? t("lessonContent.openMaterial")
                            : t("lessonContent.downloadMaterial")}
                        </Button>
                      </a>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

      {/* 3b. Legacy Downloadable PDF / R2 Attachment (backward compatible) */}
      {showLegacyTextPdf && lesson.content_url && (
        <div
          style={{
            backgroundColor: token.colorBgContainer,
            border: `1px solid ${token.colorBorder}`,
            borderRadius: 8,
            padding: "20px 24px",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            boxShadow: "1px 1px 0px 0px var(--c-shadow)",
            marginBottom: 24,
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
            <div
              style={{
                width: 44,
                height: 44,
                borderRadius: 6,
                backgroundColor: "var(--c-success-bg)",
                border: "1px solid var(--c-success-border)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <FileTextIcon style={{ fontSize: 22, color: "var(--c-success-text)" }} />
            </div>
            <div>
              <Text
                strong
                style={{
                  fontSize: 15,
                  display: "block",
                  color: token.colorText,
                }}
              >
                {t("lessonContent.documentTitle")}
              </Text>
              <Text type="secondary" style={{ fontSize: 12 }}>
                {t("lessonContent.documentHosting")}
              </Text>
            </div>
          </div>

          <a
            href={lesson.content_url}
            target="_blank"
            rel="noopener noreferrer"
          >
            <Button
              type="primary"
              style={{
                borderRadius: 4,
                fontWeight: 700,
                backgroundColor: token.colorPrimary, // #a3e635
                color: "var(--c-ink-fixed)", // #262626
                border: `1px solid ${token.colorText}`,
                boxShadow: "var(--shadow-hard)",
              }}
            >
              {t("lessonContent.openPdf")}
            </Button>
          </a>
        </div>
      )}

      {/* 4. Interactive Quiz Assessment Engine */}
      {lesson.lesson_type === "quiz" && (
        <QuizEngine
          lessonId={lesson.id}
          lessonTitle={lesson.title}
          isLessonCompleted={lesson.is_completed}
          onLessonPassed={lesson.is_completed ? undefined : onToggleComplete}
          onTakingStateChange={(taking) => {
            setTakingQuizLessonId(taking ? lesson.id : null);
            onTakingQuizChange?.(taking);
          }}
        />
      )}

      {/* 5. Lesson Discussion & Q&A Section (Hidden during active quiz taking) */}
      {!isTakingQuiz && <LessonCommentsSection lessonId={lesson.id} />}
    </div>
  );
};

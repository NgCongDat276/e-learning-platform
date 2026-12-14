import React, { useState, useEffect, useCallback } from 'react';
import {
  Typography,
  Card,
  Button,
  Space,
  Tag,
  Breadcrumb,
  Skeleton,
  Popconfirm,
  Tooltip,
  Divider,
  App,
  theme,
} from 'antd';
import { ArrowDownIcon, ArrowLeftIcon, ArrowUpIcon, BookIcon, BookOpenIcon, CircleCheckIcon, CircleHelpIcon, CirclePlayIcon, ClockIcon, CloudUploadIcon, DatabaseIcon, FileTextIcon, PencilIcon, PlusIcon, SettingsIcon, Trash2Icon, ZapIcon } from "../../components/icons";
import { useParams, Link } from 'react-router-dom';
import { isAxiosError } from 'axios';
import { Trans, useTranslation } from 'react-i18next';
import i18n from '../../i18n';
import { getCourseBySlugApi } from '../../api/course.api';
import {
  getChaptersByCourseApi,
  reorderChaptersApi,
  deleteChapterApi,
} from '../../api/chapter.api';
import {
  reorderLessonsApi,
  deleteLessonApi,
} from '../../api/lesson.api';
import type { CourseDetail } from '../../types/course.types';
import type { Chapter } from '../../types/chapter.types';
import type { Lesson } from '../../types/lesson.types';
import { ChapterModal } from './components/ChapterModal';
import { LessonModal } from './components/LessonModal';
import { QuizConfigModal } from './components/QuizConfigModal';
import { QuestionBankDrawer } from './components/QuestionBankDrawer';
import { LessonKnowledgeDrawer } from './components/LessonKnowledgeDrawer';
import { EmptyState } from "../../components/EmptyState";

const { Title, Text, Paragraph } = Typography;

export const CourseBuilderPage: React.FC = () => {
  const { t } = useTranslation('courseBuilder');
  const { token } = theme.useToken();
  const { message } = App.useApp();
  const { courseId } = useParams<{ courseId: string }>();

  const [course, setCourse] = useState<CourseDetail | null>(null);
  const [chapters, setChapters] = useState<Chapter[]>([]);
  const [loading, setLoading] = useState<boolean>(true);

  // Chapter Modal state
  const [chapterModalOpen, setChapterModalOpen] = useState<boolean>(false);
  const [chapterToEdit, setChapterToEdit] = useState<Chapter | null>(null);

  // Lesson Modal state
  const [lessonModalOpen, setLessonModalOpen] = useState<boolean>(false);
  const [lessonToEdit, setLessonToEdit] = useState<Lesson | null>(null);
  const [activeChapterId, setActiveChapterId] = useState<string>('');
  const [activeChapterTitle, setActiveChapterTitle] = useState<string>('');

  // Quiz & Question Bank state
  const [questionBankDrawerOpen, setQuestionBankDrawerOpen] = useState<boolean>(false);
  const [quizConfigModalOpen, setQuizConfigModalOpen] = useState<boolean>(false);
  const [quizLessonToConfigure, setQuizLessonToConfigure] = useState<Lesson | null>(null);

  // Lesson Materials & AI Knowledge Drawer state
  const [knowledgeDrawerOpen, setKnowledgeDrawerOpen] = useState<boolean>(false);
  const [knowledgeLesson, setKnowledgeLesson] = useState<Lesson | null>(null);

  const handleOpenQuizConfig = (lesson: Lesson) => {
    setQuizLessonToConfigure(lesson);
    setQuizConfigModalOpen(true);
  };

  const handleOpenKnowledgeDrawer = (lesson: Lesson) => {
    setKnowledgeLesson(lesson);
    setKnowledgeDrawerOpen(true);
  };

  // Fetch course & chapters data
  const fetchData = useCallback(async () => {
    if (!courseId) return;
    setLoading(true);
    try {
      const [courseRes, chaptersRes] = await Promise.all([
        getCourseBySlugApi(courseId),
        getChaptersByCourseApi(courseId),
      ]);

      if (courseRes.success && courseRes.data) {
        setCourse(courseRes.data);
      }
      if (chaptersRes.success && chaptersRes.data) {
        setChapters(chaptersRes.data);
      }
    } catch (error: unknown) {
      if (isAxiosError(error) && error.response?.data?.message) {
        message.error(error.response.data.message);
      } else {
        message.error(i18n.t('courseBuilder:loadFailed'));
      }
    } finally {
      setLoading(false);
    }
  }, [courseId, message]);

  useEffect(() => {
    let ignore = false;
    const run = async () => {
      await Promise.resolve();
      if (!ignore) {
        void fetchData();
      }
    };
    void run();
    return () => {
      ignore = true;
    };
  }, [fetchData]);

  // Open Add Chapter
  const handleOpenAddChapter = () => {
    setChapterToEdit(null);
    setChapterModalOpen(true);
  };

  // Open Edit Chapter
  const handleOpenEditChapter = (ch: Chapter) => {
    setChapterToEdit(ch);
    setChapterModalOpen(true);
  };

  // Delete Chapter
  const handleDeleteChapter = async (chId: string) => {
    try {
      const res = await deleteChapterApi(chId);
      if (res.success) {
        message.success(t('deleteChapterSuccess'));
        void fetchData();
      }
    } catch (error: unknown) {
      if (isAxiosError(error) && error.response?.data?.message) {
        message.error(error.response.data.message);
      } else {
        message.error(t('deleteChapterFailed'));
      }
    }
  };

  // Reorder Chapters Up/Down
  const handleMoveChapter = async (index: number, direction: 'up' | 'down') => {
    if (!courseId) return;
    const targetIndex = direction === 'up' ? index - 1 : index + 1;
    if (targetIndex < 0 || targetIndex >= chapters.length) return;

    const reordered = [...chapters];
    const [moved] = reordered.splice(index, 1);
    reordered.splice(targetIndex, 0, moved);

    const items = reordered.map((ch, idx) => ({
      id: ch.id,
      order_index: idx + 1,
    }));

    // Optimistic update
    setChapters(reordered);

    try {
      const res = await reorderChaptersApi({
        course_id: course?.id || courseId,
        items,
      });
      if (res.success && res.data) {
        setChapters(res.data);
      }
    } catch {
      message.error(t('reorderChapterFailed'));
      void fetchData();
    }
  };

  // Open Add Lesson
  const handleOpenAddLesson = (chapter: Chapter) => {
    setActiveChapterId(chapter.id);
    setActiveChapterTitle(chapter.title);
    setLessonToEdit(null);
    setLessonModalOpen(true);
  };

  // Open Edit Lesson
  const handleOpenEditLesson = (chapter: Chapter, lesson: Lesson) => {
    setActiveChapterId(chapter.id);
    setActiveChapterTitle(chapter.title);
    setLessonToEdit(lesson);
    setLessonModalOpen(true);
  };

  // Delete Lesson
  const handleDeleteLesson = async (lessonId: string) => {
    try {
      const res = await deleteLessonApi(lessonId);
      if (res.success) {
        message.success(t('deleteLessonSuccess'));
        void fetchData();
      }
    } catch (error: unknown) {
      if (isAxiosError(error) && error.response?.data?.message) {
        message.error(error.response.data.message);
      } else {
        message.error(t('deleteLessonFailed'));
      }
    }
  };

  // Reorder Lessons Up/Down inside a chapter
  const handleMoveLesson = async (
    chapterId: string,
    lessonIndex: number,
    direction: 'up' | 'down'
  ) => {
    const chapter = chapters.find((c) => c.id === chapterId);
    if (!chapter || !chapter.lessons) return;

    const lessons = [...chapter.lessons];
    const targetIndex = direction === 'up' ? lessonIndex - 1 : lessonIndex + 1;
    if (targetIndex < 0 || targetIndex >= lessons.length) return;

    const [moved] = lessons.splice(lessonIndex, 1);
    lessons.splice(targetIndex, 0, moved);

    const items = lessons.map((l, idx) => ({
      id: l.id,
      order_index: idx + 1,
    }));

    // Optimistic local update
    setChapters((prev) =>
      prev.map((c) => (c.id === chapterId ? { ...c, lessons } : c))
    );

    try {
      const res = await reorderLessonsApi({ chapter_id: chapterId, items });
      if (res.success && res.data) {
        setChapters((prev) =>
          prev.map((c) => (c.id === chapterId ? { ...c, lessons: res.data } : c))
        );
      }
    } catch {
      message.error(t('reorderLessonFailed'));
      void fetchData();
    }
  };

  const totalLessons = chapters.reduce(
    (acc, ch) => acc + (ch.lessons?.length || 0),
    0
  );

  const totalDurationSeconds = chapters.reduce((acc, ch) => {
    const chapterDur =
      ch.lessons?.reduce((d, l) => d + (l.duration_seconds || 0), 0) || 0;
    return acc + chapterDur;
  }, 0);

  const formatTotalDuration = (seconds: number) => {
    if (seconds <= 0) return t('duration.zero');
    const h = Math.floor(seconds / 3600);
    const m = Math.floor((seconds % 3600) / 60);
    if (h > 0) return t('duration.hoursMinutes', { h, m });
    return t('duration.minutes', { m });
  };

  if (loading) {
    return (
      <div style={{ padding: '24px 0' }}>
        <Skeleton active paragraph={{ rows: 2 }} />
        <Skeleton active paragraph={{ rows: 8 }} style={{ marginTop: 24 }} />
      </div>
    );
  }

  return (
    <div style={{ paddingBottom: 64 }}>
      {/* 1. Breadcrumb navigation */}
      <Breadcrumb
        style={{ marginBottom: 16 }}
        items={[
          { title: <Link to="/">{t('breadcrumb.home')}</Link> },
          { title: <Link to="/teacher/courses">{t('breadcrumb.workspace')}</Link> },
          { title: course?.title || t('breadcrumb.courseDetails') },
          { title: t('breadcrumb.builder') },
        ]}
      />

      {/* 2. Builder Header Card */}
      <div
        style={{
          marginBottom: 28,
          padding: '24px 28px',
          backgroundColor: token.colorBgContainer,
          borderRadius: 8,
          border: `1px solid ${token.colorBorder}`,
          boxShadow: '1px 1px 0px 0px var(--c-shadow)',
        }}
      >
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'flex-start',
            flexWrap: 'wrap',
            gap: 16,
          }}
        >
          <div>
            <Space size="middle" align="center" wrap style={{ marginBottom: 8 }}>
              <Link to="/teacher/courses">
                <Button
                  size="small"
                  icon={<ArrowLeftIcon />}
                  style={{ borderRadius: 4 }}
                >
                  {t('header.backToCourses')}
                </Button>
              </Link>
              <Tag
                style={{
                  borderRadius: 9999,
                  fontWeight: 700,
                  fontSize: 12,
                  textTransform: 'uppercase',
                  backgroundColor:
                    course?.status === 'published' ? 'var(--c-success-bg)' : 'var(--c-warning-bg)',
                  color: course?.status === 'published' ? 'var(--c-success-text)' : 'var(--c-warning-text)',
                  border: `1px solid ${
                    course?.status === 'published' ? 'var(--c-success-border)' : 'var(--c-warning-border)'
                  }`,
                }}
              >
                {t(`common:courseStatus.${course?.status || 'draft'}`, { defaultValue: course?.status })}
              </Tag>
              {course?.level && (
                <Tag style={{ borderRadius: 9999, textTransform: 'capitalize' }}>
                  {t(`common:level.${course.level}`, { defaultValue: course.level })}
                </Tag>
              )}
            </Space>

            <Title
              level={1}
              style={{ margin: 0, fontSize: 26, letterSpacing: -0.6 }}
            >
              {t('header.title', { title: course?.title ?? '' })}
            </Title>
            <Paragraph
              type="secondary"
              style={{ fontSize: 13, margin: '6px 0 0 0' }}
            >
              {t('header.subtitle')}
            </Paragraph>
          </div>

          {/* Actions: Question Banks & Add Chapter */}
          <Space size="middle" wrap>
            <Button
              size="large"
              icon={<DatabaseIcon />}
              onClick={() => setQuestionBankDrawerOpen(true)}
              style={{
                backgroundColor: token.colorBgContainer,
                color: token.colorText,
                border: `1px solid ${token.colorBorder}`,
                borderRadius: 4,
                fontWeight: 600,
                boxShadow: '1px 1px 0px 0px var(--c-shadow)',
              }}
            >
              {t('header.questionBanks')}
            </Button>

            <Button
              type="primary"
              size="large"
              icon={<PlusIcon />}
              onClick={handleOpenAddChapter}
              style={{
                backgroundColor: token.colorPrimary,
                color: 'var(--c-ink-fixed)',
                border: `1px solid ${token.colorText}`,
                borderRadius: 4,
                fontWeight: 600,
                boxShadow: '2px 2px 0px 0px var(--c-shadow)',
              }}
            >
              {t('header.addChapter')}
            </Button>
          </Space>
        </div>

        {/* Stats Strip */}
        <Divider style={{ margin: '18px 0 14px 0' }} />
        <Space size="large" wrap>
          <Space size="small">
            <BookIcon style={{ color: token.colorTextSecondary }} />
            <Text style={{ fontSize: 13 }}>
              <Trans
                i18nKey="stats.totalChapters"
                ns="courseBuilder"
                values={{ value: chapters.length }}
                components={{ b: <Text strong /> }}
              />
            </Text>
          </Space>
          <Space size="small">
            <CirclePlayIcon style={{ color: token.colorTextSecondary }} />
            <Text style={{ fontSize: 13 }}>
              <Trans
                i18nKey="stats.totalLessons"
                ns="courseBuilder"
                values={{ value: totalLessons }}
                components={{ b: <Text strong /> }}
              />
            </Text>
          </Space>
          <Space size="small">
            <ClockIcon style={{ color: token.colorTextSecondary }} />
            <Text style={{ fontSize: 13 }}>
              <Trans
                i18nKey="stats.totalDuration"
                ns="courseBuilder"
                values={{ value: formatTotalDuration(totalDurationSeconds) }}
                components={{ b: <Text strong /> }}
              />
            </Text>
          </Space>
          <Space size="small">
            <CloudUploadIcon style={{ color: 'var(--c-success-text)' }} />
            <Text type="secondary" style={{ fontSize: 13 }}>
              {t('stats.storageActive')}
            </Text>
          </Space>
        </Space>
      </div>

      {/* 3. Chapters & Lessons Tree */}
      {chapters.length === 0 ? (
        <div
          style={{
            padding: '64px 24px',
            backgroundColor: token.colorBgContainer,
            borderRadius: 8,
            border: `1px dashed ${token.colorBorder}`,
            textAlign: 'center',
          }}
        >
          <EmptyState icon={<BookOpenIcon />}
            description={
              <Space direction="vertical" size="small">
                <Text strong style={{ fontSize: 16 }}>
                  {t('empty.title')}
                </Text>
                <Text type="secondary">
                  {t('empty.description')}
                </Text>
              </Space>
            }
          >
            <Button
              type="primary"
              icon={<PlusIcon />}
              onClick={handleOpenAddChapter}
              style={{
                backgroundColor: token.colorPrimary,
                color: 'var(--c-ink-fixed)',
                border: `1px solid ${token.colorText}`,
                fontWeight: 600,
                marginTop: 12,
              }}
            >
              {t('empty.addFirst')}
            </Button>
          </EmptyState>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
          {chapters.map((chapter, chIdx) => {
            const isFirstChapter = chIdx === 0;
            const isLastChapter = chIdx === chapters.length - 1;
            const chapterLessons = chapter.lessons || [];

            return (
              <Card
                key={chapter.id}
                style={{
                  borderRadius: 8,
                  borderColor: token.colorBorder,
                  backgroundColor: token.colorBgContainer,
                  boxShadow: '1px 1px 0px 0px var(--c-shadow)',
                }}
                styles={{
                  body: { padding: '20px 24px' },
                }}
              >
                {/* Chapter Header */}
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    flexWrap: 'wrap',
                    gap: 12,
                    marginBottom: 16,
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                    <Tag
                      style={{
                        backgroundColor: 'var(--c-ink-fixed)',
                        color: token.colorPrimary,
                        fontWeight: 700,
                        fontSize: 12,
                        borderRadius: 4,
                        padding: '2px 8px',
                        border: 'none',
                      }}
                    >
                      {t('chapter.label', { number: chIdx + 1 })}
                    </Tag>
                    <div>
                      <Text strong style={{ fontSize: 17, color: token.colorText }}>
                        {chapter.title}
                      </Text>
                      <Text
                        type="secondary"
                        style={{ fontSize: 12, display: 'block', marginTop: 2 }}
                      >
                        {t('chapter.lessonCount', { count: chapterLessons.length })}
                      </Text>
                    </div>
                  </div>

                  {/* Chapter Actions */}
                  <Space size="small">
                    {/* Move Up */}
                    <Tooltip title={t('chapter.moveUp')}>
                      <Button
                        aria-label={t('chapter.moveUp')}
                        size="small"
                        icon={<ArrowUpIcon />}
                        disabled={isFirstChapter}
                        onClick={() => handleMoveChapter(chIdx, 'up')}
                        style={{ borderRadius: 4 }}
                      />
                    </Tooltip>

                    {/* Move Down */}
                    <Tooltip title={t('chapter.moveDown')}>
                      <Button
                        aria-label={t('chapter.moveDown')}
                        size="small"
                        icon={<ArrowDownIcon />}
                        disabled={isLastChapter}
                        onClick={() => handleMoveChapter(chIdx, 'down')}
                        style={{ borderRadius: 4 }}
                      />
                    </Tooltip>

                    {/* Edit Chapter */}
                    <Tooltip title={t('chapter.edit')}>
                      <Button
                        aria-label={t('chapter.edit')}
                        size="small"
                        icon={<PencilIcon />}
                        onClick={() => handleOpenEditChapter(chapter)}
                        style={{ borderRadius: 4 }}
                      />
                    </Tooltip>

                    {/* Delete Chapter */}
                    <Popconfirm
                      title={t('chapter.deleteConfirmTitle')}
                      description={t('chapter.deleteConfirmDesc')}
                      okText={t('common:actions.delete')}
                      cancelText={t('common:actions.cancel')}
                      okButtonProps={{ danger: true }}
                      onConfirm={() => handleDeleteChapter(chapter.id)}
                    >
                      <Tooltip title={t('chapter.delete')}>
                        <Button
                          aria-label={t('chapter.delete')}
                          size="small"
                          danger
                          icon={<Trash2Icon />}
                          style={{ borderRadius: 4 }}
                        />
                      </Tooltip>
                    </Popconfirm>

                    {/* Add Lesson Button */}
                    <Button
                      size="small"
                      type="primary"
                      icon={<PlusIcon />}
                      onClick={() => handleOpenAddLesson(chapter)}
                      style={{
                        backgroundColor: token.colorPrimary,
                        color: 'var(--c-ink-fixed)',
                        border: `1px solid ${token.colorText}`,
                        fontWeight: 600,
                        borderRadius: 4,
                        marginLeft: 6,
                      }}
                    >
                      {t('chapter.addLesson')}
                    </Button>
                  </Space>
                </div>

                {/* Chapter Lessons List */}
                <div
                  style={{
                    backgroundColor: token.colorBgLayout,
                    borderRadius: 6,
                    padding: 12,
                    border: `1px solid ${token.colorBorder}`,
                  }}
                >
                  {chapterLessons.length === 0 ? (
                    <div style={{ textAlign: 'center', padding: '16px 0' }}>
                      <Text type="secondary" style={{ fontSize: 13, fontStyle: 'italic' }}>
                        {t('chapter.noLessons')}
                      </Text>
                    </div>
                  ) : (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                      {chapterLessons.map((lesson, lIdx) => {
                        const isFirstLesson = lIdx === 0;
                        const isLastLesson = lIdx === chapterLessons.length - 1;

                        const renderTypeIcon = () => {
                          if (lesson.lesson_type === 'quiz') {
                            return <CircleHelpIcon style={{ color: 'var(--c-info-text)', fontSize: 16 }} />;
                          }
                          if (lesson.lesson_type === 'text') {
                            return <FileTextIcon style={{ color: 'var(--c-warning-text)', fontSize: 16 }} />;
                          }
                          return <CirclePlayIcon style={{ color: 'var(--c-success-text)', fontSize: 16 }} />;
                        };

                        const durationMinutes = lesson.duration_seconds
                          ? Math.ceil(lesson.duration_seconds / 60)
                          : 0;

                        return (
                          <div
                            key={lesson.id}
                            style={{
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'space-between',
                              padding: '10px 14px',
                              backgroundColor: token.colorBgContainer,
                              borderRadius: 4,
                              border: `1px solid ${token.colorBorder}`,
                              gap: 12,
                            }}
                          >
                            {/* Left info */}
                            <div style={{ display: 'flex', alignItems: 'center', gap: 12, minWidth: 0, flex: 1 }}>
                              <Text
                                strong
                                style={{
                                  fontSize: 12,
                                  color: token.colorTextSecondary,
                                  width: 28,
                                  flexShrink: 0,
                                }}
                              >
                                {chIdx + 1}.{lIdx + 1}
                              </Text>

                              {renderTypeIcon()}

                              <div style={{ minWidth: 0, flex: 1 }}>
                                <Text strong style={{ fontSize: 14, color: token.colorText, display: 'block' }} ellipsis>
                                  {lesson.title}
                                </Text>
                                <Space size="small" style={{ marginTop: 2 }}>
                                  <Tag style={{ fontSize: 12, borderRadius: 9999, textTransform: 'uppercase' }}>
                                    {t(`lessonTypes.${lesson.lesson_type}`, { defaultValue: lesson.lesson_type })}
                                  </Tag>
                                  {durationMinutes > 0 && (
                                    <Text type="secondary" style={{ fontSize: 12 }}>
                                      <ClockIcon style={{ marginRight: 3 }} />
                                      {t('lesson.minutes', { minutes: durationMinutes })}
                                    </Text>
                                  )}
                                  {lesson.content_url && (
                                    <Tag
                                      icon={<CircleCheckIcon />}
                                      style={{
                                        fontSize: 12,
                                        borderRadius: 9999,
                                        backgroundColor: 'var(--c-success-bg)',
                                        color: 'var(--c-success-text)',
                                        borderColor: 'var(--c-success-border)',
                                      }}
                                    >
                                      {t('lesson.mediaLinked')}
                                    </Tag>
                                  )}
                                </Space>
                              </div>
                            </div>

                            {/* Right action buttons */}
                            <Space size="small" style={{ flexShrink: 0 }}>
                              <Tooltip title={t('lesson.moveUp')}>
                                <Button
                                  aria-label={t('lesson.moveUp')}
                                  size="small"
                                  icon={<ArrowUpIcon />}
                                  disabled={isFirstLesson}
                                  onClick={() => handleMoveLesson(chapter.id, lIdx, 'up')}
                                  style={{ borderRadius: 4 }}
                                />
                              </Tooltip>

                              <Tooltip title={t('lesson.moveDown')}>
                                <Button
                                  aria-label={t('lesson.moveDown')}
                                  size="small"
                                  icon={<ArrowDownIcon />}
                                  disabled={isLastLesson}
                                  onClick={() => handleMoveLesson(chapter.id, lIdx, 'down')}
                                  style={{ borderRadius: 4 }}
                                />
                              </Tooltip>

                              {lesson.lesson_type !== 'quiz' && (
                                <Tooltip title={t('lesson.manageKnowledge')}>
                                  <Button
                                    aria-label={t('lesson.manageKnowledge')}
                                    size="small"
                                    icon={<ZapIcon />}
                                    onClick={() =>
                                      handleOpenKnowledgeDrawer(lesson as unknown as Lesson)
                                    }
                                    style={{
                                      borderRadius: 4,
                                      backgroundColor: 'var(--c-success-bg)',
                                      color: 'var(--c-success-text)',
                                      borderColor: 'var(--c-success-border)',
                                    }}
                                  />
                                </Tooltip>
                              )}

                              {lesson.lesson_type === 'quiz' && (
                                <Tooltip title={t('lesson.configureQuiz')}>
                                  <Button
                                    aria-label={t('lesson.configureQuiz')}
                                    size="small"
                                    icon={<SettingsIcon />}
                                    onClick={() =>
                                      handleOpenQuizConfig(lesson as unknown as Lesson)
                                    }
                                    style={{
                                      borderRadius: 4,
                                      backgroundColor: 'var(--c-info-bg)',
                                      color: 'var(--c-info-text)',
                                      borderColor: 'var(--c-info-border)',
                                    }}
                                  />
                                </Tooltip>
                              )}

                              <Tooltip title={t('lesson.edit')}>
                                <Button
                                  aria-label={t('lesson.edit')}
                                  size="small"
                                  icon={<PencilIcon />}
                                  onClick={() =>
                                    handleOpenEditLesson(chapter, lesson as unknown as Lesson)
                                  }
                                  style={{ borderRadius: 4 }}
                                />
                              </Tooltip>

                              <Popconfirm
                                title={t('lesson.deleteConfirmTitle')}
                                description={t('lesson.deleteConfirmDesc')}
                                okText={t('common:actions.delete')}
                                cancelText={t('common:actions.cancel')}
                                okButtonProps={{ danger: true }}
                                onConfirm={() => handleDeleteLesson(lesson.id)}
                              >
                                <Tooltip title={t('lesson.delete')}>
                                  <Button
                                    aria-label={t('lesson.delete')}
                                    size="small"
                                    danger
                                    icon={<Trash2Icon />}
                                    style={{ borderRadius: 4 }}
                                  />
                                </Tooltip>
                              </Popconfirm>
                            </Space>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              </Card>
            );
          })}
        </div>
      )}

      {/* Chapter Form Modal */}
      <ChapterModal
        open={chapterModalOpen}
        onClose={() => setChapterModalOpen(false)}
        onSuccess={() => void fetchData()}
        courseId={course?.id || courseId || ''}
        chapterToEdit={chapterToEdit}
      />

      {/* Lesson Form Modal */}
      <LessonModal
        open={lessonModalOpen}
        onClose={() => setLessonModalOpen(false)}
        onSuccess={() => void fetchData()}
        chapterId={activeChapterId}
        chapterTitle={activeChapterTitle}
        lessonToEdit={lessonToEdit}
      />

      {/* Quiz Configuration Modal */}
      {quizLessonToConfigure && (
        <QuizConfigModal
          open={quizConfigModalOpen}
          onClose={() => {
            setQuizConfigModalOpen(false);
            setQuizLessonToConfigure(null);
          }}
          lessonId={quizLessonToConfigure.id}
          lessonTitle={quizLessonToConfigure.title}
          courseId={course?.id || courseId || ''}
          onSuccess={() => void fetchData()}
        />
      )}

      {/* Question Bank Drawer */}
      <QuestionBankDrawer
        open={questionBankDrawerOpen}
        onClose={() => setQuestionBankDrawerOpen(false)}
        courseId={course?.id || courseId || ''}
        courseTitle={course?.title || ''}
      />

      {/* Lesson Materials & AI Knowledge Drawer */}
      <LessonKnowledgeDrawer
        open={knowledgeDrawerOpen}
        onClose={() => {
          setKnowledgeDrawerOpen(false);
          setKnowledgeLesson(null);
        }}
        lesson={knowledgeLesson}
      />
    </div>
  );
};

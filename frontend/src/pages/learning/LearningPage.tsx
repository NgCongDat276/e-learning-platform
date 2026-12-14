import React, { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import { Result, Button, App, theme } from 'antd';
import { LearningPageSkeleton } from '../../components/skeleton/LearningPageSkeleton';
import { SkeletonRegion } from '../../components/skeleton/SkeletonRegion';
import { ArrowLeftIcon } from "../../components/icons";
import { useParams, useNavigate, Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { isAxiosError } from 'axios';
import {
  getClassroomDataApi,
  completeLessonApi,
  uncompleteLessonApi,
  updateLessonProgressApi,
} from '../../api/enrollment.api';
import type {
  ClassroomData,
  ClassroomLesson,
  ClassroomChapter,
} from '../../types/enrollment.types';
import { LearningHeader } from './components/LearningHeader';
import { VideoPlayer, type VideoPlayerHandle } from './components/VideoPlayer';
import { LessonContent } from './components/LessonContent';
import { LearningSidebar } from './components/LearningSidebar';
import { LearningFooter } from './components/LearningFooter';
import { useIsMobile } from '../../hooks/useIsMobile';

export const LearningPage: React.FC = () => {
  const { t } = useTranslation('learning');
  const { token } = theme.useToken();
  const { message } = App.useApp();
  const { slug, lessonId } = useParams<{ slug: string; lessonId?: string }>();
  const navigate = useNavigate();

  // State
  const [loading, setLoading] = useState<boolean>(true);
  const [classroomData, setClassroomData] = useState<ClassroomData | null>(null);
  const [activeLesson, setActiveLesson] = useState<ClassroomLesson | null>(null);
  const [activeChapter, setActiveChapter] = useState<ClassroomChapter | null>(null);
  const isMobile = useIsMobile();
  // On phones the curriculum is a drawer, so it starts closed.
  const [sidebarCollapsed, setSidebarCollapsed] = useState<boolean>(isMobile);
  const [togglingCompletion, setTogglingCompletion] = useState<boolean>(false);
  const [errorStatus, setErrorStatus] = useState<number | null>(null);
  const [isTakingQuiz, setIsTakingQuiz] = useState<boolean>(false);
  const [pendingSeekSeconds, setPendingSeekSeconds] = useState<number | null>(null);
  const videoPlayerRef = useRef<VideoPlayerHandle | null>(null);

  // Flatten all lessons across all chapters
  const allLessons = useMemo<ClassroomLesson[]>(() => {
    if (!classroomData?.chapters) return [];
    return classroomData.chapters.flatMap((ch) => ch.lessons);
  }, [classroomData]);

  // Current lesson index, previous and next lessons
  const currentIndex = useMemo(() => {
    if (!activeLesson || allLessons.length === 0) return -1;
    return allLessons.findIndex((l) => l.id === activeLesson.id);
  }, [activeLesson, allLessons]);

  const prevLesson = useMemo(() => {
    if (currentIndex <= 0) return null;
    return allLessons[currentIndex - 1];
  }, [currentIndex, allLessons]);

  const nextLesson = useMemo(() => {
    if (currentIndex < 0 || currentIndex >= allLessons.length - 1) return null;
    return allLessons[currentIndex + 1];
  }, [currentIndex, allLessons]);

  // Fetch classroom data
  const fetchData = useCallback(async () => {
    if (!slug) return;
    setLoading(true);
    setErrorStatus(null);

    try {
      const res = await getClassroomDataApi(slug);
      if (res.success && res.data) {
        setClassroomData(res.data);
      }
    } catch (err: unknown) {
      if (isAxiosError(err) && err.response?.status) {
        setErrorStatus(err.response.status);
      } else {
        message.error(t('page.loadError'));
      }
    } finally {
      setLoading(false);
    }
  }, [slug, message, t]);

  useEffect(() => {
    let ignore = false;
    const load = async () => {
      await Promise.resolve();
      if (!ignore) {
        await fetchData();
      }
    };
    void load();
    return () => {
      ignore = true;
    };
  }, [fetchData]);

  // Set active lesson when data or lessonId in URL changes
  useEffect(() => {
    if (!classroomData || classroomData.chapters.length === 0) return;

    let ignore = false;
    void Promise.resolve().then(() => {
      if (ignore) return;

      if (lessonId) {
        for (const ch of classroomData.chapters) {
          const found = ch.lessons.find((l) => l.id === lessonId);
          if (found) {
            setActiveLesson(found);
            setActiveChapter(ch);
            return;
          }
        }
      }

      // Default target: recommended next incomplete lesson or first lesson
      const targetId =
        classroomData.progress.nextLessonId ||
        classroomData.chapters[0]?.lessons[0]?.id;

      if (targetId) {
        for (const ch of classroomData.chapters) {
          const found = ch.lessons.find((l) => l.id === targetId);
          if (found) {
            setActiveLesson(found);
            setActiveChapter(ch);
            navigate(`/courses/${slug}/learn/${targetId}`, { replace: true });
            return;
          }
        }
      }
    });

    return () => {
      ignore = true;
    };
  }, [classroomData, lessonId, slug, navigate]);

  // Handle saving video playback position and syncing duration
  const handleSaveProgress = (position: number, durationSeconds?: number) => {
    if (!activeLesson) return;
    void updateLessonProgressApi(activeLesson.id, position, durationSeconds);
  };

  // Handle video ended: auto mark complete
  const handleVideoEnded = async () => {
    if (!activeLesson) return;
    if (!activeLesson.is_completed) {
      await handleToggleComplete(true);
      message.success(t('page.lessonCompleted'));
    }
  };

  // Toggle lesson complete state
  const handleToggleComplete = async (forceComplete?: boolean) => {
    if (!activeLesson || !classroomData) return;
    const shouldComplete =
      forceComplete !== undefined ? forceComplete : !activeLesson.is_completed;

    setTogglingCompletion(true);
    try {
      if (shouldComplete) {
        const res = await completeLessonApi(activeLesson.id);
        if (res.success) {
          const updatedLesson = { ...activeLesson, is_completed: true };
          setActiveLesson(updatedLesson);

          const updatedChapters = classroomData.chapters.map((ch) => ({
            ...ch,
            lessons: ch.lessons.map((l) =>
              l.id === activeLesson.id ? { ...l, is_completed: true } : l
            ),
          }));

          const newCompletedCount =
            res.data?.completedLessons ??
            classroomData.progress.completedLessons + 1;
          const newPercent =
            res.data?.progressPercent ??
            Math.round(
              (newCompletedCount / classroomData.progress.totalLessons) * 100
            );

          setClassroomData({
            ...classroomData,
            chapters: updatedChapters,
            progress: {
              ...classroomData.progress,
              completedLessons: newCompletedCount,
              progressPercent: newPercent,
            },
          });
        }
      } else {
        const res = await uncompleteLessonApi(activeLesson.id);
        if (res.success) {
          const updatedLesson = { ...activeLesson, is_completed: false };
          setActiveLesson(updatedLesson);

          const updatedChapters = classroomData.chapters.map((ch) => ({
            ...ch,
            lessons: ch.lessons.map((l) =>
              l.id === activeLesson.id ? { ...l, is_completed: false } : l
            ),
          }));

          const newCompletedCount = Math.max(
            0,
            classroomData.progress.completedLessons - 1
          );
          const newPercent = Math.round(
            (newCompletedCount / classroomData.progress.totalLessons) * 100
          );

          setClassroomData({
            ...classroomData,
            chapters: updatedChapters,
            progress: {
              ...classroomData.progress,
              completedLessons: newCompletedCount,
              progressPercent: newPercent,
            },
          });
        }
      }
    } catch {
      message.error(t('page.updateCompletionError'));
    } finally {
      setTogglingCompletion(false);
    }
  };

  // Navigate to another lesson
  const handleSelectLesson = (lesson: ClassroomLesson) => {
    if (activeLesson?.id === lesson.id) return;
    setIsTakingQuiz(false);
    setPendingSeekSeconds(null);
    navigate(`/courses/${slug}/learn/${lesson.id}`);
  };

  // Nhảy tới đúng bài học & tua video theo trích dẫn từ AI Tutor
  const handleJumpToCitation = useCallback(
    (targetLessonId: string, startSeconds: number | null) => {
      if (activeLesson?.id === targetLessonId) {
        if (isMobile) {
          setSidebarCollapsed(true);
        }
        if (startSeconds !== null && startSeconds >= 0) {
          videoPlayerRef.current?.seekTo(startSeconds);
        }
        return;
      }

      setIsTakingQuiz(false);
      setPendingSeekSeconds(
        startSeconds !== null && startSeconds >= 0 ? startSeconds : null
      );
      navigate(`/courses/${slug}/learn/${targetLessonId}`);
      if (isMobile) {
        setSidebarCollapsed(true);
      }
    },
    [activeLesson?.id, isMobile, navigate, slug]
  );

  const closeSidebar = () => setSidebarCollapsed(true);

  const handleSidebarSelectLesson = (lesson: ClassroomLesson) => {
    if (isMobile) closeSidebar();
    handleSelectLesson(lesson);
  };

  // Helper format duration
  const formatDuration = (totalSeconds: number | null | undefined) => {
    if (!totalSeconds || totalSeconds <= 0) return t('page.selfPaced');
    const minutes = Math.ceil(totalSeconds / 60);
    return t('page.minutes', { count: minutes });
  };

  // 1. Loading State (Light Theme)
  if (loading) {
    return (<SkeletonRegion><LearningPageSkeleton /></SkeletonRegion>);
  }

  // 2. Error State: 403 Forbidden (Not Enrolled)
  if (errorStatus === 403) {
    return (
      <div
        style={{
          minHeight: '100vh',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: token.colorBgLayout,
          padding: 24,
        }}
      >
        <Result
          status="403"
          title={t('page.accessRestrictedTitle')}
          subTitle={t('page.accessRestrictedSubtitle')}
          extra={
            <Link to={`/courses/${slug}`}>
              <Button
                type="primary"
                size="large"
                icon={<ArrowLeftIcon />}
                style={{
                  backgroundColor: token.colorPrimary,
                  color: 'var(--c-ink-fixed)',
                  border: `1px solid ${token.colorText}`,
                  boxShadow: 'var(--shadow-hard)',
                  fontWeight: 700,
                  borderRadius: 4,
                }}
              >
                {t('page.goToCourseEnroll')}
              </Button>
            </Link>
          }
        />
      </div>
    );
  }

  // 3. Error State: 404 Not Found
  if (errorStatus === 404 || !classroomData) {
    return (
      <div
        style={{
          minHeight: '100vh',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: token.colorBgLayout,
          padding: 24,
        }}
      >
        <Result
          status="404"
          title={t('page.notFoundTitle')}
          subTitle={t('page.notFoundSubtitle')}
          extra={
            <Link to="/courses">
              <Button
                type="primary"
                size="large"
                icon={<ArrowLeftIcon />}
                style={{
                  backgroundColor: token.colorPrimary,
                  color: 'var(--c-ink-fixed)',
                  border: `1px solid ${token.colorText}`,
                  boxShadow: 'var(--shadow-hard)',
                  fontWeight: 700,
                  borderRadius: 4,
                }}
              >
                {t('page.browseOtherCourses')}
              </Button>
            </Link>
          }
        />
      </div>
    );
  }

  const progressPercent = classroomData.progress.progressPercent;
  const completedLessons = classroomData.progress.completedLessons;
  const totalLessons = classroomData.progress.totalLessons;

  return (
    <div
      style={{
        minHeight: '100vh',
        height: isMobile ? undefined : '100vh',
        display: 'flex',
        flexDirection: 'column',
        backgroundColor: token.colorBgLayout, // #fcfff7 (Editorial Cream)
        color: token.colorText, // #262626 (Ink)
        overflow: isMobile ? undefined : 'hidden',
        overflowX: 'clip',
      }}
    >
      {/* 1. TOP HEADER */}
      <LearningHeader
        courseTitle={classroomData.course.title}
        lessonTitle={activeLesson ? activeLesson.title : t('page.loadingLesson')}
        courseSlug={classroomData.course.slug}
        progressPercent={progressPercent}
        completedLessons={completedLessons}
        totalLessons={totalLessons}
        sidebarCollapsed={sidebarCollapsed}
        onToggleSidebar={() => setSidebarCollapsed(!sidebarCollapsed)}
      />

      {/* 2. MAIN LEARNING WORKSPACE AREA (Content + Sidebar) */}
      <div
        style={{
          flex: 1,
          display: 'flex',
          minHeight: isMobile ? 'calc(100vh - 64px)' : 0,
          overflow: isMobile ? undefined : 'hidden',
        }}
      >
        {/* 2.1 PRIMARY LESSON CONTENT VIEWPORT */}
        <main
          style={{
            flex: 1,
            display: 'flex',
            flexDirection: 'column',
            overflowY: 'auto',
          }}
        >
          {activeLesson && (
            <div
              style={{
                flex: 1,
                display: 'flex',
                flexDirection: 'column',
              }}
            >
              {/* 1. Full-width Theater Video Player (takes 100% width of remaining left space) */}
              {activeLesson.lesson_type === 'video' && (
                <VideoPlayer
                  ref={videoPlayerRef}
                  lesson={activeLesson}
                  onEnded={() => void handleVideoEnded()}
                  onSaveProgress={handleSaveProgress}
                  initialSeekSeconds={pendingSeekSeconds}
                  onConsumedInitialSeek={() => setPendingSeekSeconds(null)}
                />
              )}

              {/* 2. Reading, Lecture Notes & Details Container (centered with max-width for comfortable reading) */}
              <div
                style={{
                  flex: 1,
                  padding: isMobile ? '20px 16px 32px 16px' : '28px 40px 48px 40px',
                  maxWidth: 1040,
                  width: '100%',
                  margin: '0 auto',
                }}
              >
                <LessonContent
                  lesson={activeLesson}
                  chapter={activeChapter}
                  togglingCompletion={togglingCompletion}
                  onToggleComplete={() => void handleToggleComplete()}
                  formatDuration={formatDuration}
                  onTakingQuizChange={setIsTakingQuiz}
                />
              </div>

              {/* Bottom Sticky Lesson Navigation Footer */}
              <LearningFooter
                prevLesson={prevLesson}
                nextLesson={nextLesson}
                onSelectLesson={handleSelectLesson}
              />
            </div>
          )}
        </main>

        {/* 2.2 RIGHT SIDEBAR (COURSE CONTENT TREE + AI TUTOR) */}
        <LearningSidebar
          courseId={classroomData.course.id}
          chapters={classroomData.chapters}
          activeLessonId={activeLesson?.id}
          totalLessons={totalLessons}
          collapsed={sidebarCollapsed}
          isTakingQuiz={isTakingQuiz}
          onSelectLesson={handleSidebarSelectLesson}
          onJumpToCitation={handleJumpToCitation}
          onClose={closeSidebar}
          formatDuration={formatDuration}
        />
      </div>
    </div>
  );
};

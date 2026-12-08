import React, { useState, useEffect } from "react";
import {
  Row,
  Col,
  Card,
  Typography,
  Tag,
  Button,
  Breadcrumb,
  Collapse,
  Avatar,
  Divider,
  Space,
  Progress,
  theme,
  App,
} from "antd";
import { ArrowLeftIcon, BookIcon, ChevronRightIcon, CircleCheckIcon, CircleHelpIcon, CirclePlayIcon, ClockIcon, CompassIcon, CreditCardIcon, FileTextIcon, GlobeIcon, LogInIcon, ShieldCheckIcon, UserIcon, UsersIcon } from "../../components/icons";
import { useParams, Link, useNavigate } from "react-router-dom";
import { isAxiosError } from "axios";
import { useTranslation } from "react-i18next";
import { getCourseBySlugApi } from "../../api/course.api";
import {
  getEnrollmentStatusApi,
  enrollCourseApi,
} from "../../api/enrollment.api";
import { createPaymentOrderApi } from "../../api/payment.api";
import type { CourseDetail } from "../../types/course.types";
import type { EnrollmentStatusResult } from "../../types/enrollment.types";
import { useAuth } from "../../context/useAuth";
import { getDegreeLabel } from "../../constants/degree-labels";
import { getNumberLocale } from "../../i18n";
import { EmptyState } from "../../components/EmptyState";
import { PageMascot } from "../../components/PageMascot";
import { CourseDetailSkeleton } from "../../components/skeleton/CourseDetailSkeleton";
import { SkeletonRegion } from "../../components/skeleton/SkeletonRegion";

const { Title, Paragraph, Text } = Typography;

export const CourseDetailPage: React.FC = () => {
  const { token } = theme.useToken();
  const { t } = useTranslation("course");
  const { message } = App.useApp();
  const { slug } = useParams<{ slug: string }>();
  const navigate = useNavigate();
  const { isAuthenticated } = useAuth();

  const [course, setCourse] = useState<CourseDetail | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [notFound, setNotFound] = useState<boolean>(false);
  const [enrollmentStatus, setEnrollmentStatus] =
    useState<EnrollmentStatusResult | null>(null);
  const [statusLoading, setStatusLoading] = useState<boolean>(false);
  const [enrolling, setEnrolling] = useState<boolean>(false);

  useEffect(() => {
    let ignore = false;

    const fetchDetail = async () => {
      await Promise.resolve();
      if (ignore) return;

      if (!slug) {
        setNotFound(true);
        setLoading(false);
        return;
      }

      setLoading(true);
      try {
        const res = await getCourseBySlugApi(slug);
        if (ignore) return;
        if (res.success && res.data) {
          setCourse(res.data);
          setNotFound(false);
        } else {
          setNotFound(true);
        }
      } catch (error: unknown) {
        if (ignore) return;
        if (isAxiosError(error) && error.response?.status === 404) {
          setNotFound(true);
        } else {
          message.error(t("detail.loadFailed"));
        }
      } finally {
        if (!ignore) {
          setLoading(false);
        }
      }
    };

    void fetchDetail();

    return () => {
      ignore = true;
    };
  }, [slug, message, t]);

  // Kiểm tra trạng thái ghi danh của người dùng
  useEffect(() => {
    let ignore = false;

    const checkEnrollment = async () => {
      if (!isAuthenticated || !slug) {
        setEnrollmentStatus(null);
        return;
      }

      setStatusLoading(true);
      try {
        const res = await getEnrollmentStatusApi(slug);
        if (ignore) return;
        if (res.success && res.data) {
          setEnrollmentStatus(res.data);
        }
      } catch {
        if (!ignore) {
          setEnrollmentStatus(null);
        }
      } finally {
        if (!ignore) {
          setStatusLoading(false);
        }
      }
    };

    void checkEnrollment();

    return () => {
      ignore = true;
    };
  }, [slug, isAuthenticated]);

  const formatPrice = (price: number | string | undefined) => {
    if (price === undefined || price === null || price === 0 || price === "0") {
      return t("free");
    }
    const num = Number(price);
    if (isNaN(num)) return String(price);
    return `${num.toLocaleString(getNumberLocale())} ₫`;
  };

  const formatDuration = (totalSeconds: number | undefined) => {
    if (!totalSeconds || totalSeconds <= 0) return t("detail.selfPaced");
    const hours = Math.floor(totalSeconds / 3600);
    const minutes = Math.floor((totalSeconds % 3600) / 60);
    if (hours > 0) {
      return minutes > 0
        ? t("detail.duration.hoursMinutes", { hours, minutes })
        : t("detail.duration.hours", { hours });
    }
    return t("detail.duration.minutes", { minutes });
  };

  const handleEnrollClick = async () => {
    if (!isAuthenticated) {
      message.info(t("detail.signInToEnroll"));
      navigate("/login", { state: { from: `/courses/${slug}` } });
      return;
    }

    // Nếu đã ghi danh hoặc là tác giả -> Chuyển thẳng vào phòng học
    if (enrollmentStatus?.isEnrolled) {
      const targetLesson = enrollmentStatus.firstLessonId;
      navigate(
        targetLesson
          ? `/courses/${slug}/learn/${targetLesson}`
          : `/courses/${slug}/learn`,
      );
      return;
    }

    // Nếu là khóa học có phí và chưa ghi danh -> Tạo đơn hàng PayOS & chuyển sang Checkout
    const isPaidCourse = Number(course?.price || 0) > 0;
    if (!enrollmentStatus?.isEnrolled && isPaidCourse) {
      if (!slug) return;
      setEnrolling(true);
      try {
        const res = await createPaymentOrderApi(slug);
        if (res.success && res.data) {
          navigate(`/checkout/${res.data.orderCode}`);
        }
      } catch (error: unknown) {
        if (isAxiosError(error) && error.response?.data?.message) {
          message.error(error.response.data.message);
        } else {
          message.error(t("detail.paymentOrderFailed"));
        }
      } finally {
        setEnrolling(false);
      }
      return;
    }

    if (!slug) return;

    setEnrolling(true);
    try {
      const res = await enrollCourseApi(slug);
      if (res.success && res.data) {
        message.success(t("detail.enrollSuccess"));
        setEnrollmentStatus({
          isEnrolled: true,
          isAuthor: false,
          status: "active",
          progressPercent: 0,
          completedLessons: 0,
          totalLessons:
            course?.chapters?.reduce(
              (acc, ch) => acc + (ch.lessons?.length || 0),
              0,
            ) || 0,
          firstLessonId: res.data.firstLessonId,
        });

        const targetLesson = res.data.firstLessonId;
        navigate(
          targetLesson
            ? `/courses/${slug}/learn/${targetLesson}`
            : `/courses/${slug}/learn`,
        );
      }
    } catch (error: unknown) {
      if (isAxiosError(error) && error.response?.data?.message) {
        message.error(error.response.data.message);
      } else {
        message.error(t("detail.enrollFailed"));
      }
    } finally {
      setEnrolling(false);
    }
  };

  if (loading) {
    return (<SkeletonRegion><CourseDetailSkeleton /></SkeletonRegion>);
  }

  if (notFound || !course) {
    return (
      <div
        style={{
          padding: "80px 24px",
          textAlign: "center",
          backgroundColor: token.colorBgContainer,
          borderRadius: 8,
          border: `1px solid ${token.colorBorder}`,
        }}
      >
        <EmptyState icon={<CompassIcon />}
          description={
            <Space direction="vertical" size="small">
              <Text strong style={{ fontSize: 18 }}>
                {t("detail.notFound.title")}
              </Text>
              <Text type="secondary">
                {t("detail.notFound.description")}
              </Text>
            </Space>
          }
        >
          <Link to="/courses">
            <Button
              type="primary"
              icon={<ArrowLeftIcon />}
              style={{
                marginTop: 16,
                backgroundColor: token.colorPrimary,
                color: "var(--c-ink-fixed)",
                border: `1px solid ${token.colorText}`,
                fontWeight: 600,
              }}
            >
              {t("detail.backToCatalog")}
            </Button>
          </Link>
        </EmptyState>
      </div>
    );
  }

  const instructorName = course.users?.full_name || t("detail.verifiedLecturer");
  const totalChapters = course.chapters?.length || 0;
  const totalLessons = course.summary?.totalLessons || 0;
  const totalDuration = formatDuration(course.summary?.totalDurationSeconds);
  const enrolledCount = course._count?.enrollments || 0;

  return (
    <div style={{ paddingBottom: 64 }}>
      {/* 1. Breadcrumbs */}
      <Breadcrumb
        style={{ marginBottom: 20 }}
        items={[
          { title: <Link to="/">{t("detail.breadcrumbHome")}</Link> },
          { title: <Link to="/courses">{t("detail.breadcrumbCourses")}</Link> },
          { title: course.title },
        ]}
      />

      {/* 2. Top Banner Header */}
      <div
        style={{
          position: "relative",
          padding: "32px 36px",
          backgroundColor: token.colorBgContainer,
          borderRadius: 8,
          border: `1px solid ${token.colorBorder}`,
          boxShadow: "1px 1px 0px 0px var(--c-shadow)",
          marginBottom: 32,
        }}
      >
        <PageMascot mood={enrollmentStatus?.isEnrolled ? "happy" : "wave"} />
        <Space size="middle" wrap style={{ marginBottom: 12 }}>
          <Tag
            style={{
              textTransform: "uppercase",
              fontWeight: 700,
              fontSize: 12,
              borderRadius: 9999,
              backgroundColor: "var(--c-success-bg)",
              color: "var(--c-success-text)",
              border: "1px solid var(--c-success-border)",
            }}
          >
            {t(`common:level.${course.level}`, { defaultValue: course.level })}
          </Tag>
          {course.status !== "published" && (
            <Tag
              style={{
                textTransform: "uppercase",
                fontWeight: 700,
                fontSize: 12,
                borderRadius: 9999,
                backgroundColor: "var(--c-warning-bg)",
                color: "var(--c-warning-text)",
                border: "1px solid var(--c-warning-border)",
              }}
            >
              {t("detail.draftPreview")}
            </Tag>
          )}
          <Text type="secondary" style={{ fontSize: 13 }}>
            {t("detail.slugLabel")} <Text code>{course.slug}</Text>
          </Text>
        </Space>

        <Title
          level={1}
          style={{ fontSize: 32, letterSpacing: -0.8, margin: "0 0 14px 0" }}
        >
          {course.title}
        </Title>

        <Paragraph
          type="secondary"
          style={{
            fontSize: 16,
            lineHeight: 1.6,
            maxWidth: 840,
            marginBottom: 20,
          }}
        >
          {course.description || t("detail.defaultDescription")}
        </Paragraph>

        {/* Instructor and Stats Row */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 24,
            flexWrap: "wrap",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <Avatar
              size={36}
              src={course.users?.avatar_url || undefined}
              icon={<UserIcon />}
              style={{
                backgroundColor: token.colorPrimary,
                color: "var(--c-ink-fixed)",
                fontWeight: 700,
              }}
            >
              {instructorName.charAt(0)}
            </Avatar>
            <div>
              <Text
                strong
                style={{ fontSize: 14, display: "block", lineHeight: 1.2 }}
              >
                {instructorName}
              </Text>
              <Text type="secondary" style={{ fontSize: 12 }}>
                {(course.users?.teacher_profile?.degree &&
                  getDegreeLabel(course.users.teacher_profile.degree)) ||
                  t("detail.courseInstructor")}
              </Text>
            </div>
          </div>

          <Divider type="vertical" style={{ height: 28 }} />

          <Space size="large" wrap>
            <Space size="small">
              <BookIcon style={{ color: token.colorTextSecondary }} />
              <Text style={{ fontSize: 13 }}>
                <Text strong>{totalChapters}</Text> {t("detail.stats.chapter", { count: totalChapters })}
              </Text>
            </Space>

            <Space size="small">
              <CirclePlayIcon style={{ color: token.colorTextSecondary }} />
              <Text style={{ fontSize: 13 }}>
                <Text strong>{totalLessons}</Text> {t("detail.stats.lesson", { count: totalLessons })}
              </Text>
            </Space>

            <Space size="small">
              <ClockIcon
                style={{ color: token.colorTextSecondary }}
              />
              <Text style={{ fontSize: 13 }}>
                <Text strong>{totalDuration}</Text>
              </Text>
            </Space>

            <Space size="small">
              <UsersIcon style={{ color: token.colorTextSecondary }} />
              <Text style={{ fontSize: 13 }}>
                <Text strong>{enrolledCount}</Text> {t("detail.stats.enrolled")}
              </Text>
            </Space>
          </Space>
        </div>
      </div>

      {/* 3. Main Content Split */}
      <Row gutter={[32, 32]}>
        {/* Left Column: Syllabus & Instructor details */}
        <Col xs={24} lg={16}>
          {/* Syllabus Section */}
          <div
            style={{
              padding: "24px 28px",
              backgroundColor: token.colorBgContainer,
              borderRadius: 8,
              border: `1px solid ${token.colorBorder}`,
              marginBottom: 32,
            }}
          >
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "baseline",
                marginBottom: 20,
              }}
            >
              <Title
                level={3}
                style={{ margin: 0, fontSize: 22, letterSpacing: -0.4 }}
              >
                {t("detail.syllabus.title")}
              </Title>
              <Text type="secondary" style={{ fontSize: 13 }}>
                {t("chapters", { count: totalChapters })} · {t("lessons", { count: totalLessons })}
              </Text>
            </div>

            {totalChapters === 0 ? (
              <EmptyState icon={<FileTextIcon />}
                description={t("detail.syllabus.drafting")}
              />
            ) : (
              <Collapse
                defaultActiveKey={course.chapters.map((c) => c.id)}
                style={{
                  backgroundColor: "transparent",
                  border: `1px solid ${token.colorBorder}`,
                }}
                items={course.chapters.map((chapter, chIdx) => ({
                  key: chapter.id,
                  label: (
                    <div
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        gap: 12,
                      }}
                    >
                      <Text strong style={{ fontSize: 15 }}>
                        {t("detail.syllabus.chapterLabel", { number: chIdx + 1, title: chapter.title })}
                      </Text>
                      <Text type="secondary" style={{ fontSize: 13, whiteSpace: "nowrap" }}>
                        {t("lessons", { count: chapter.lessons?.length || 0 })}
                      </Text>
                    </div>
                  ),
                  children: (
                    <div
                      style={{
                        display: "flex",
                        flexDirection: "column",
                        gap: 10,
                      }}
                    >
                      {chapter.lessons && chapter.lessons.length > 0 ? (
                        chapter.lessons.map((lesson, lIdx) => (
                          <div
                            key={lesson.id}
                            style={{
                              display: "flex",
                              alignItems: "center",
                              justifyContent: "space-between",
                              gap: 12,
                              padding: "10px 14px",
                              borderRadius: 4,
                              backgroundColor: token.colorBgLayout,
                              border: `1px solid ${token.colorBorder}`,
                            }}
                          >
                            <Space size="middle">
                              {lesson.lesson_type === "quiz" ? (
                                <CircleHelpIcon
                                  style={{ color: token.colorTextSecondary }}
                                />
                              ) : lesson.lesson_type === "text" ? (
                                <FileTextIcon
                                  style={{ color: token.colorTextSecondary }}
                                />
                              ) : (
                                <CirclePlayIcon
                                  style={{ color: "var(--c-success-text)" }}
                                />
                              )}
                              <Text style={{ fontSize: 14 }}>
                                {chIdx + 1}.{lIdx + 1} {lesson.title}
                              </Text>
                            </Space>

                            {lesson.duration_seconds ? (
                              <Text type="secondary" style={{ fontSize: 12, whiteSpace: "nowrap" }}>
                                {t("detail.syllabus.minutes", { count: Math.ceil(lesson.duration_seconds / 60) })}
                              </Text>
                            ) : (
                              <Text type="secondary" style={{ fontSize: 12, whiteSpace: "nowrap" }}>
                                {t(`common:lessonType.${lesson.lesson_type}`, { defaultValue: lesson.lesson_type })}
                              </Text>
                            )}
                          </div>
                        ))
                      ) : (
                        <Text
                          type="secondary"
                          style={{ fontSize: 13, fontStyle: "italic" }}
                        >
                          {t("detail.syllabus.noLessons")}
                        </Text>
                      )}
                    </div>
                  ),
                }))}
              />
            )}
          </div>

          {/* Instructor Bio Box */}
          <div
            style={{
              padding: "24px 28px",
              backgroundColor: token.colorBgContainer,
              borderRadius: 8,
              border: `1px solid ${token.colorBorder}`,
            }}
          >
            <Title
              level={3}
              style={{
                margin: "0 0 16px 0",
                fontSize: 22,
                letterSpacing: -0.4,
              }}
            >
              {t("detail.instructorProfile")}
            </Title>
            <div style={{ display: "flex", gap: 18, alignItems: "flex-start" }}>
              <Avatar
                size={54}
                src={course.users?.avatar_url || undefined}
                icon={<UserIcon />}
                style={{
                  backgroundColor: token.colorPrimary,
                  color: "var(--c-ink-fixed)",
                  fontWeight: 700,
                  fontSize: 22,
                  flexShrink: 0,
                }}
              >
                {instructorName.charAt(0)}
              </Avatar>
              <div>
                <Text strong style={{ fontSize: 16, display: "block" }}>
                  {instructorName}
                </Text>
                <Text
                  type="secondary"
                  style={{ fontSize: 13, display: "block", marginBottom: 8 }}
                >
                  {(course.users?.teacher_profile?.degree &&
                    getDegreeLabel(course.users.teacher_profile.degree)) ||
                    t("detail.leadInstructor")}
                  {course.users?.teacher_profile?.expertise
                    ? ` · ${t("detail.specialist", { expertise: course.users.teacher_profile.expertise })}`
                    : ""}
                </Text>
                <Paragraph
                  type="secondary"
                  style={{ fontSize: 14, margin: 0, lineHeight: 1.6 }}
                >
                  {course.users?.teacher_profile?.bio || t("detail.defaultBio")}
                </Paragraph>
              </div>
            </div>
          </div>
        </Col>

        {/* Right Column: Sticky Pricing & Enrollment Card */}
        <Col xs={24} lg={8}>
          <div style={{ position: "sticky", top: 88 }}>
            <Card
              style={{
                borderRadius: 8,
                borderColor: token.colorBorder,
                backgroundColor: token.colorBgContainer,
                boxShadow: "var(--shadow-hard)",
              }}
              styles={{
                body: { padding: 24 },
              }}
            >
              {/* Thumbnail */}
              {course.thumbnail_url && (
                <div
                  style={{
                    height: 180,
                    width: "calc(100% + 48px)",
                    margin: "-24px -24px 20px -24px",
                    overflow: "hidden",
                    backgroundColor: "#303030",
                    borderRadius: "8px 8px 0 0",
                  }}
                >
                  <img
                    src={course.thumbnail_url}
                    alt={course.title}
                    style={{
                      width: "100%",
                      height: "100%",
                      objectFit: "cover",
                    }}
                  />
                </div>
              )}

              {/* Enrollment State / Price Tag */}
              {enrollmentStatus?.isEnrolled ? (
                <div style={{ marginBottom: 20 }}>
                  <div
                    style={{
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "space-between",
                      marginBottom: 10,
                    }}
                  >
                    <Tag
                      color="success"
                      style={{
                        margin: 0,
                        fontWeight: 700,
                        padding: "2px 10px",
                        borderRadius: 9999,
                        textTransform: "uppercase",
                        fontSize: 12,
                      }}
                    >
                      {enrollmentStatus.isAuthor
                        ? t("detail.enrollment.instructorView")
                        : t("detail.enrollment.enrolled")}
                    </Tag>
                    <Text
                      type="secondary"
                      style={{ fontSize: 13, fontWeight: 600 }}
                    >
                      {t("detail.enrollment.percentCompleted", { percent: enrollmentStatus.progressPercent })}
                    </Text>
                  </div>

                  {!enrollmentStatus.isAuthor && (
                    <div style={{ marginBottom: 12 }}>
                      <Progress
                        percent={enrollmentStatus.progressPercent}
                        strokeColor="#059669"
                        size="small"
                        showInfo={false}
                      />
                      <Text
                        type="secondary"
                        style={{ fontSize: 12, display: "block", marginTop: 4 }}
                      >
                        {t("detail.enrollment.lessonsCompleted", {
                          completed: enrollmentStatus.completedLessons,
                          total: enrollmentStatus.totalLessons,
                        })}
                      </Text>
                    </div>
                  )}
                </div>
              ) : (
                <div style={{ marginBottom: 16 }}>
                  <Text
                    strong
                    style={{
                      fontSize: 28,
                      letterSpacing: -0.5,
                      color: token.colorText,
                      display: "block",
                    }}
                  >
                    {formatPrice(course.price)}
                  </Text>
                  <Text type="secondary" style={{ fontSize: 12 }}>
                    {t("detail.pricing.oneTime")}
                  </Text>
                  {Number(course.price || 0) > 0 && (
                    <div style={{ marginTop: 8 }}>
                      <Tag
                        style={{
                          borderRadius: 9999,
                          fontWeight: 600,
                          fontSize: 12,
                          backgroundColor: "var(--c-success-bg)",
                          color: "var(--c-success-text)",
                          border: "1px solid var(--c-success-border)",
                        }}
                      >
                        {t("detail.pricing.payos")}
                      </Tag>
                    </div>
                  )}
                </div>
              )}

              {/* CTA Enroll / Classroom Button */}
              {enrollmentStatus?.isEnrolled ? (
                <Button
                  type="primary"
                  size="large"
                  className="hero-btn"
                  block
                  loading={statusLoading}
                  icon={<ChevronRightIcon />}
                  onClick={handleEnrollClick}
                  style={{
                    height: 48,
                    fontSize: 16,
                    fontWeight: 700,
                    backgroundColor: token.colorPrimary,
                    color: "var(--c-ink-fixed)",
                    border: `1px solid ${token.colorText}`,
                    boxShadow: "var(--shadow-hard)",
                    borderRadius: 4,
                    marginBottom: 16,
                  }}
                >
                  {enrollmentStatus.isAuthor
                    ? t("detail.cta.enterClassroom")
                    : enrollmentStatus.progressPercent === 100
                      ? t("detail.cta.review")
                      : t("detail.cta.continue")}
                </Button>
              ) : Number(course.price || 0) > 0 ? (
                <Button
                  type="primary"
                  size="large"
                  className="hero-btn"
                  block
                  loading={enrolling || statusLoading}
                  icon={!isAuthenticated ? <LogInIcon /> : <CreditCardIcon />}
                  onClick={handleEnrollClick}
                  style={{
                    height: 48,
                    fontSize: 16,
                    fontWeight: 700,
                    backgroundColor: token.colorPrimary,
                    color: "var(--c-ink-fixed)",
                    border: `1px solid ${token.colorText}`,
                    boxShadow: "var(--shadow-hard)",
                    borderRadius: 4,
                    marginBottom: 16,
                  }}
                >
                  {!isAuthenticated
                    ? t("detail.cta.signInToBuy", { price: formatPrice(course.price) })
                    : t("detail.cta.buy", { price: formatPrice(course.price) })}
                </Button>
              ) : (
                <Button
                  type="primary"
                  size="large"
                  className="hero-btn"
                  block
                  loading={enrolling || statusLoading}
                  icon={
                    !isAuthenticated ? (
                      <LogInIcon />
                    ) : (
                      <CirclePlayIcon />
                    )
                  }
                  onClick={handleEnrollClick}
                  style={{
                    height: 48,
                    fontSize: 16,
                    fontWeight: 700,
                    backgroundColor: token.colorPrimary,
                    color: "var(--c-ink-fixed)",
                    border: `1px solid ${token.colorText}`,
                    boxShadow: "var(--shadow-hard)",
                    borderRadius: 4,
                    marginBottom: 16,
                  }}
                >
                  {!isAuthenticated
                    ? t("detail.cta.signInToEnrollFree")
                    : t("detail.cta.enrollFree")}
                </Button>
              )}

              {/* Checklist */}
              <Divider style={{ margin: "16px 0" }} />
              <div
                style={{ display: "flex", flexDirection: "column", gap: 12 }}
              >
                <Space size="small">
                  <CircleCheckIcon style={{ color: "var(--c-success-text)" }} />
                  <Text style={{ fontSize: 13 }}>
                    {t("detail.checklist.lifetimeAccess")}
                  </Text>
                </Space>
                <Space size="small">
                  <CircleCheckIcon style={{ color: "var(--c-success-text)" }} />
                  <Text style={{ fontSize: 13 }}>
                    {t("detail.checklist.exercises")}
                  </Text>
                </Space>
                <Space size="small">
                  <ShieldCheckIcon style={{ color: "var(--c-success-text)" }} />
                  <Text style={{ fontSize: 13 }}>
                    {t("detail.checklist.record")}
                  </Text>
                </Space>
                <Space size="small">
                  <GlobeIcon style={{ color: "var(--c-success-text)" }} />
                  <Text style={{ fontSize: 13 }}>
                    {t("detail.checklist.selfPaced")}
                  </Text>
                </Space>
              </div>
            </Card>
          </div>
        </Col>
      </Row>
    </div>
  );
};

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
  Skeleton,
  Empty,
  Progress,
  theme,
  App,
} from "antd";
import {
  PlayCircleOutlined,
  BookOutlined,
  ClockCircleOutlined,
  UserOutlined,
  TeamOutlined,
  CheckCircleOutlined,
  SafetyCertificateOutlined,
  ArrowLeftOutlined,
  FileTextOutlined,
  QuestionCircleOutlined,
  GlobalOutlined,
  LoginOutlined,
  RightOutlined,
  CreditCardOutlined,
} from "@ant-design/icons";
import { useParams, Link, useNavigate } from "react-router-dom";
import { isAxiosError } from "axios";
import { getCourseBySlugApi } from "../../api/course.api";
import {
  getEnrollmentStatusApi,
  enrollCourseApi,
} from "../../api/enrollment.api";
import { createPaymentOrderApi } from "../../api/payment.api";
import type { CourseDetail } from "../../types/course.types";
import type { EnrollmentStatusResult } from "../../types/enrollment.types";
import { useAuth } from "../../context/useAuth";
import { DEGREE_LABELS } from "../../constants/degree-labels";

const { Title, Paragraph, Text } = Typography;

const LEVEL_LABELS: Record<string, string> = {
  beginner: "Cơ bản",
  intermediate: "Trung cấp",
  advanced: "Nâng cao",
};

const LESSON_TYPE_LABELS: Record<string, string> = {
  video: "Video",
  text: "Văn bản",
  quiz: "Bài kiểm tra",
};

export const CourseDetailPage: React.FC = () => {
  const { token } = theme.useToken();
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
          message.error("Không thể tải thông tin khóa học");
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
  }, [slug, message]);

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
      return "Miễn phí";
    }
    const num = Number(price);
    if (isNaN(num)) return String(price);
    return `${num.toLocaleString("vi-VN")} ₫`;
  };

  const formatDuration = (totalSeconds: number | undefined) => {
    if (!totalSeconds || totalSeconds <= 0) return "Tự học theo tốc độ riêng";
    const hours = Math.floor(totalSeconds / 3600);
    const minutes = Math.floor((totalSeconds % 3600) / 60);
    if (hours > 0) {
      return `${hours} giờ ${minutes > 0 ? `${minutes} phút` : ""}`;
    }
    return `${minutes} phút`;
  };

  const handleEnrollClick = async () => {
    if (!isAuthenticated) {
      message.info("Vui lòng đăng nhập để đăng ký khóa học này");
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
          message.error("Không thể tạo đơn thanh toán. Vui lòng thử lại.");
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
        message.success("Đăng ký khóa học thành công! Chào mừng bạn.");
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
        message.error("Không thể đăng ký khóa học. Vui lòng thử lại.");
      }
    } finally {
      setEnrolling(false);
    }
  };

  if (loading) {
    return (
      <div style={{ padding: "24px 0" }}>
        <Skeleton active paragraph={{ rows: 2 }} />
        <Row gutter={[32, 32]} style={{ marginTop: 24 }}>
          <Col xs={24} lg={16}>
            <Skeleton active paragraph={{ rows: 8 }} />
          </Col>
          <Col xs={24} lg={8}>
            <Skeleton.Node style={{ width: "100%", height: 320 }} active>
              <div />
            </Skeleton.Node>
          </Col>
        </Row>
      </div>
    );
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
        <Empty
          description={
            <Space direction="vertical" size="small">
              <Text strong style={{ fontSize: 18 }}>
                Không tìm thấy khóa học
              </Text>
              <Text type="secondary">
                Đường dẫn khóa học được yêu cầu có thể đã bị đổi tên, bị gỡ bỏ
                hoặc vẫn đang ở trạng thái bản nháp.
              </Text>
            </Space>
          }
        >
          <Link to="/courses">
            <Button
              type="primary"
              icon={<ArrowLeftOutlined />}
              style={{
                marginTop: 16,
                backgroundColor: token.colorPrimary,
                color: token.colorText,
                border: `1px solid ${token.colorText}`,
                fontWeight: 600,
              }}
            >
              Quay lại danh mục
            </Button>
          </Link>
        </Empty>
      </div>
    );
  }

  const instructorName = course.users?.full_name || "Giảng viên đã xác minh";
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
          { title: <Link to="/">Trang chủ</Link> },
          { title: <Link to="/courses">Khóa học</Link> },
          { title: course.title },
        ]}
      />

      {/* 2. Top Banner Header */}
      <div
        style={{
          padding: "32px 36px",
          backgroundColor: token.colorBgContainer,
          borderRadius: 8,
          border: `1px solid ${token.colorBorder}`,
          boxShadow: "1px 1px 0px 0px #262626",
          marginBottom: 32,
        }}
      >
        <Space size="middle" wrap style={{ marginBottom: 12 }}>
          <Tag
            style={{
              textTransform: "uppercase",
              fontWeight: 700,
              fontSize: 11,
              borderRadius: 9999,
              backgroundColor: "#dcfff1",
              color: "#065f46",
              border: "1px solid #7ee2b8",
            }}
          >
            {LEVEL_LABELS[course.level] ?? course.level}
          </Tag>
          {course.status !== "published" && (
            <Tag
              style={{
                textTransform: "uppercase",
                fontWeight: 700,
                fontSize: 11,
                borderRadius: 9999,
                backgroundColor: "#fef3c7",
                color: "#b45309",
                border: "1px solid #fde68a",
              }}
            >
              Xem trước bản nháp
            </Tag>
          )}
          <Text type="secondary" style={{ fontSize: 13 }}>
            Đường dẫn: <Text code>{course.slug}</Text>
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
          {course.description ||
            "Khóa học toàn diện theo lát cắt dọc với công nghệ thực tế và phân tích kiến trúc chuyên sâu."}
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
              icon={<UserOutlined />}
              style={{
                backgroundColor: token.colorPrimary,
                color: token.colorText,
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
                  (DEGREE_LABELS[course.users.teacher_profile.degree] ??
                    course.users.teacher_profile.degree)) ||
                  "Giảng viên khóa học"}
              </Text>
            </div>
          </div>

          <Divider type="vertical" style={{ height: 28 }} />

          <Space size="large" wrap>
            <Space size="small">
              <BookOutlined style={{ color: token.colorTextSecondary }} />
              <Text style={{ fontSize: 13 }}>
                <Text strong>{totalChapters}</Text> chương
              </Text>
            </Space>

            <Space size="small">
              <PlayCircleOutlined style={{ color: token.colorTextSecondary }} />
              <Text style={{ fontSize: 13 }}>
                <Text strong>{totalLessons}</Text> bài học
              </Text>
            </Space>

            <Space size="small">
              <ClockCircleOutlined
                style={{ color: token.colorTextSecondary }}
              />
              <Text style={{ fontSize: 13 }}>
                <Text strong>{totalDuration}</Text>
              </Text>
            </Space>

            <Space size="small">
              <TeamOutlined style={{ color: token.colorTextSecondary }} />
              <Text style={{ fontSize: 13 }}>
                <Text strong>{enrolledCount}</Text> đã đăng ký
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
                Cấu trúc khóa học
              </Title>
              <Text type="secondary" style={{ fontSize: 13 }}>
                {totalChapters} chương · {totalLessons} bài học
              </Text>
            </div>

            {totalChapters === 0 ? (
              <Empty
                description="Giảng viên đang soạn nội dung khóa học."
                image={Empty.PRESENTED_IMAGE_SIMPLE}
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
                      }}
                    >
                      <Text strong style={{ fontSize: 15 }}>
                        Chương {chIdx + 1}: {chapter.title}
                      </Text>
                      <Text type="secondary" style={{ fontSize: 13 }}>
                        {chapter.lessons?.length || 0} bài học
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
                              padding: "10px 14px",
                              borderRadius: 4,
                              backgroundColor: token.colorBgLayout,
                              border: `1px solid ${token.colorBorder}`,
                            }}
                          >
                            <Space size="middle">
                              {lesson.lesson_type === "quiz" ? (
                                <QuestionCircleOutlined
                                  style={{ color: token.colorTextSecondary }}
                                />
                              ) : lesson.lesson_type === "text" ? (
                                <FileTextOutlined
                                  style={{ color: token.colorTextSecondary }}
                                />
                              ) : (
                                <PlayCircleOutlined
                                  style={{ color: "#059669" }}
                                />
                              )}
                              <Text style={{ fontSize: 14 }}>
                                {chIdx + 1}.{lIdx + 1} {lesson.title}
                              </Text>
                            </Space>

                            {lesson.duration_seconds ? (
                              <Text type="secondary" style={{ fontSize: 12 }}>
                                {Math.ceil(lesson.duration_seconds / 60)} phút
                              </Text>
                            ) : (
                              <Text type="secondary" style={{ fontSize: 12 }}>
                                {LESSON_TYPE_LABELS[lesson.lesson_type] ?? lesson.lesson_type}
                              </Text>
                            )}
                          </div>
                        ))
                      ) : (
                        <Text
                          type="secondary"
                          style={{ fontSize: 13, fontStyle: "italic" }}
                        >
                          Chương này chưa có bài học nào.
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
              Hồ sơ giảng viên
            </Title>
            <div style={{ display: "flex", gap: 18, alignItems: "flex-start" }}>
              <Avatar
                size={54}
                src={course.users?.avatar_url || undefined}
                icon={<UserOutlined />}
                style={{
                  backgroundColor: token.colorPrimary,
                  color: token.colorText,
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
                    (DEGREE_LABELS[course.users.teacher_profile.degree] ??
                      course.users.teacher_profile.degree)) ||
                    "Giảng viên chính"}
                  {course.users?.teacher_profile?.expertise
                    ? ` · Chuyên gia về ${course.users.teacher_profile.expertise}`
                    : ""}
                </Text>
                <Paragraph
                  type="secondary"
                  style={{ fontSize: 14, margin: 0, lineHeight: 1.6 }}
                >
                  {course.users?.teacher_profile?.bio ||
                    "Giảng viên tận tâm, cam kết xây dựng nội dung khóa học chuẩn thực tế theo các tiêu chuẩn thực tiễn của ngành."}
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
                boxShadow: "2px 2px 0px 0px #262626",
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
                        fontSize: 11,
                      }}
                    >
                      {enrollmentStatus.isAuthor
                        ? "Chế độ giảng viên"
                        : "Đã đăng ký"}
                    </Tag>
                    <Text
                      type="secondary"
                      style={{ fontSize: 13, fontWeight: 600 }}
                    >
                      Hoàn thành {enrollmentStatus.progressPercent}%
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
                        Đã hoàn thành {enrollmentStatus.completedLessons}/
                        {enrollmentStatus.totalLessons} bài học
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
                    Thanh toán một lần · Truy cập trọn đời
                  </Text>
                  {Number(course.price || 0) > 0 && (
                    <div style={{ marginTop: 8 }}>
                      <Tag
                        style={{
                          borderRadius: 9999,
                          fontWeight: 600,
                          fontSize: 11,
                          backgroundColor: "#ecfdf5",
                          color: "#059669",
                          border: "1px solid #a7f3d0",
                        }}
                      >
                        PayOS · Thanh toán nhanh qua VietQR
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
                  block
                  loading={statusLoading}
                  icon={<RightOutlined />}
                  onClick={handleEnrollClick}
                  style={{
                    height: 48,
                    fontSize: 16,
                    fontWeight: 700,
                    backgroundColor: token.colorPrimary,
                    color: token.colorText,
                    border: `1px solid ${token.colorText}`,
                    boxShadow: "var(--shadow-hard)",
                    borderRadius: 4,
                    marginBottom: 16,
                  }}
                >
                  {enrollmentStatus.isAuthor
                    ? "Vào lớp học (Giảng viên)"
                    : enrollmentStatus.progressPercent === 100
                      ? "Ôn lại tài liệu khóa học"
                      : "Tiếp tục học"}
                </Button>
              ) : Number(course.price || 0) > 0 ? (
                <Button
                  type="primary"
                  size="large"
                  block
                  loading={enrolling || statusLoading}
                  icon={!isAuthenticated ? <LoginOutlined /> : <CreditCardOutlined />}
                  onClick={handleEnrollClick}
                  style={{
                    height: 48,
                    fontSize: 16,
                    fontWeight: 700,
                    backgroundColor: token.colorPrimary,
                    color: token.colorText,
                    border: `1px solid ${token.colorText}`,
                    boxShadow: "var(--shadow-hard)",
                    borderRadius: 4,
                    marginBottom: 16,
                  }}
                >
                  {!isAuthenticated
                    ? `Đăng nhập để mua · ${formatPrice(course.price)}`
                    : `Mua khóa học · ${formatPrice(course.price)}`}
                </Button>
              ) : (
                <Button
                  type="primary"
                  size="large"
                  block
                  loading={enrolling || statusLoading}
                  icon={
                    !isAuthenticated ? (
                      <LoginOutlined />
                    ) : (
                      <PlayCircleOutlined />
                    )
                  }
                  onClick={handleEnrollClick}
                  style={{
                    height: 48,
                    fontSize: 16,
                    fontWeight: 700,
                    backgroundColor: token.colorPrimary,
                    color: token.colorText,
                    border: `1px solid ${token.colorText}`,
                    boxShadow: "var(--shadow-hard)",
                    borderRadius: 4,
                    marginBottom: 16,
                  }}
                >
                  {!isAuthenticated
                    ? "Đăng nhập để đăng ký miễn phí"
                    : "Đăng ký học miễn phí"}
                </Button>
              )}

              {/* Checklist */}
              <Divider style={{ margin: "16px 0" }} />
              <div
                style={{ display: "flex", flexDirection: "column", gap: 12 }}
              >
                <Space size="small">
                  <CheckCircleOutlined style={{ color: "#059669" }} />
                  <Text style={{ fontSize: 13 }}>
                    Truy cập trọn đời tất cả bài học
                  </Text>
                </Space>
                <Space size="small">
                  <CheckCircleOutlined style={{ color: "#059669" }} />
                  <Text style={{ fontSize: 13 }}>
                    Bài tập thực hành & mã mẫu
                  </Text>
                </Space>
                <Space size="small">
                  <SafetyCertificateOutlined style={{ color: "#059669" }} />
                  <Text style={{ fontSize: 13 }}>
                    Ghi nhận hoàn thành khóa học chính thức
                  </Text>
                </Space>
                <Space size="small">
                  <GlobalOutlined style={{ color: "#059669" }} />
                  <Text style={{ fontSize: 13 }}>
                    Tự học theo tốc độ riêng trên mọi thiết bị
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

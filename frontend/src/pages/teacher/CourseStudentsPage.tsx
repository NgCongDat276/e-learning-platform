import React, { useState, useEffect, useCallback, useMemo } from "react";
import {
  Table,
  Button,
  Space,
  Typography,
  Tag,
  Avatar,
  Input,
  Segmented,
  Progress,
  Row,
  Col,
  Card,
  Empty,
  Breadcrumb,
  Skeleton,
  App,
  theme,
} from "antd";
import type { ColumnsType } from "antd/es/table";
import {
  TeamOutlined,
  SearchOutlined,
  ReloadOutlined,
  UserOutlined,
  TrophyOutlined,
  CheckCircleFilled,
  ClockCircleOutlined,
  DownloadOutlined,
  CalendarOutlined,
  ArrowLeftOutlined,
  BookOutlined,
  UnorderedListOutlined,
  BarChartOutlined,
  PlayCircleOutlined,
  FileTextOutlined,
  QuestionCircleOutlined,
  CommentOutlined,
  EyeOutlined,
  AimOutlined,
} from "@ant-design/icons";
import { Link, useParams, useNavigate } from "react-router-dom";
import { isAxiosError } from "axios";
import { getCourseStudentsApi } from "../../api/enrollment.api";
import type {
  CourseStudentItem,
  CourseStudentsResult,
  LessonAnalyticsItem,
} from "../../types/enrollment.types";
import { QuizAnalyticsDrawer } from "./components/QuizAnalyticsDrawer";
import { StudentProgressDrawer } from "./components/StudentProgressDrawer";
import { useIsMobile } from "../../hooks/useIsMobile";

const { Title, Text, Paragraph } = Typography;

type ActiveTabKey = "analytics" | "students";
type LessonTypeFilter = "all" | "video" | "text" | "quiz";

const formatDurationMin = (seconds?: number | null): string => {
  if (!seconds || seconds <= 0) return "Tự học";
  const mins = Math.ceil(seconds / 60);
  return `${mins} phút`;
};

const formatRelativeActivity = (iso?: string | null): string => {
  if (!iso) return "—";
  const diffMs = Date.now() - new Date(iso).getTime();
  const diffMins = Math.floor(diffMs / 60000);
  if (diffMins < 60) return `${Math.max(1, diffMins)} phút trước`;
  const diffHours = Math.floor(diffMins / 60);
  if (diffHours < 24) return `${diffHours} giờ trước`;
  const diffDays = Math.floor(diffHours / 24);
  if (diffDays < 30) return `${diffDays} ngày trước`;
  return new Date(iso).toLocaleDateString("vi-VN", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
};

export const CourseStudentsPage: React.FC = () => {
  const { token } = theme.useToken();
  const { message } = App.useApp();
  const { courseId } = useParams<{ courseId: string }>();
  const navigate = useNavigate();
  const isMobile = useIsMobile();

  const [data, setData] = useState<CourseStudentsResult | null>(null);
  const [loading, setLoading] = useState<boolean>(true);

  // Main View Tab: 'analytics' (Tab 1) | 'students' (Tab 2)
  const [activeTab, setActiveTab] = useState<ActiveTabKey>("analytics");

  // Tab 1 State: Lesson Type Filter & Quiz Analytics Drawer
  const [lessonTypeFilter, setLessonTypeFilter] =
    useState<LessonTypeFilter>("all");
  const [selectedQuizLesson, setSelectedQuizLesson] = useState<{
    id: string;
    title: string;
  } | null>(null);

  // Tab 2 State: Student Search, Filter & Student Detail Drawer
  const [searchTerm, setSearchTerm] = useState<string>("");
  const [statusFilter, setStatusFilter] = useState<
    "all" | "in_progress" | "completed"
  >("all");
  const [selectedStudent, setSelectedStudent] =
    useState<CourseStudentItem | null>(null);

  // Fetch course analytics & students roster
  const fetchCourseAnalytics = useCallback(async () => {
    if (!courseId) return;
    setLoading(true);
    try {
      const res = await getCourseStudentsApi(courseId);
      if (res.success && res.data) {
        setData(res.data);
      }
    } catch (err: unknown) {
      if (isAxiosError(err)) {
        message.error(
          err.response?.data?.message ||
            "Không thể tải phân tích khóa học và danh sách học viên",
        );
      } else {
        message.error("Đã xảy ra lỗi không mong muốn khi tải dữ liệu");
      }
    } finally {
      setLoading(false);
    }
  }, [courseId, message]);

  useEffect(() => {
    let ignore = false;
    const load = async () => {
      await Promise.resolve();
      if (!ignore) {
        await fetchCourseAnalytics();
      }
    };
    void load();
    return () => {
      ignore = true;
    };
  }, [fetchCourseAnalytics]);

  const students = useMemo(() => data?.students || [], [data]);
  const chapters = useMemo(() => data?.chapters || [], [data]);
  const course = data?.course;
  const overview = data?.overview;

  // Metrics fallback computation
  const metrics = useMemo(() => {
    const total = overview?.totalStudents ?? students.length;
    const completed =
      overview?.completedStudents ??
      students.filter((s) => s.progressPercent === 100).length;
    const inProgress =
      overview?.inProgressStudents ??
      students.filter((s) => s.progressPercent < 100 && s.completedLessons > 0)
        .length;
    const notStarted =
      overview?.notStartedStudents ??
      students.filter((s) => s.completedLessons === 0).length;
    const avgProgress =
      overview?.avgCourseProgress ??
      (total > 0
        ? Math.round(
            students.reduce((acc, s) => acc + s.progressPercent, 0) / total,
          )
        : 0);

    return {
      total,
      completed,
      inProgress,
      notStarted,
      avgProgress,
      totalChapters: overview?.totalChapters ?? chapters.length,
      totalLessons: overview?.totalLessons ?? 0,
      totalQuizzes: overview?.totalQuizzes ?? 0,
      avgQuizScore: overview?.avgQuizScore ?? null,
      quizPassRate: overview?.quizPassRate ?? null,
      totalQuizAttempts: overview?.totalQuizAttempts ?? 0,
      totalComments: overview?.totalComments ?? 0,
    };
  }, [overview, students, chapters]);

  // Count lessons by type for Tab 1 filter
  const lessonTypeCounts = useMemo(() => {
    let all = 0;
    let video = 0;
    let text = 0;
    let quiz = 0;
    for (const ch of chapters) {
      for (const l of ch.lessons) {
        all++;
        if (l.lesson_type === "video") video++;
        else if (l.lesson_type === "text") text++;
        else if (l.lesson_type === "quiz") quiz++;
      }
    }
    return { all, video, text, quiz };
  }, [chapters]);

  // Filtered chapters for Tab 1
  const filteredChapters = useMemo(() => {
    if (lessonTypeFilter === "all") return chapters;
    return chapters
      .map((ch) => ({
        ...ch,
        lessons: ch.lessons.filter((l) => l.lesson_type === lessonTypeFilter),
      }))
      .filter((ch) => ch.lessons.length > 0);
  }, [chapters, lessonTypeFilter]);

  // Filtered students list for Tab 2
  const filteredStudents = useMemo(() => {
    let result = [...students];

    if (statusFilter === "completed") {
      result = result.filter((s) => s.progressPercent === 100);
    } else if (statusFilter === "in_progress") {
      result = result.filter((s) => s.progressPercent < 100);
    }

    if (searchTerm.trim()) {
      const q = searchTerm.trim().toLowerCase();
      result = result.filter(
        (s) =>
          s.student.full_name.toLowerCase().includes(q) ||
          s.student.email.toLowerCase().includes(q),
      );
    }

    return result;
  }, [students, statusFilter, searchTerm]);

  // Export to CSV
  const handleExportCSV = () => {
    if (students.length === 0 || !course) {
      message.warning("Không có dữ liệu học viên để xuất");
      return;
    }

    const headers = [
      "Mã học viên",
      "Họ và tên",
      "Email",
      "Ngày đăng ký",
      "Số bài đã hoàn thành",
      "Tổng số bài học",
      "Tiến độ (%)",
      "Điểm kiểm tra trung bình (%)",
      "Số bài kiểm tra đạt",
      "Trạng thái",
    ];
    const rows = students.map((s) => [
      `"${s.student.id}"`,
      `"${s.student.full_name}"`,
      `"${s.student.email}"`,
      `"${new Date(s.enrolledAt).toLocaleDateString("vi-VN")}"`,
      s.completedLessons,
      s.totalLessons,
      `${s.progressPercent}%`,
      s.avgQuizScore !== null && s.avgQuizScore !== undefined
        ? `${s.avgQuizScore}%`
        : "Không có",
      `${s.passedQuizzesCount ?? 0}/${s.totalQuizzesCount ?? 0}`,
      s.progressPercent === 100
        ? "Hoàn thành"
        : s.completedLessons > 0
          ? "Đang học"
          : "Chưa bắt đầu",
    ]);

    const csvContent =
      "data:text/csv;charset=utf-8," +
      [headers.join(","), ...rows.map((r) => r.join(","))].join("\n");
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `${course.slug}-analytics-report.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    message.success("Đã xuất báo cáo khóa học ra tệp CSV thành công");
  };

  // ==========================================
  // COLUMNS FOR TAB 1: LESSON & QUIZ ANALYTICS
  // ==========================================
  const lessonColumns: ColumnsType<LessonAnalyticsItem> = [
    {
      title: "Bài học",
      key: "lesson",
      width: 310,
      render: (_, record) => (
        <div>
          <Text strong style={{ fontSize: 14, color: token.colorText }}>
            {record.title}
          </Text>
          <div style={{ marginTop: 2 }}>
            {record.lesson_type === "quiz" ? (
              <Text type="secondary" style={{ fontSize: 12 }}>
                Điểm đạt: {record.quizMetrics?.passingScore ?? 60}% • Số lượt
                làm tối đa: {record.quizMetrics?.maxAttempts ?? 1}
              </Text>
            ) : (
              <Text type="secondary" style={{ fontSize: 12 }}>
                Thời lượng: {formatDurationMin(record.duration_seconds)}
              </Text>
            )}
          </div>
        </div>
      ),
    },
    {
      title: "Loại",
      dataIndex: "lesson_type",
      key: "lesson_type",
      width: 115,
      render: (type: string) => {
        if (type === "video") {
          return (
            <Tag
              icon={<PlayCircleOutlined />}
              style={{
                borderRadius: 9999,
                fontWeight: 700,
                fontSize: 11,
                textTransform: "uppercase",
                backgroundColor: "#eff6ff",
                color: "#1d4ed8",
                borderColor: "#bfdbfe",
              }}
            >
              Video
            </Tag>
          );
        }
        if (type === "quiz") {
          return (
            <Tag
              icon={<QuestionCircleOutlined />}
              style={{
                borderRadius: 9999,
                fontWeight: 700,
                fontSize: 11,
                textTransform: "uppercase",
                backgroundColor: "#fef3c7",
                color: "#b45309",
                borderColor: "#fde68a",
              }}
            >
              Kiểm tra
            </Tag>
          );
        }
        return (
          <Tag
            icon={<FileTextOutlined />}
            style={{
              borderRadius: 9999,
              fontWeight: 700,
              fontSize: 11,
              textTransform: "uppercase",
              backgroundColor: "#f0fdf4",
              color: "#15803d",
              borderColor: "#bbf7d0",
            }}
          >
            Văn bản
          </Tag>
        );
      },
    },
    {
      title: "Lượt xem / Tham gia của học viên",
      key: "views",
      width: 210,
      sorter: (a, b) => a.viewedStudentsCount - b.viewedStudentsCount,
      render: (_, record) => (
        <div>
          <Space size={6}>
            <EyeOutlined style={{ color: token.colorTextSecondary }} />
            <Text strong style={{ fontSize: 13.5 }}>
              {record.viewedStudentsCount} / {metrics.total}
            </Text>
            <Text type="secondary" style={{ fontSize: 12.5 }}>
              học viên
            </Text>
          </Space>
          <div style={{ marginTop: 2 }}>
            {record.lesson_type === "quiz" ? (
              <Text type="secondary" style={{ fontSize: 12 }}>
                {record.quizMetrics?.totalAttempts ?? 0} lượt nộp bài
              </Text>
            ) : (
              <Text type="secondary" style={{ fontSize: 12 }}>
                {record.completedStudentsCount} đã hoàn thành
              </Text>
            )}
          </div>
        </div>
      ),
    },
    {
      title: "Tỷ lệ hoàn thành",
      key: "completionRate",
      width: 200,
      sorter: (a, b) => a.completionRate - b.completionRate,
      render: (_, record) => (
        <div style={{ maxWidth: 170 }}>
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              marginBottom: 4,
            }}
          >
            <Text type="secondary" style={{ fontSize: 12 }}>
              {record.completedStudentsCount}/{metrics.total} đã học xong
            </Text>
            <Text strong style={{ fontSize: 12 }}>
              {record.completionRate}%
            </Text>
          </div>
          <Progress
            percent={record.completionRate}
            showInfo={false}
            size="small"
            strokeColor={
              record.completionRate >= 70
                ? "#059669"
                : record.completionRate >= 40
                  ? token.colorPrimary
                  : "#f59e0b"
            }
          />
        </div>
      ),
    },
    {
      title: "Chỉ số chi tiết & phân tích bài kiểm tra",
      key: "details",
      render: (_, record) => {
        if (record.lesson_type === "quiz") {
          const qm = record.quizMetrics;
          return (
            <div
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                gap: 12,
                flexWrap: "wrap",
              }}
            >
              <Space size={8} wrap>
                <Tag
                  style={{
                    margin: 0,
                    borderRadius: 9999,
                    fontWeight: 700,
                    backgroundColor: "#fef9c3",
                    borderColor: "#fde047",
                    color: token.colorText,
                  }}
                >
                  Điểm trung bình:{" "}
                  {qm?.avgScore !== null && qm?.avgScore !== undefined
                    ? `${qm.avgScore}%`
                    : "—"}
                </Tag>

                <Tag
                  style={{
                    margin: 0,
                    borderRadius: 9999,
                    fontWeight: 600,
                    backgroundColor: "#dcfff1",
                    borderColor: "#7ee2b8",
                    color: "#065f46",
                  }}
                >
                  Tỷ lệ đạt:{" "}
                  {qm?.passRate !== null && qm?.passRate !== undefined
                    ? `${qm.passRate}%`
                    : "—"}
                </Tag>

                {record.commentsCount > 0 && (
                  <Tag
                    icon={<CommentOutlined />}
                    style={{
                      margin: 0,
                      borderRadius: 9999,
                    }}
                  >
                    {record.commentsCount}
                  </Tag>
                )}
              </Space>

              <Button
                size="small"
                type="primary"
                icon={<BarChartOutlined />}
                onClick={() =>
                  setSelectedQuizLesson({
                    id: record.id,
                    title: record.title,
                  })
                }
                style={{
                  borderRadius: 4,
                  fontWeight: 700,
                  backgroundColor: token.colorPrimary,
                  color: token.colorText,
                  border: `1px solid ${token.colorText}`,
                  boxShadow: "1px 1px 0px 0px #262626",
                }}
              >
                Phân tích bài kiểm tra
              </Button>
            </div>
          );
        }

        return (
          <Space size={10} wrap>
            {record.lesson_type === "video" && (
              <Tag
                icon={<ClockCircleOutlined />}
                style={{
                  margin: 0,
                  borderRadius: 9999,
                  backgroundColor: "#f5f5f4",
                  borderColor: token.colorBorder,
                  color: token.colorText,
                }}
              >
                Xem trung bình: {record.avgWatchPercent}%
              </Tag>
            )}

            <Tag
              icon={<CommentOutlined />}
              style={{
                margin: 0,
                borderRadius: 9999,
                backgroundColor:
                  record.commentsCount > 0 ? "#eff6ff" : "#f5f5f4",
                borderColor:
                  record.commentsCount > 0 ? "#bfdbfe" : token.colorBorder,
                color:
                  record.commentsCount > 0
                    ? "#1d4ed8"
                    : token.colorTextSecondary,
              }}
            >
              {record.commentsCount} bình luận
            </Tag>
          </Space>
        );
      },
    },
  ];

  // ==========================================
  // COLUMNS FOR TAB 2: STUDENTS ROSTER
  // ==========================================
  const studentColumns: ColumnsType<CourseStudentItem> = [
    {
      title: "Học viên",
      key: "student",
      width: 260,
      render: (_, record) => (
        <Space size="middle">
          <Avatar
            size={40}
            src={record.student.avatar_url || undefined}
            icon={!record.student.avatar_url ? <UserOutlined /> : undefined}
            style={{
              backgroundColor: "#fef9c3",
              color: token.colorText,
              border: `1px solid ${token.colorText}`,
              fontWeight: 700,
            }}
          >
            {!record.student.avatar_url
              ? record.student.full_name.charAt(0).toUpperCase()
              : null}
          </Avatar>
          <div style={{ display: "flex", flexDirection: "column" }}>
            <Text strong style={{ fontSize: 14, color: token.colorText }}>
              {record.student.full_name}
            </Text>
            <Text type="secondary" style={{ fontSize: 12 }}>
              {record.student.email}
            </Text>
          </div>
        </Space>
      ),
    },
    {
      title: "Đăng ký & Hoạt động gần nhất",
      dataIndex: "enrolledAt",
      key: "enrolledAt",
      width: 180,
      sorter: (a, b) =>
        new Date(a.enrolledAt).getTime() - new Date(b.enrolledAt).getTime(),
      render: (enrolledAt: string, record) => (
        <div>
          <Space size={6}>
            <CalendarOutlined
              style={{ color: token.colorTextSecondary, fontSize: 12 }}
            />
            <Text style={{ fontSize: 13 }}>
              {new Date(enrolledAt).toLocaleDateString("vi-VN", {
                month: "short",
                day: "numeric",
                year: "numeric",
              })}
            </Text>
          </Space>
          <div>
            <Text type="secondary" style={{ fontSize: 11.5 }}>
              Hoạt động: {formatRelativeActivity(record.lastActivityAt)}
            </Text>
          </div>
        </div>
      ),
    },
    {
      title: "Tiến độ bài học",
      key: "progress",
      width: 220,
      sorter: (a, b) => a.progressPercent - b.progressPercent,
      render: (_, record) => {
        const isCompleted = record.progressPercent === 100;
        return (
          <div style={{ width: "100%", maxWidth: 195 }}>
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                marginBottom: 4,
              }}
            >
              <Text type="secondary" style={{ fontSize: 12 }}>
                {record.completedLessons}/{record.totalLessons} bài học
              </Text>
              <Text
                strong
                style={{
                  fontSize: 12,
                  color: isCompleted ? "#059669" : token.colorText,
                }}
              >
                {record.progressPercent}%
              </Text>
            </div>
            <Progress
              percent={record.progressPercent}
              showInfo={false}
              size="small"
              strokeColor={isCompleted ? "#059669" : token.colorPrimary}
            />
          </div>
        );
      },
    },
    {
      title: "Kết quả kiểm tra",
      key: "quizScore",
      width: 175,
      sorter: (a, b) => (a.avgQuizScore ?? -1) - (b.avgQuizScore ?? -1),
      render: (_, record) => {
        if (metrics.totalQuizzes === 0) {
          return (
            <Text type="secondary" style={{ fontSize: 12.5 }}>
              Khóa học chưa có bài kiểm tra
            </Text>
          );
        }

        return (
          <div>
            <Text strong style={{ fontSize: 13.5, display: "block" }}>
              {record.avgQuizScore !== null && record.avgQuizScore !== undefined
                ? `Trung bình: ${record.avgQuizScore}%`
                : "Chưa làm"}
            </Text>
            <Text type="secondary" style={{ fontSize: 12 }}>
              Đạt {record.passedQuizzesCount ?? 0} /{" "}
              {record.totalQuizzesCount ?? metrics.totalQuizzes} bài kiểm tra
            </Text>
          </div>
        );
      },
    },
    {
      title: "Trạng thái",
      key: "status",
      width: 130,
      render: (_, record) => {
        if (record.progressPercent === 100) {
          return (
            <Tag
              icon={<CheckCircleFilled />}
              style={{
                borderRadius: 9999,
                fontWeight: 600,
                fontSize: 11,
                backgroundColor: "#dcfff1",
                color: "#065f46",
                border: "1px solid #7ee2b8",
              }}
            >
              Hoàn thành
            </Tag>
          );
        }
        if (record.completedLessons > 0) {
          return (
            <Tag
              icon={<ClockCircleOutlined />}
              style={{
                borderRadius: 9999,
                fontWeight: 600,
                fontSize: 11,
                backgroundColor: "#eff6ff",
                color: "#1d4ed8",
                border: "1px solid #bfdbfe",
              }}
            >
              Đang học
            </Tag>
          );
        }
        return (
          <Tag
            style={{
              borderRadius: 9999,
              fontWeight: 600,
              fontSize: 11,
              backgroundColor: "#f5f5f5",
              color: token.colorTextSecondary,
              border: `1px solid ${token.colorBorder}`,
            }}
          >
            Chưa bắt đầu
          </Tag>
        );
      },
    },
    {
      title: "Thao tác",
      key: "action",
      width: 130,
      align: "right",
      render: (_, record) => (
        <Button
          size="small"
          icon={<EyeOutlined />}
          onClick={() => setSelectedStudent(record)}
          style={{
            borderRadius: 4,
            fontWeight: 600,
            borderColor: token.colorText,
            boxShadow: "1px 1px 0px 0px #262626",
          }}
        >
          Chi tiết
        </Button>
      ),
    },
  ];

  return (
    <div
      style={{
        minHeight: "100vh",
        backgroundColor: token.colorBgLayout, // #fcfff7 Cream
        padding: isMobile ? "12px 0 48px 0" : "28px 24px 64px 24px",
      }}
    >
      <div style={{ maxWidth: 1240, margin: "0 auto" }}>
        {/* Navigation Breadcrumb */}
        <Breadcrumb
          style={{ marginBottom: 16 }}
          items={[
            {
              title: (
                <Link to="/teacher/courses">
                  <Space size={4}>
                    <BookOutlined />
                    <span>Không gian giảng dạy</span>
                  </Space>
                </Link>
              ),
            },
            {
              title: course?.title || "Chi tiết khóa học",
            },
            {
              title: "Phân tích & Học viên",
            },
          ]}
        />

        {/* 1. Header Hero Banner */}
        <div
          style={{
            backgroundColor: token.colorBgContainer,
            border: `1px solid ${token.colorBorder}`,
            borderRadius: 8,
            padding: isMobile ? "20px 16px" : "24px 32px",
            boxShadow: "1px 1px 0px 0px #262626",
            marginBottom: 24,
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            flexWrap: "wrap",
            gap: 16,
          }}
        >
          <div style={{ minWidth: 0 }}>
            <Space size="middle" align="center" wrap style={{ marginBottom: 8 }}>
              <Button
                icon={<ArrowLeftOutlined />}
                onClick={() => navigate("/teacher/courses")}
                style={{ borderRadius: 4 }}
              >
                Quay lại danh sách khóa học
              </Button>
              <Tag
                style={{
                  borderRadius: 9999,
                  fontWeight: 700,
                  fontSize: 11,
                  letterSpacing: 0.6,
                  textTransform: "uppercase",
                  backgroundColor: "#dcfff1",
                  color: "#065f46",
                  border: "1px solid #7ee2b8",
                }}
              >
                PHÂN TÍCH KHÓA HỌC
              </Tag>
            </Space>

            <Title
              level={2}
              style={{
                margin: "4px 0 6px 0",
                fontSize: 26,
                letterSpacing: -0.5,
              }}
            >
              {loading && !course
                ? "Đang tải phân tích khóa học..."
                : course?.title || "Phân tích khóa học"}
            </Title>
            <Paragraph
              type="secondary"
              style={{ margin: 0, fontSize: 14, maxWidth: 680 }}
            >
              Theo dõi lượt xem từng bài học, xem điểm trung bình và các câu hỏi
              khó nhất của bài kiểm tra, đồng thời theo dõi tiến độ từng học viên.
            </Paragraph>
          </div>

          <Space size="middle" wrap>
            {course && (
              <Link to={`/teacher/courses/${course.id}/builder`}>
                <Button
                  icon={<UnorderedListOutlined />}
                  style={{ borderRadius: 4, fontWeight: 600 }}
                >
                  Trình xây dựng nội dung
                </Button>
              </Link>
            )}

            <Button
              icon={<DownloadOutlined />}
              onClick={handleExportCSV}
              disabled={students.length === 0}
              style={{
                borderRadius: 4,
                fontWeight: 600,
              }}
            >
              Xuất CSV
            </Button>

            <Button
              icon={<ReloadOutlined />}
              onClick={() => void fetchCourseAnalytics()}
              loading={loading}
              style={{ borderRadius: 4 }}
            />
          </Space>
        </div>

        {/* 2. Top 4 KPI Metric Cards */}
        <Row gutter={[16, 16]} style={{ marginBottom: 24 }}>
          <Col xs={24} sm={12} lg={6}>
            <Card
              style={{
                borderRadius: 8,
                borderColor: token.colorBorder,
                boxShadow: "1px 1px 0px 0px #262626",
              }}
              styles={{ body: { padding: "16px 20px" } }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                <div
                  style={{
                    width: 42,
                    height: 42,
                    borderRadius: 6,
                    backgroundColor: "#eff6ff",
                    border: "1px solid #bfdbfe",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    flexShrink: 0,
                  }}
                >
                  <TeamOutlined style={{ fontSize: 20, color: "#1d4ed8" }} />
                </div>
                <div>
                  <Text
                    type="secondary"
                    style={{
                      fontSize: 11.5,
                      fontWeight: 600,
                      textTransform: "uppercase",
                      display: "block",
                    }}
                  >
                    Tổng số học viên
                  </Text>
                  <Title
                    level={3}
                    style={{ margin: 0, fontSize: 22, lineHeight: 1.2 }}
                  >
                    {loading ? "..." : metrics.total}
                  </Title>
                  <Text type="secondary" style={{ fontSize: 12 }}>
                    {metrics.completed} đã hoàn thành khóa • {metrics.inProgress} đang hoạt động
                  </Text>
                </div>
              </div>
            </Card>
          </Col>

          <Col xs={24} sm={12} lg={6}>
            <Card
              style={{
                borderRadius: 8,
                borderColor: token.colorBorder,
                boxShadow: "1px 1px 0px 0px #262626",
              }}
              styles={{ body: { padding: "16px 20px" } }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                <div
                  style={{
                    width: 42,
                    height: 42,
                    borderRadius: 6,
                    backgroundColor: "#dcfff1",
                    border: "1px solid #7ee2b8",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    flexShrink: 0,
                  }}
                >
                  <TrophyOutlined style={{ fontSize: 20, color: "#065f46" }} />
                </div>
                <div>
                  <Text
                    type="secondary"
                    style={{
                      fontSize: 11.5,
                      fontWeight: 600,
                      textTransform: "uppercase",
                      display: "block",
                    }}
                  >
                    Tiến độ khóa học trung bình
                  </Text>
                  <Title
                    level={3}
                    style={{ margin: 0, fontSize: 22, lineHeight: 1.2 }}
                  >
                    {loading ? "..." : `${metrics.avgProgress}%`}
                  </Title>
                  <Text type="secondary" style={{ fontSize: 12 }}>
                    {metrics.totalChapters} chương • {metrics.totalLessons}{" "}
                    bài học
                  </Text>
                </div>
              </div>
            </Card>
          </Col>

          <Col xs={24} sm={12} lg={6}>
            <Card
              style={{
                borderRadius: 8,
                borderColor: token.colorBorder,
                boxShadow: "1px 1px 0px 0px #262626",
              }}
              styles={{ body: { padding: "16px 20px" } }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                <div
                  style={{
                    width: 42,
                    height: 42,
                    borderRadius: 6,
                    backgroundColor: "#fef3c7",
                    border: "1px solid #fde68a",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    flexShrink: 0,
                  }}
                >
                  <AimOutlined style={{ fontSize: 20, color: "#b45309" }} />
                </div>
                <div>
                  <Text
                    type="secondary"
                    style={{
                      fontSize: 11.5,
                      fontWeight: 600,
                      textTransform: "uppercase",
                      display: "block",
                    }}
                  >
                    Điểm kiểm tra trung bình
                  </Text>
                  <Title
                    level={3}
                    style={{ margin: 0, fontSize: 22, lineHeight: 1.2 }}
                  >
                    {loading
                      ? "..."
                      : metrics.avgQuizScore !== null
                        ? `${metrics.avgQuizScore}%`
                        : "—"}
                  </Title>
                  <Text type="secondary" style={{ fontSize: 12 }}>
                    {metrics.quizPassRate !== null
                      ? `Tỷ lệ đạt ${metrics.quizPassRate}% (${metrics.totalQuizAttempts} lượt làm)`
                      : `${metrics.totalQuizzes} bài kiểm tra đã cấu hình`}
                  </Text>
                </div>
              </div>
            </Card>
          </Col>

          <Col xs={24} sm={12} lg={6}>
            <Card
              style={{
                borderRadius: 8,
                borderColor: token.colorBorder,
                boxShadow: "1px 1px 0px 0px #262626",
              }}
              styles={{ body: { padding: "16px 20px" } }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                <div
                  style={{
                    width: 42,
                    height: 42,
                    borderRadius: 6,
                    backgroundColor: "#f3e8ff",
                    border: "1px solid #e9d5ff",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    flexShrink: 0,
                  }}
                >
                  <CommentOutlined style={{ fontSize: 20, color: "#7e22ce" }} />
                </div>
                <div>
                  <Text
                    type="secondary"
                    style={{
                      fontSize: 11.5,
                      fontWeight: 600,
                      textTransform: "uppercase",
                      display: "block",
                    }}
                  >
                    Bình luận bài học
                  </Text>
                  <Title
                    level={3}
                    style={{ margin: 0, fontSize: 22, lineHeight: 1.2 }}
                  >
                    {loading ? "..." : metrics.totalComments}
                  </Title>
                  <Text type="secondary" style={{ fontSize: 12 }}>
                    Tổng số thảo luận hỏi đáp
                  </Text>
                </div>
              </div>
            </Card>
          </Col>
        </Row>

        {/* 3. Primary 2-Tab Navigation Switcher */}
        <div
          style={{
            display: "flex",
            flexWrap: "wrap",
            gap: 12,
            marginBottom: 20,
            borderBottom: `2px solid ${token.colorBorder}`,
            paddingBottom: 12,
          }}
        >
          <Button
            size="large"
            icon={<BarChartOutlined />}
            onClick={() => setActiveTab("analytics")}
            style={{
              borderRadius: 4,
              fontWeight: 700,
              backgroundColor:
                activeTab === "analytics"
                  ? token.colorPrimary
                  : token.colorBgContainer,
              color: token.colorText,
              border: `1px solid ${
                activeTab === "analytics" ? token.colorText : token.colorBorder
              }`,
              boxShadow:
                activeTab === "analytics" ? "2px 2px 0px 0px #262626" : "none",
            }}
          >
            1. Phân tích bài học & bài kiểm tra ({metrics.totalLessons})
          </Button>

          <Button
            size="large"
            icon={<TeamOutlined />}
            onClick={() => setActiveTab("students")}
            style={{
              borderRadius: 4,
              fontWeight: 700,
              backgroundColor:
                activeTab === "students"
                  ? token.colorPrimary
                  : token.colorBgContainer,
              color: token.colorText,
              border: `1px solid ${
                activeTab === "students" ? token.colorText : token.colorBorder
              }`,
              boxShadow:
                activeTab === "students" ? "2px 2px 0px 0px #262626" : "none",
            }}
          >
            2. Danh sách học viên đã đăng ký ({metrics.total})
          </Button>
        </div>

        {/* ============================================================
            TAB 1 CONTENT: LESSON-BY-LESSON & QUIZ ANALYTICS
           ============================================================ */}
        {activeTab === "analytics" && (
          <div>
            {/* Filter Toolbar for Lesson Types */}
            <div
              style={{
                backgroundColor: token.colorBgContainer,
                border: `1px solid ${token.colorBorder}`,
                borderRadius: 8,
                padding: "14px 20px",
                marginBottom: 20,
                boxShadow: "1px 1px 0px 0px #262626",
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                flexWrap: "wrap",
                gap: 12,
              }}
            >
              <Segmented
                value={lessonTypeFilter}
                onChange={(val) => setLessonTypeFilter(val as LessonTypeFilter)}
                options={[
                  {
                    label: `Tất cả bài học (${lessonTypeCounts.all})`,
                    value: "all",
                  },
                  {
                    label: `Bài học video (${lessonTypeCounts.video})`,
                    value: "video",
                  },
                  {
                    label: `Văn bản / PDF (${lessonTypeCounts.text})`,
                    value: "text",
                  },
                  {
                    label: `Bài kiểm tra (${lessonTypeCounts.quiz})`,
                    value: "quiz",
                  },
                ]}
                style={{ fontWeight: 600, maxWidth: "100%", overflowX: "auto" }}
              />

              <Text type="secondary" style={{ fontSize: 13 }}>
                Nhấn <strong>Phân tích bài kiểm tra</strong> ở hàng bài kiểm tra bất kỳ để xem
                điểm trung bình, tỷ lệ đạt và các câu hỏi sai nhiều nhất.
              </Text>
            </div>

            {loading ? (
              <Card
                style={{
                  borderRadius: 8,
                  borderColor: token.colorBorder,
                  boxShadow: "1px 1px 0px 0px #262626",
                }}
              >
                <Skeleton active paragraph={{ rows: 6 }} />
              </Card>
            ) : filteredChapters.length === 0 ? (
              <Card
                style={{
                  borderRadius: 8,
                  borderColor: token.colorBorder,
                  boxShadow: "1px 1px 0px 0px #262626",
                  padding: 24,
                }}
              >
                <Empty description="Không có bài học nào khớp với bộ lọc đã chọn." />
              </Card>
            ) : (
              <Space direction="vertical" size={20} style={{ width: "100%" }}>
                {filteredChapters.map((chapter) => (
                  <Card
                    key={chapter.id}
                    title={
                      <Space size={10}>
                        <Tag
                          style={{
                            margin: 0,
                            borderRadius: 4,
                            fontWeight: 700,
                            backgroundColor: "#262626",
                            color: "#ffffff",
                            border: "none",
                          }}
                        >
                          CHƯƠNG {chapter.order_index}
                        </Tag>
                        <Text strong style={{ fontSize: 16 }}>
                          {chapter.title}
                        </Text>
                      </Space>
                    }
                    extra={
                      <Text type="secondary" style={{ fontSize: 12.5 }}>
                        {chapter.lessons.length} bài học
                      </Text>
                    }
                    styles={{ body: { padding: 0 } }}
                    style={{
                      borderRadius: 8,
                      borderColor: token.colorBorder,
                      boxShadow: "1px 1px 0px 0px #262626",
                      overflow: "hidden",
                    }}
                  >
                    <Table<LessonAnalyticsItem>
                      rowKey="id"
                      columns={lessonColumns}
                      dataSource={chapter.lessons}
                      pagination={false}
                      size="middle"
                    />
                  </Card>
                ))}
              </Space>
            )}
          </div>
        )}

        {/* ============================================================
            TAB 2 CONTENT: ENROLLED STUDENTS ROSTER
           ============================================================ */}
        {activeTab === "students" && (
          <div>
            {/* Filter & Search Toolbar */}
            <div
              style={{
                backgroundColor: token.colorBgContainer,
                border: `1px solid ${token.colorBorder}`,
                borderRadius: 8,
                padding: "16px 20px",
                marginBottom: 20,
                boxShadow: "1px 1px 0px 0px #262626",
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                flexWrap: "wrap",
                gap: 16,
              }}
            >
              <Segmented
                value={statusFilter}
                onChange={(val) =>
                  setStatusFilter(val as "all" | "in_progress" | "completed")
                }
                options={[
                  { label: `Tất cả học viên (${metrics.total})`, value: "all" },
                  {
                    label: `Đang học (${metrics.inProgress + metrics.notStarted})`,
                    value: "in_progress",
                  },
                  {
                    label: `Hoàn thành (${metrics.completed})`,
                    value: "completed",
                  },
                ]}
                style={{ fontWeight: 600, maxWidth: "100%", overflowX: "auto" }}
              />

              <Space size="middle">
                <Input
                  prefix={
                    <SearchOutlined
                      style={{ color: token.colorTextSecondary }}
                    />
                  }
                  placeholder="Tìm theo tên hoặc email học viên..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  allowClear
                  style={{ width: 260, borderRadius: 4 }}
                />
              </Space>
            </div>

            {/* Students Table */}
            <Card
              style={{
                borderRadius: 8,
                borderColor: token.colorBorder,
                boxShadow: "1px 1px 0px 0px #262626",
                backgroundColor: token.colorBgContainer,
              }}
              styles={{ body: { padding: 0 } }}
            >
              {loading && students.length === 0 ? (
                <div style={{ padding: "32px" }}>
                  <Skeleton active paragraph={{ rows: 6 }} />
                </div>
              ) : (
                <Table<CourseStudentItem>
                  rowKey="enrollmentId"
                  columns={studentColumns}
                  dataSource={filteredStudents}
                  loading={loading}
                  pagination={{
                    pageSize: 10,
                    showSizeChanger: true,
                    pageSizeOptions: ["10", "20", "50"],
                    showTotal: (total, range) =>
                      `${range[0]}-${range[1]} / ${total} học viên`,
                  }}
                  locale={{
                    emptyText: (
                      <Empty
                        image={Empty.PRESENTED_IMAGE_SIMPLE}
                        description={
                          searchTerm || statusFilter !== "all" ? (
                            <Text type="secondary">
                              Không có học viên nào khớp với bộ lọc.
                            </Text>
                          ) : (
                            <Space
                              direction="vertical"
                              size={6}
                              style={{ padding: "36px 0" }}
                            >
                              <Text strong style={{ fontSize: 16 }}>
                                Chưa có học viên nào đăng ký
                              </Text>
                              <Text
                                type="secondary"
                                style={{ fontSize: 14, maxWidth: 420 }}
                              >
                                Khi học viên đăng ký khóa học này, tiến độ học
                                tập và điểm kiểm tra của họ sẽ hiển thị tại
                                đây.
                              </Text>
                            </Space>
                          )
                        }
                      />
                    ),
                  }}
                />
              )}
            </Card>
          </div>
        )}
      </div>

      {/* Drawer 1: Detailed Quiz Assessment Analytics */}
      <QuizAnalyticsDrawer
        open={Boolean(selectedQuizLesson)}
        lessonId={selectedQuizLesson?.id || null}
        lessonTitle={selectedQuizLesson?.title || ""}
        onClose={() => setSelectedQuizLesson(null)}
      />

      {/* Drawer 2: Individual Student Lesson & Quiz Progress */}
      <StudentProgressDrawer
        open={Boolean(selectedStudent)}
        studentItem={selectedStudent}
        onClose={() => setSelectedStudent(null)}
      />
    </div>
  );
};

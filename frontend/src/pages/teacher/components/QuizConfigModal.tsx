import React, { useState, useEffect } from "react";
import {
  Modal,
  Form,
  Input,
  InputNumber,
  Switch,
  Button,
  Space,
  Typography,
  Divider,
  Select,
  Card,
  theme,
  message,
  Spin,
} from "antd";
import {
  SettingOutlined,
  PlusOutlined,
  DeleteOutlined,
  SaveOutlined,
  BookOutlined,
  ClockCircleOutlined,
} from "@ant-design/icons";
import {
  getLessonQuizApi,
  upsertLessonQuizApi,
  getCourseQuestionBanksApi,
} from "../../../api/quiz.api";
import type {
  QuestionBank,
  QuizQuestionRule,
  UpsertQuizConfigRequest,
} from "../../../types/quiz.types";

const { Title, Text, Paragraph } = Typography;
const { Option } = Select;

interface QuizConfigModalProps {
  open: boolean;
  onClose: () => void;
  lessonId: string;
  lessonTitle: string;
  courseId: string;
  onSuccess?: () => void;
}

export const QuizConfigModal: React.FC<QuizConfigModalProps> = ({
  open,
  onClose,
  lessonId,
  lessonTitle,
  courseId,
  onSuccess,
}) => {
  const { token } = theme.useToken();
  const [form] = Form.useForm();

  const [loading, setLoading] = useState<boolean>(true);
  const [saving, setSaving] = useState<boolean>(false);
  const [banks, setBanks] = useState<QuestionBank[]>([]);

  // 1. Load available question banks & current quiz configuration
  useEffect(() => {
    if (!open || !lessonId || !courseId) return;

    let isMounted = true;
    Promise.all([
      getCourseQuestionBanksApi(courseId),
      getLessonQuizApi(lessonId),
    ])
      .then(([banksRes, quizRes]) => {
        if (!isMounted) return;
        if (banksRes.success && banksRes.data) {
          setBanks(banksRes.data);
        }

        if (quizRes.success && quizRes.data?.quiz) {
          const q = quizRes.data.quiz;
          form.setFieldsValue({
            title: q.title || lessonTitle,
            description: q.description || "",
            passing_score: q.passing_score ?? 60,
            time_limit_minutes: q.time_limit_minutes ?? 15,
            max_attempts: q.max_attempts ?? 1,
            shuffle_questions: q.shuffle_questions ?? true,
            shuffle_options: q.shuffle_options ?? true,
            show_correct_answers: q.show_correct_answers ?? false,
            rules:
              q.rules && q.rules.length > 0
                ? q.rules.map((r) => ({
                    bank_id: r.bank_id,
                    question_count: r.question_count,
                    difficulty: r.difficulty || undefined,
                    topic: r.topic || undefined,
                    points_per_question: r.points_per_question ?? 1,
                  }))
                : [],
          });
        } else {
          // Default values for newly configured quiz
          form.setFieldsValue({
            title: lessonTitle,
            description:
              "Củng cố kiến thức của chương bằng bài kiểm tra này.",
            passing_score: 60,
            time_limit_minutes: 15,
            max_attempts: 1,
            shuffle_questions: true,
            shuffle_options: true,
            show_correct_answers: false,
            rules: [],
          });
        }
      })
      .catch(() => {
        if (isMounted)
          message.error("Không thể tải cấu hình bài kiểm tra hoặc ngân hàng câu hỏi");
      })
      .finally(() => {
        if (isMounted) setLoading(false);
      });

    return () => {
      isMounted = false;
    };
  }, [open, lessonId, courseId, lessonTitle, form]);

  // 2. Submit / Save configuration
  const handleSave = async () => {
    try {
      const values = await form.validateFields();
      const rules: QuizQuestionRule[] = values.rules || [];

      // Validate unique rules
      const seen = new Set<string>();
      for (const r of rules) {
        const key = `${r.bank_id}_${r.difficulty || "any"}_${r.topic || "all"}`;
        if (seen.has(key)) {
          message.error(
            "Phát hiện quy tắc trùng lặp! Vui lòng gộp lại hoặc dùng chủ đề/độ khó khác nhau cho cùng một ngân hàng.",
          );
          return;
        }
        seen.add(key);
      }

      setSaving(true);

      const payload: UpsertQuizConfigRequest = {
        title: values.title,
        description: values.description || null,
        passing_score: values.passing_score,
        time_limit_minutes: values.time_limit_minutes,
        max_attempts: values.max_attempts,
        shuffle_questions: values.shuffle_questions,
        shuffle_options: values.shuffle_options,
        show_correct_answers: values.show_correct_answers,
        rules: rules.map((r: QuizQuestionRule) => ({
          bank_id: r.bank_id,
          question_count: r.question_count,
          difficulty: r.difficulty || null,
          topic: r.topic?.trim() || null,
          points_per_question: r.points_per_question || 1,
        })),
      };

      const res = await upsertLessonQuizApi(lessonId, payload);
      if (res.success) {
        message.success("Đã lưu cấu hình bài kiểm tra thành công!");
        if (onSuccess) onSuccess();
        onClose();
      } else {
        message.error(res.message || "Không thể lưu cấu hình bài kiểm tra");
      }
    } catch (err: any) {
      if (err && typeof err === "object" && "errorFields" in err) {
        return; // validation error
      }
      const apiMessage =
        err?.response?.data?.message ||
        err?.message ||
        "Lỗi khi lưu cấu hình bài kiểm tra";
      message.error(apiMessage);
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      title={
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <div
            style={{
              width: 32,
              height: 32,
              borderRadius: 4,
              backgroundColor: "#eff6ff",
              border: "1px solid #bfdbfe",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <SettingOutlined style={{ color: "#2563eb", fontSize: 16 }} />
          </div>
          <div>
            <Title level={4} style={{ margin: 0, fontSize: 17 }}>
              Cấu hình bài kiểm tra
            </Title>
            <Text type="secondary" style={{ fontSize: 12 }}>
              {lessonTitle}
            </Text>
          </div>
        </div>
      }
      open={open}
      onCancel={onClose}
      width={720}
      footer={[
        <Button key="cancel" onClick={onClose} style={{ borderRadius: 4 }}>
          Hủy
        </Button>,
        <Button
          key="save"
          type="primary"
          icon={<SaveOutlined />}
          loading={saving}
          onClick={() => void handleSave()}
          style={{
            borderRadius: 4,
            fontWeight: 700,
            backgroundColor: token.colorPrimary,
            color: "#262626",
            borderColor: "#262626",
            boxShadow: "var(--shadow-hard)",
          }}
        >
          Lưu quy tắc bài kiểm tra
        </Button>,
      ]}
      destroyOnClose
    >
      {loading ? (
        <div style={{ textAlign: "center", padding: "40px 0" }}>
          <Spin size="large" />
          <Paragraph type="secondary" style={{ marginTop: 12 }}>
            Đang tải cấu hình bài kiểm tra và ngân hàng câu hỏi...
          </Paragraph>
        </div>
      ) : (
        <Form form={form} layout="vertical" style={{ marginTop: 16 }}>
          {/* General Metadata */}
          <Form.Item
            name="title"
            label={<Text strong>Tên bài kiểm tra</Text>}
            rules={[
              { required: true, message: "Vui lòng nhập tên bài kiểm tra" },
            ]}
          >
            <Input
              placeholder="VD: Kiểm tra mức độ thành thạo JavaScript"
              style={{ borderRadius: 4 }}
            />
          </Form.Item>

          <Form.Item
            name="description"
            label={<Text strong>Hướng dẫn / Tổng quan bài kiểm tra</Text>}
          >
            <Input.TextArea
              rows={2}
              placeholder="Hướng dẫn hiển thị cho học viên trước khi bắt đầu..."
              style={{ borderRadius: 4 }}
            />
          </Form.Item>

          {/* Benchmark Metrics Row */}
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(3, 1fr)",
              gap: 16,
              marginBottom: 16,
            }}
          >
            <Form.Item
              name="passing_score"
              label={<Text strong>Điểm đạt (%)</Text>}
              rules={[{ required: true, message: "Bắt buộc" }]}
            >
              <InputNumber
                min={1}
                max={100}
                style={{ width: "100%", borderRadius: 4 }}
                addonAfter="%"
              />
            </Form.Item>

            <Form.Item
              name="time_limit_minutes"
              label={
                <Text strong>
                  <ClockCircleOutlined style={{ marginRight: 4 }} /> Thời gian làm bài
                  (phút)
                </Text>
              }
              extra={
                <Text type="secondary" style={{ fontSize: 11 }}>
                  0 = Không giới hạn thời gian
                </Text>
              }
            >
              <InputNumber
                min={0}
                max={300}
                style={{ width: "100%", borderRadius: 4 }}
                addonAfter="phút"
              />
            </Form.Item>

            <Form.Item
              name="max_attempts"
              label={<Text strong>Số lượt làm cho phép</Text>}
              extra={
                <Text type="secondary" style={{ fontSize: 11 }}>
                  0 = Không giới hạn
                </Text>
              }
            >
              <InputNumber
                min={0}
                max={50}
                style={{ width: "100%", borderRadius: 4 }}
              />
            </Form.Item>
          </div>

          {/* Behavior Toggles */}
          <div
            style={{
              padding: "16px 20px",
              backgroundColor: token.colorBgLayout,
              borderRadius: 6,
              border: `1px solid ${token.colorBorderSecondary}`,
              display: "flex",
              flexDirection: "column",
              gap: 12,
              marginBottom: 20,
            }}
          >
            <div
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
              }}
            >
              <div>
                <Text strong style={{ display: "block", fontSize: 14 }}>
                  Xáo trộn thứ tự câu hỏi
                </Text>
                <Text type="secondary" style={{ fontSize: 12 }}>
                  Xáo trộn thứ tự câu hỏi cho mỗi lượt làm của học viên để
                  hạn chế sao chép bài
                </Text>
              </div>
              <Form.Item
                name="shuffle_questions"
                valuePropName="checked"
                noStyle
              >
                <Switch />
              </Form.Item>
            </div>

            <Divider style={{ margin: "4px 0" }} />

            <div
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
              }}
            >
              <div>
                <Text strong style={{ display: "block", fontSize: 14 }}>
                  Xáo trộn thứ tự đáp án
                </Text>
                <Text type="secondary" style={{ fontSize: 12 }}>
                  Xáo trộn thứ tự các lựa chọn trắc nghiệm trong từng câu hỏi
                </Text>
              </div>
              <Form.Item name="shuffle_options" valuePropName="checked" noStyle>
                <Switch />
              </Form.Item>
            </div>

            <Divider style={{ margin: "4px 0" }} />

            <div
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
              }}
            >
              <div>
                <Text strong style={{ display: "block", fontSize: 14 }}>
                  Hiển thị đáp án đúng sau khi hoàn thành
                </Text>
                <Text type="secondary" style={{ fontSize: 12 }}>
                  Cho phép học viên xem lại đáp án đúng và các ý chính
                  sau khi nộp bài
                </Text>
              </div>
              <Form.Item
                name="show_correct_answers"
                valuePropName="checked"
                noStyle
              >
                <Switch />
              </Form.Item>
            </div>
          </div>

          {/* Question Rules Section */}
          <Divider titlePlacement="start" style={{ margin: "16px 0 20px 0" }}>
            <Space size="small">
              <BookOutlined style={{ color: token.colorPrimary }} />
              <Text strong style={{ fontSize: 14 }}>
                Quy tắc lấy câu hỏi (từ Ngân hàng câu hỏi)
              </Text>
            </Space>
          </Divider>

          {banks.length === 0 ? (
            <div
              style={{
                padding: "20px",
                textAlign: "center",
                backgroundColor: "#fffbeb",
                border: "1px solid #fde68a",
                borderRadius: 6,
                marginBottom: 16,
              }}
            >
              <Text
                style={{
                  color: "#92400e",
                  fontSize: 13,
                  display: "block",
                  marginBottom: 6,
                }}
              >
                ⚠️ Khóa học này chưa có Ngân hàng câu hỏi nào!
              </Text>
              <Text type="secondary" style={{ fontSize: 12 }}>
                Vui lòng tạo Ngân hàng câu hỏi từ nút "Ngân hàng câu hỏi"
                ở phần đầu Trình xây dựng nội dung trước khi thiết lập quy tắc.
              </Text>
            </div>
          ) : null}

          <Form.List name="rules">
            {(fields, { add, remove }) => (
              <div
                style={{ display: "flex", flexDirection: "column", gap: 14 }}
              >
                {fields.map(({ key, name, ...restField }) => (
                  <Card
                    key={key}
                    size="small"
                    style={{
                      border: `1px solid ${token.colorBorder}`,
                      borderRadius: 6,
                      backgroundColor: token.colorBgContainer,
                    }}
                    extra={
                      <Button
                        type="text"
                        danger
                        icon={<DeleteOutlined />}
                        onClick={() => remove(name)}
                        size="small"
                      >
                        Xóa quy tắc
                      </Button>
                    }
                    title={
                      <Text strong style={{ fontSize: 13 }}>
                        Quy tắc #{name + 1}
                      </Text>
                    }
                  >
                    <div
                      style={{
                        display: "flex",
                        flexDirection: "column",
                        gap: 12,
                      }}
                    >
                      {/* Row 1: Target Bank & Topic */}
                      <div
                        style={{
                          display: "grid",
                          gridTemplateColumns: "1.2fr 1fr",
                          gap: 12,
                        }}
                      >
                        <Form.Item
                          {...restField}
                          name={[name, "bank_id"]}
                          label={
                            <Text style={{ fontSize: 12 }}>Ngân hàng nguồn</Text>
                          }
                          rules={[{ required: true, message: "Vui lòng chọn ngân hàng" }]}
                          style={{ marginBottom: 0 }}
                        >
                          <Select
                            placeholder="Chọn ngân hàng"
                            style={{ borderRadius: 4 }}
                            onChange={() => {
                              form.setFieldValue(
                                ["rules", name, "topic"],
                                undefined,
                              );
                            }}
                          >
                            {banks.map((b) => (
                              <Option key={b.id} value={b.id}>
                                {b.title} ({b.questions_count || 0} câu)
                              </Option>
                            ))}
                          </Select>
                        </Form.Item>

                        <Form.Item
                          noStyle
                          shouldUpdate={(prev, cur) =>
                            prev.rules?.[name]?.bank_id !==
                            cur.rules?.[name]?.bank_id
                          }
                        >
                          {({ getFieldValue }) => {
                            const currentBankId = getFieldValue([
                              "rules",
                              name,
                              "bank_id",
                            ]);
                            const selectedBank = banks.find(
                              (b) => b.id === currentBankId,
                            );
                            const bankTopics = selectedBank?.topics || [];

                            return (
                              <Form.Item
                                {...restField}
                                name={[name, "topic"]}
                                label={
                                  <Space size={4}>
                                    <Text style={{ fontSize: 12 }}>
                                      Chủ đề / Danh mục
                                    </Text>
                                    <Text
                                      type="secondary"
                                      style={{ fontSize: 11 }}
                                    >
                                      (Không bắt buộc)
                                    </Text>
                                  </Space>
                                }
                                style={{ marginBottom: 0 }}
                              >
                                <Select
                                  placeholder={
                                    !currentBankId
                                      ? "Chọn ngân hàng trước"
                                      : bankTopics.length === 0
                                        ? "Tất cả chủ đề (ngân hàng chưa có thẻ)"
                                        : "Tất cả chủ đề (hoặc chọn một chủ đề)"
                                  }
                                  allowClear
                                  showSearch
                                  disabled={!currentBankId}
                                  style={{ borderRadius: 4 }}
                                >
                                  {bankTopics.map((t) => (
                                    <Option key={t} value={t}>
                                      {t}
                                    </Option>
                                  ))}
                                </Select>
                              </Form.Item>
                            );
                          }}
                        </Form.Item>
                      </div>

                      {/* Row 2: Difficulty, Pick Qs Count, Pts / Question */}
                      <div
                        style={{
                          display: "grid",
                          gridTemplateColumns: "1fr 1fr 1fr",
                          gap: 12,
                        }}
                      >
                        <Form.Item
                          {...restField}
                          name={[name, "difficulty"]}
                          label={
                            <Text style={{ fontSize: 12 }}>Độ khó</Text>
                          }
                          style={{ marginBottom: 0 }}
                        >
                          <Select
                            placeholder="Mọi mức độ"
                            allowClear
                            style={{ borderRadius: 4 }}
                          >
                            <Option value="easy">Dễ</Option>
                            <Option value="medium">Trung bình</Option>
                            <Option value="hard">Khó</Option>
                          </Select>
                        </Form.Item>

                        <Form.Item
                          {...restField}
                          name={[name, "question_count"]}
                          label={
                            <Text style={{ fontSize: 12 }}>Số câu hỏi</Text>
                          }
                          rules={[
                            { required: true, message: "Vui lòng nhập số câu" },
                          ]}
                          style={{ marginBottom: 0 }}
                        >
                          <InputNumber
                            min={1}
                            max={50}
                            style={{ width: "100%", borderRadius: 4 }}
                          />
                        </Form.Item>

                        <Form.Item
                          {...restField}
                          name={[name, "points_per_question"]}
                          label={
                            <Text style={{ fontSize: 12 }}>Điểm / câu</Text>
                          }
                          style={{ marginBottom: 0 }}
                        >
                          <InputNumber
                            min={1}
                            max={100}
                            style={{ width: "100%", borderRadius: 4 }}
                          />
                        </Form.Item>
                      </div>
                    </div>
                  </Card>
                ))}

                <Button
                  type="dashed"
                  onClick={() =>
                    add({
                      question_count: 5,
                      points_per_question: 1,
                      difficulty: undefined,
                      topic: undefined,
                    })
                  }
                  icon={<PlusOutlined />}
                  disabled={banks.length === 0}
                  style={{
                    borderRadius: 4,
                    borderColor: token.colorBorder,
                    fontWeight: 600,
                  }}
                >
                  Thêm quy tắc lấy câu hỏi từ ngân hàng
                </Button>
              </div>
            )}
          </Form.List>
        </Form>
      )}
    </Modal>
  );
};

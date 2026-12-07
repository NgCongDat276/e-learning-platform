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
import { useTranslation } from "react-i18next";
import i18n from "../../../i18n";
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
  const { t } = useTranslation("quizConfig");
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
            description: i18n.t("quizConfig:defaultDescription"),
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
          message.error(i18n.t("quizConfig:loadFailed"));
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
          message.error(t("duplicateRules"));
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
        message.success(t("saveSuccess"));
        if (onSuccess) onSuccess();
        onClose();
      } else {
        message.error(res.message || t("saveFailed"));
      }
    } catch (err: any) {
      if (err && typeof err === "object" && "errorFields" in err) {
        return; // validation error
      }
      const apiMessage =
        err?.response?.data?.message ||
        err?.message ||
        t("saveError");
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
              backgroundColor: "var(--c-info-bg)",
              border: "1px solid var(--c-info-border)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <SettingOutlined style={{ color: "#2563eb", fontSize: 16 }} />
          </div>
          <div>
            <Title level={4} style={{ margin: 0, fontSize: 17 }}>
              {t("title")}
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
          {t("common:actions.cancel")}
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
            color: "var(--c-ink-fixed)",
            borderColor: "var(--c-ink-fixed)",
            boxShadow: "var(--shadow-hard)",
          }}
        >
          {t("saveRules")}
        </Button>,
      ]}
      destroyOnClose
    >
      {loading ? (
        <div style={{ textAlign: "center", padding: "40px 0" }}>
          <Spin size="large" />
          <Paragraph type="secondary" style={{ marginTop: 12 }}>
            {t("loading")}
          </Paragraph>
        </div>
      ) : (
        <Form form={form} layout="vertical" style={{ marginTop: 16 }}>
          {/* General Metadata */}
          <Form.Item
            name="title"
            label={<Text strong>{t("quizTitle")}</Text>}
            rules={[
              { required: true, message: t("quizTitleRequired") },
            ]}
          >
            <Input
              placeholder={t("quizTitlePlaceholder")}
              style={{ borderRadius: 4 }}
            />
          </Form.Item>

          <Form.Item
            name="description"
            label={<Text strong>{t("instructions")}</Text>}
          >
            <Input.TextArea
              rows={2}
              placeholder={t("instructionsPlaceholder")}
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
              label={<Text strong>{t("passingScore")}</Text>}
              rules={[{ required: true, message: t("required") }]}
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
                  <ClockCircleOutlined style={{ marginRight: 4 }} />{" "}
                  {t("timeLimit")}
                </Text>
              }
              extra={
                <Text type="secondary" style={{ fontSize: 11 }}>
                  {t("timeLimitHint")}
                </Text>
              }
            >
              <InputNumber
                min={0}
                max={300}
                style={{ width: "100%", borderRadius: 4 }}
                addonAfter={t("minutesUnit")}
              />
            </Form.Item>

            <Form.Item
              name="max_attempts"
              label={<Text strong>{t("allowedAttempts")}</Text>}
              extra={
                <Text type="secondary" style={{ fontSize: 11 }}>
                  {t("attemptsHint")}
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
                  {t("shuffleQuestions")}
                </Text>
                <Text type="secondary" style={{ fontSize: 12 }}>
                  {t("shuffleQuestionsHint")}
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
                  {t("shuffleOptions")}
                </Text>
                <Text type="secondary" style={{ fontSize: 12 }}>
                  {t("shuffleOptionsHint")}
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
                  {t("showCorrect")}
                </Text>
                <Text type="secondary" style={{ fontSize: 12 }}>
                  {t("showCorrectHint")}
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
                {t("rulesTitle")}
              </Text>
            </Space>
          </Divider>

          {banks.length === 0 ? (
            <div
              style={{
                padding: "20px",
                textAlign: "center",
                backgroundColor: "var(--c-warning-bg)",
                border: "1px solid var(--c-warning-border)",
                borderRadius: 6,
                marginBottom: 16,
              }}
            >
              <Text
                style={{
                  color: "var(--c-warning-text)",
                  fontSize: 13,
                  display: "block",
                  marginBottom: 6,
                }}
              >
                {t("noBanksTitle")}
              </Text>
              <Text type="secondary" style={{ fontSize: 12 }}>
                {t("noBanksHint")}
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
                        {t("removeRule")}
                      </Button>
                    }
                    title={
                      <Text strong style={{ fontSize: 13 }}>
                        {t("ruleNumber", { number: name + 1 })}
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
                            <Text style={{ fontSize: 12 }}>{t("targetBank")}</Text>
                          }
                          rules={[{ required: true, message: t("bankRequired") }]}
                          style={{ marginBottom: 0 }}
                        >
                          <Select
                            placeholder={t("selectBank")}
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
                                {t("bankOption", { title: b.title, questions: b.questions_count || 0 })}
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
                                      {t("topic")}
                                    </Text>
                                    <Text
                                      type="secondary"
                                      style={{ fontSize: 11 }}
                                    >
                                      {t("optional")}
                                    </Text>
                                  </Space>
                                }
                                style={{ marginBottom: 0 }}
                              >
                                <Select
                                  placeholder={
                                    !currentBankId
                                      ? t("selectBankFirst")
                                      : bankTopics.length === 0
                                        ? t("allTopicsNoTags")
                                        : t("allTopics")
                                  }
                                  allowClear
                                  showSearch
                                  disabled={!currentBankId}
                                  style={{ borderRadius: 4 }}
                                >
                                  {bankTopics.map((topic) => (
                                    <Option key={topic} value={topic}>
                                      {topic}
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
                            <Text style={{ fontSize: 12 }}>{t("difficulty")}</Text>
                          }
                          style={{ marginBottom: 0 }}
                        >
                          <Select
                            placeholder={t("anyLevel")}
                            allowClear
                            style={{ borderRadius: 4 }}
                          >
                            <Option value="easy">{t("difficultyEasy")}</Option>
                            <Option value="medium">{t("difficultyMedium")}</Option>
                            <Option value="hard">{t("difficultyHard")}</Option>
                          </Select>
                        </Form.Item>

                        <Form.Item
                          {...restField}
                          name={[name, "question_count"]}
                          label={
                            <Text style={{ fontSize: 12 }}>{t("questionCount")}</Text>
                          }
                          rules={[
                            { required: true, message: t("countRequired") },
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
                            <Text style={{ fontSize: 12 }}>{t("pointsPerQuestion")}</Text>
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
                  {t("addRule")}
                </Button>
              </div>
            )}
          </Form.List>
        </Form>
      )}
    </Modal>
  );
};

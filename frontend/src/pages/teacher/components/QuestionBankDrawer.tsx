import React, { useState, useEffect, useCallback } from 'react';
import {
  Drawer,
  Typography,
  Button,
  Space,
  Tag,
  Card,
  Spin,
  Popconfirm,
  Modal,
  Form,
  Input,
  InputNumber,
  Select,
  Radio,
  Checkbox,
  Tooltip,
  theme,
  message,
} from 'antd';
import { useTranslation } from 'react-i18next';
import i18n from '../../../i18n';
import { ArrowLeftIcon, CircleCheckIcon, CircleHelpIcon, DatabaseIcon, FilePlusIcon, FolderOpenIcon, PencilIcon, PlusIcon, Trash2Icon } from "../../../components/icons";
import {
  getCourseQuestionBanksApi,
  getQuestionBankByIdApi,
  createQuestionBankApi,
  updateQuestionBankApi,
  deleteQuestionBankApi,
  createBankQuestionApi,
  updateBankQuestionApi,
  deleteBankQuestionApi,
} from '../../../api/quiz.api';
import type {
  QuestionBank,
  BankQuestion,
  CreateBankQuestionRequest,
  UpdateBankQuestionRequest,
  QuestionType,
  QuestionDifficulty,
} from '../../../types/quiz.types';
import { EmptyState } from "../../../components/EmptyState";

const { Title, Text, Paragraph } = Typography;
const { Option } = Select;

interface QuestionBankDrawerProps {
  open: boolean;
  onClose: () => void;
  courseId: string;
  courseTitle: string;
}

export const QuestionBankDrawer: React.FC<QuestionBankDrawerProps> = ({
  open,
  onClose,
  courseId,
  courseTitle,
}) => {
  const { t } = useTranslation('questionBank');
  const { token } = theme.useToken();

  // Primary list state
  const [banks, setBanks] = useState<QuestionBank[]>([]);
  const [loadingBanks, setLoadingBanks] = useState<boolean>(true);

  // Selected bank detail state (Drill-down view)
  const [selectedBank, setSelectedBank] = useState<QuestionBank | null>(null);
  const [loadingDetail, setLoadingDetail] = useState<boolean>(false);

  // Bank Form Modal (Create / Edit Bank)
  const [bankModalOpen, setBankModalOpen] = useState<boolean>(false);
  const [bankToEdit, setBankToEdit] = useState<QuestionBank | null>(null);
  const [savingBank, setSavingBank] = useState<boolean>(false);
  const [bankForm] = Form.useForm();

  // Question Form Modal (Create / Edit Question)
  const [questionModalOpen, setQuestionModalOpen] = useState<boolean>(false);
  const [questionToEdit, setQuestionToEdit] = useState<BankQuestion | null>(null);
  const [savingQuestion, setSavingQuestion] = useState<boolean>(false);
  const [questionForm] = Form.useForm();
  const [selectedQuestionType, setSelectedQuestionType] = useState<QuestionType>('single_choice');

  // 1. Fetch Banks List
  const fetchBanks = useCallback(async () => {
    if (!courseId) return;
    try {
      setLoadingBanks(true);
      const res = await getCourseQuestionBanksApi(courseId);
      if (res.success && res.data) {
        setBanks(res.data);
      }
    } catch {
      message.error(t('loadBanksFailed'));
    } finally {
      setLoadingBanks(false);
    }
  }, [courseId, t]);

  useEffect(() => {
    if (!open || !courseId) return;
    let isMounted = true;
    getCourseQuestionBanksApi(courseId)
      .then((res) => {
        if (isMounted && res.success && res.data) {
          setBanks(res.data);
        }
      })
      .catch(() => {
        if (isMounted) message.error(i18n.t('questionBank:loadBanksFailed'));
      })
      .finally(() => {
        if (isMounted) setLoadingBanks(false);
      });

    return () => {
      isMounted = false;
    };
  }, [open, courseId]);

  // 2. Fetch Bank Details (questions & options)
  const fetchBankDetail = async (bankId: string) => {
    try {
      setLoadingDetail(true);
      const res = await getQuestionBankByIdApi(bankId);
      if (res.success && res.data) {
        setSelectedBank(res.data);
      }
    } catch {
      message.error(t('loadQuestionsFailed'));
    } finally {
      setLoadingDetail(false);
    }
  };

  // 3. Bank CRUD Handlers
  const handleOpenCreateBank = () => {
    setBankToEdit(null);
    bankForm.resetFields();
    bankForm.setFieldsValue({ title: '', description: '', is_active: true });
    setBankModalOpen(true);
  };

  const handleOpenEditBank = (bank: QuestionBank, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    setBankToEdit(bank);
    bankForm.setFieldsValue({
      title: bank.title,
      description: bank.description || '',
      is_active: bank.is_active,
    });
    setBankModalOpen(true);
  };

  const handleSaveBank = async () => {
    try {
      const values = await bankForm.validateFields();
      setSavingBank(true);

      if (bankToEdit) {
        const res = await updateQuestionBankApi(bankToEdit.id, values);
        if (res.success) {
          message.success(t('bankUpdateSuccess'));
          setBankModalOpen(false);
          await fetchBanks();
          if (selectedBank?.id === bankToEdit.id) {
            await fetchBankDetail(bankToEdit.id);
          }
        }
      } else {
        const res = await createQuestionBankApi(courseId, values);
        if (res.success) {
          message.success(t('bankCreateSuccess'));
          setBankModalOpen(false);
          await fetchBanks();
        }
      }
    } catch (err: unknown) {
      if (err && typeof err === 'object' && 'errorFields' in err) return;
      message.error(t('bankSaveError'));
    } finally {
      setSavingBank(false);
    }
  };

  const handleDeleteBank = async (bankId: string, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    try {
      const res = await deleteQuestionBankApi(bankId);
      if (res.success) {
        message.success(t('bankDeleteSuccess'));
        if (selectedBank?.id === bankId) {
          setSelectedBank(null);
        }
        await fetchBanks();
      }
    } catch {
      message.error(t('bankDeleteFailed'));
    }
  };

  // 4. Question CRUD Handlers
  const handleOpenCreateQuestion = () => {
    setQuestionToEdit(null);
    questionForm.resetFields();
    setSelectedQuestionType('single_choice');
    questionForm.setFieldsValue({
      content: '',
      question_type: 'single_choice',
      difficulty: 'easy',
      topic: 'General',
      points: 1,
      options: [
        { content: '', is_correct: true },
        { content: '', is_correct: false },
        { content: '', is_correct: false },
        { content: '', is_correct: false },
      ],
    });
    setQuestionModalOpen(true);
  };

  const handleOpenEditQuestion = (q: BankQuestion) => {
    setQuestionToEdit(q);
    setSelectedQuestionType(q.question_type);
    questionForm.setFieldsValue({
      content: q.content,
      question_type: q.question_type,
      difficulty: q.difficulty,
      topic: q.topic,
      points: q.points,
      options: q.bank_question_options.map((opt) => ({
        id: opt.id,
        content: opt.content,
        is_correct: opt.is_correct,
      })),
    });
    setQuestionModalOpen(true);
  };

  const handleSaveQuestion = async () => {
    if (!selectedBank) return;

    try {
      const values = await questionForm.validateFields();

      // Validate options logic
      const options = values.options || [];
      const correctCount = options.filter(
        (o: { is_correct: boolean }) => o.is_correct
      ).length;

      if (values.question_type === 'single_choice' && correctCount !== 1) {
        message.error(t('singleChoiceRule'));
        return;
      }
      if (values.question_type === 'multiple_choice' && correctCount < 1) {
        message.error(t('multipleChoiceRule'));
        return;
      }

      setSavingQuestion(true);

      if (questionToEdit) {
        const payload: UpdateBankQuestionRequest = {
          content: values.content,
          question_type: values.question_type,
          difficulty: values.difficulty as QuestionDifficulty,
          topic: values.topic,
          points: values.points,
          options: values.options.map(
            (o: { content: string; is_correct: boolean }, idx: number) => ({
              content: o.content,
              is_correct: o.is_correct ?? false,
              order_index: idx + 1,
            })
          ),
        };

        const res = await updateBankQuestionApi(questionToEdit.id, payload);
        if (res.success) {
          message.success(t('questionUpdateSuccess'));
          setQuestionModalOpen(false);
          await fetchBankDetail(selectedBank.id);
          await fetchBanks();
        }
      } else {
        const payload: CreateBankQuestionRequest = {
          content: values.content,
          question_type: values.question_type,
          difficulty: values.difficulty as QuestionDifficulty,
          topic: values.topic,
          points: values.points,
          options: values.options.map(
            (o: { content: string; is_correct: boolean }, idx: number) => ({
              content: o.content,
              is_correct: o.is_correct ?? false,
              order_index: idx + 1,
            })
          ),
        };

        const res = await createBankQuestionApi(selectedBank.id, payload);
        if (res.success) {
          message.success(t('questionCreateSuccess'));
          setQuestionModalOpen(false);
          await fetchBankDetail(selectedBank.id);
          await fetchBanks();
        }
      }
    } catch (err: unknown) {
      if (err && typeof err === 'object' && 'errorFields' in err) return;
      message.error(t('questionSaveError'));
    } finally {
      setSavingQuestion(false);
    }
  };

  const handleDeleteQuestion = async (questionId: string) => {
    if (!selectedBank) return;
    try {
      const res = await deleteBankQuestionApi(questionId);
      if (res.success) {
        message.success(t('questionDeleteSuccess'));
        await fetchBankDetail(selectedBank.id);
        await fetchBanks();
      }
    } catch {
      message.error(t('questionDeleteFailed'));
    }
  };

  return (
    <>
      <Drawer
        title={
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <DatabaseIcon style={{ fontSize: 20, color: token.colorPrimary }} />
            <div>
              <Title level={4} style={{ margin: 0, fontSize: 17 }}>
                {t('title')}
              </Title>
              <Text type="secondary" style={{ fontSize: 12 }}>
                {courseTitle}
              </Text>
            </div>
          </div>
        }
        open={open}
        onClose={onClose}
        width={780}
        destroyOnClose
        extra={
          !selectedBank ? (
            <Button
              type="primary"
              icon={<PlusIcon />}
              onClick={handleOpenCreateBank}
              style={{
                borderRadius: 4,
                fontWeight: 700,
                backgroundColor: token.colorPrimary,
                color: 'var(--c-ink-fixed)',
                borderColor: 'var(--c-ink-fixed)',
                boxShadow: 'var(--shadow-hard)',
              }}
            >
              {t('newBank')}
            </Button>
          ) : (
            <Button
              type="primary"
              icon={<PlusIcon />}
              onClick={handleOpenCreateQuestion}
              style={{
                borderRadius: 4,
                fontWeight: 700,
                backgroundColor: token.colorPrimary,
                color: 'var(--c-ink-fixed)',
                borderColor: 'var(--c-ink-fixed)',
                boxShadow: 'var(--shadow-hard)',
              }}
            >
              {t('addQuestion')}
            </Button>
          )
        }
      >
        {/* ========================================================= */}
        {/* VIEW 1: QUESTION BANKS LIST */}
        {/* ========================================================= */}
        {!selectedBank ? (
          <div>
            {loadingBanks ? (
              <div style={{ textAlign: 'center', padding: '60px 0' }}>
                <Spin size="large" />
              </div>
            ) : banks.length === 0 ? (
              <EmptyState icon={<DatabaseIcon />}
                description={t('noBanks')}
                style={{ margin: '60px 0' }}
              >
                <Button
                  type="primary"
                  icon={<PlusIcon />}
                  onClick={handleOpenCreateBank}
                  style={{
                    borderRadius: 4,
                    fontWeight: 700,
                    backgroundColor: token.colorPrimary,
                    color: 'var(--c-ink-fixed)',
                    borderColor: 'var(--c-ink-fixed)',
                  }}
                >
                  {t('createFirstBank')}
                </Button>
              </EmptyState>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                {banks.map((bank) => (
                  <div
                    key={bank.id}
                    onClick={() => void fetchBankDetail(bank.id)}
                    style={{
                      backgroundColor: token.colorBgContainer,
                      border: `1px solid ${token.colorBorder}`,
                      borderRadius: 8,
                      padding: '20px 24px',
                      boxShadow: '1px 1px 0px 0px var(--c-shadow)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      cursor: 'pointer',
                      transition: 'all 0.15s ease',
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
                      <div
                        style={{
                          width: 44,
                          height: 44,
                          borderRadius: 6,
                          backgroundColor: 'var(--c-success-bg)',
                          border: '1px solid var(--c-success-border)',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                        }}
                      >
                        <FolderOpenIcon style={{ fontSize: 22, color: 'var(--c-success-text)' }} />
                      </div>

                      <div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                          <Text strong style={{ fontSize: 16, color: token.colorText }}>
                            {bank.title}
                          </Text>
                          <Tag
                            style={{
                              borderRadius: 9999,
                              fontWeight: 700,
                              fontSize: 11,
                              backgroundColor: 'var(--c-surface-alt)',
                              border: 'none',
                            }}
                          >
                            {t('questionsCount', { count: bank.questions_count || 0 })}
                          </Tag>
                        </div>
                        {bank.description && (
                          <Paragraph
                            type="secondary"
                            ellipsis={{ rows: 1 }}
                            style={{ margin: '4px 0 0 0', fontSize: 13 }}
                          >
                            {bank.description}
                          </Paragraph>
                        )}
                      </div>
                    </div>

                    {/* Actions */}
                    <Space size="small" onClick={(e) => e.stopPropagation()}>
                      <Tooltip title={t('editBankInfo')}>
                        <Button
                          aria-label={t('editBankInfo')}
                          size="small"
                          icon={<PencilIcon />}
                          onClick={(e) => handleOpenEditBank(bank, e)}
                          style={{ borderRadius: 4 }}
                        />
                      </Tooltip>

                      <Popconfirm
                        title={t('deleteBankTitle')}
                        description={t('deleteBankDesc')}
                        onConfirm={(e) => void handleDeleteBank(bank.id, e)}
                        okText={t('common:actions.delete')}
                        cancelText={t('common:actions.cancel')}
                        okButtonProps={{ danger: true }}
                      >
                        <Tooltip title={t('deleteBank')}>
                          <Button
                            aria-label={t('deleteBank')}
                            size="small"
                            danger
                            icon={<Trash2Icon />}
                            style={{ borderRadius: 4 }}
                          />
                        </Tooltip>
                      </Popconfirm>
                    </Space>
                  </div>
                ))}
              </div>
            )}
          </div>
        ) : (
          /* ========================================================= */
          /* VIEW 2: BANK DETAILS & QUESTIONS LIST */
          /* ========================================================= */
          <div>
            {/* Header Navigation Back */}
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                paddingBottom: 16,
                marginBottom: 20,
                borderBottom: `1px solid ${token.colorBorder}`,
              }}
            >
              <Button
                icon={<ArrowLeftIcon />}
                onClick={() => setSelectedBank(null)}
                style={{ borderRadius: 4, fontWeight: 600 }}
              >
                {t('backToBanks')}
              </Button>

              <Text strong style={{ fontSize: 16 }}>
                {t('bankHeading', {
                  title: selectedBank.title,
                  count: selectedBank.bank_questions?.length || 0,
                })}
              </Text>
            </div>

            {loadingDetail ? (
              <div style={{ textAlign: 'center', padding: '60px 0' }}>
                <Spin size="large" />
              </div>
            ) : !selectedBank.bank_questions || selectedBank.bank_questions.length === 0 ? (
              <EmptyState icon={<CircleHelpIcon />}
                description={t('noQuestions')}
                style={{ margin: '60px 0' }}
              >
                <Button
                  type="primary"
                  icon={<FilePlusIcon />}
                  onClick={handleOpenCreateQuestion}
                  style={{
                    borderRadius: 4,
                    fontWeight: 700,
                    backgroundColor: token.colorPrimary,
                    color: 'var(--c-ink-fixed)',
                    borderColor: 'var(--c-ink-fixed)',
                  }}
                >
                  {t('createFirstQuestion')}
                </Button>
              </EmptyState>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                {selectedBank.bank_questions.map((q, idx) => (
                  <Card
                    key={q.id}
                    size="small"
                    style={{
                      border: `1px solid ${token.colorBorder}`,
                      borderRadius: 8,
                      backgroundColor: token.colorBgContainer,
                      boxShadow: '1px 1px 0px 0px var(--c-shadow)',
                    }}
                    title={
                      <div
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          width: '100%',
                        }}
                      >
                        <Space size="small">
                          <Text strong style={{ fontSize: 13 }}>
                            {t('questionNumber', { number: idx + 1 })}
                          </Text>
                          <Tag
                            style={{
                              borderRadius: 9999,
                              fontWeight: 700,
                              fontSize: 10,
                              textTransform: 'uppercase',
                              backgroundColor:
                                q.question_type === 'single_choice' ? 'var(--c-info-bg)' : 'var(--c-purple-bg)',
                              color:
                                q.question_type === 'single_choice' ? 'var(--c-info-text)' : 'var(--c-purple-text)',
                              border: 'none',
                            }}
                          >
                            {q.question_type === 'single_choice' ? t('typeTagSingle') : t('typeTagMultiple')}
                          </Tag>
                          <Tag
                            color={
                              q.difficulty === 'easy'
                                ? 'success'
                                : q.difficulty === 'hard'
                                  ? 'error'
                                  : 'warning'
                            }
                            style={{ borderRadius: 9999, fontWeight: 700, fontSize: 10 }}
                          >
                            {t(`difficulty.${q.difficulty}`, { defaultValue: q.difficulty })}
                          </Tag>
                          <Tag style={{ borderRadius: 9999, fontSize: 10 }}>{t('points', { points: q.points })}</Tag>
                        </Space>

                        <Space size="small">
                          <Button
                            size="small"
                            aria-label={t('common:actions.edit')}
                            icon={<PencilIcon />}
                            onClick={() => handleOpenEditQuestion(q)}
                            style={{ borderRadius: 4 }}
                          />
                          <Popconfirm
                            title={t('deleteQuestionTitle')}
                            description={t('deleteQuestionDesc')}
                            onConfirm={() => void handleDeleteQuestion(q.id)}
                            okText={t('common:actions.delete')}
                            cancelText={t('common:actions.cancel')}
                            okButtonProps={{ danger: true }}
                          >
                            <Button
                              size="small"
                              danger
                              aria-label={t('common:actions.delete')}
                              icon={<Trash2Icon />}
                              style={{ borderRadius: 4 }}
                            />
                          </Popconfirm>
                        </Space>
                      </div>
                    }
                  >
                    <Paragraph style={{ fontSize: 15, fontWeight: 600, marginBottom: 14 }}>
                      {q.content}
                    </Paragraph>

                    {/* Options summary */}
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                      {q.bank_question_options.map((opt) => (
                        <div
                          key={opt.id}
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                            padding: '6px 12px',
                            borderRadius: 4,
                            backgroundColor: opt.is_correct ? 'var(--c-success-bg)' : token.colorBgLayout,
                            border: `1px solid ${opt.is_correct ? 'var(--c-success-border)' : token.colorBorderSecondary}`,
                          }}
                        >
                          <Text style={{ fontSize: 13, color: token.colorText }}>
                            {opt.content}
                          </Text>
                          {opt.is_correct && (
                            <Tag
                              icon={<CircleCheckIcon />}
                              color="success"
                              style={{ borderRadius: 4, fontSize: 11 }}
                            >
                              {t('correct')}
                            </Tag>
                          )}
                        </div>
                      ))}
                    </div>
                  </Card>
                ))}
              </div>
            )}
          </div>
        )}
      </Drawer>

      {/* ========================================================= */}
      {/* MODAL 1: CREATE / EDIT QUESTION BANK */}
      {/* ========================================================= */}
      <Modal
        title={bankToEdit ? t('editBankTitle') : t('createBankTitle')}
        open={bankModalOpen}
        onCancel={() => setBankModalOpen(false)}
        onOk={() => void handleSaveBank()}
        confirmLoading={savingBank}
        okText={t('saveBank')}
        cancelText={t('common:actions.cancel')}
        okButtonProps={{
          style: {
            backgroundColor: token.colorPrimary,
            color: 'var(--c-ink-fixed)',
            borderColor: 'var(--c-ink-fixed)',
            fontWeight: 700,
          },
        }}
        destroyOnClose
      >
        <Form form={bankForm} layout="vertical" style={{ marginTop: 16 }}>
          <Form.Item
            name="title"
            label={<Text strong>{t('bankTitle')}</Text>}
            rules={[{ required: true, message: t('bankTitleRequired') }]}
          >
            <Input placeholder={t('bankTitlePlaceholder')} style={{ borderRadius: 4 }} />
          </Form.Item>

          <Form.Item name="description" label={<Text strong>{t('description')}</Text>}>
            <Input.TextArea
              rows={3}
              placeholder={t('descriptionPlaceholder')}
              style={{ borderRadius: 4 }}
            />
          </Form.Item>
        </Form>
      </Modal>

      {/* ========================================================= */}
      {/* MODAL 2: CREATE / EDIT QUESTION & OPTIONS */}
      {/* ========================================================= */}
      <Modal
        title={questionToEdit ? t('editQuestionTitle') : t('addQuestionTitle')}
        open={questionModalOpen}
        onCancel={() => setQuestionModalOpen(false)}
        onOk={() => void handleSaveQuestion()}
        confirmLoading={savingQuestion}
        width={720}
        okText={t('saveQuestion')}
        cancelText={t('common:actions.cancel')}
        okButtonProps={{
          style: {
            backgroundColor: token.colorPrimary,
            color: 'var(--c-ink-fixed)',
            borderColor: 'var(--c-ink-fixed)',
            fontWeight: 700,
          },
        }}
        destroyOnClose
      >
        <Form form={questionForm} layout="vertical" style={{ marginTop: 16 }}>
          <Form.Item
            name="content"
            label={<Text strong>{t('questionContent')}</Text>}
            rules={[{ required: true, message: t('questionContentRequired') }]}
          >
            <Input.TextArea
              rows={3}
              placeholder={t('questionContentPlaceholder')}
              style={{ borderRadius: 4 }}
            />
          </Form.Item>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 12 }}>
            <Form.Item
              name="question_type"
              label={<Text strong>{t('questionType')}</Text>}
              rules={[{ required: true }]}
            >
              <Select
                onChange={(val: QuestionType) => setSelectedQuestionType(val)}
                style={{ borderRadius: 4 }}
              >
                <Option value="single_choice">{t('typeOptionSingle')}</Option>
                <Option value="multiple_choice">{t('typeOptionMultiple')}</Option>
              </Select>
            </Form.Item>

            <Form.Item name="difficulty" label={<Text strong>{t('difficultyLabel')}</Text>}>
              <Select style={{ borderRadius: 4 }}>
                <Option value="easy">{t('difficulty.easy')}</Option>
                <Option value="medium">{t('difficulty.medium')}</Option>
                <Option value="hard">{t('difficulty.hard')}</Option>
              </Select>
            </Form.Item>

            <Form.Item name="points" label={<Text strong>{t('pointsLabel')}</Text>}>
              <InputNumber min={1} max={100} style={{ width: '100%', borderRadius: 4 }} />
            </Form.Item>

            <Form.Item name="topic" label={<Text strong>{t('topicTag')}</Text>}>
              <Input placeholder="General" style={{ borderRadius: 4 }} />
            </Form.Item>
          </div>

          <Title level={5} style={{ marginTop: 12, marginBottom: 8, fontSize: 14 }}>
            {t('optionsTitle', {
              hint:
                selectedQuestionType === 'single_choice'
                  ? t('optionsHintSingle')
                  : t('optionsHintMultiple'),
            })}
          </Title>

          <Form.List name="options">
            {(fields, { add, remove }) => (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                {fields.map(({ key, name, ...restField }, idx) => (
                  <div
                    key={key}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 12,
                      padding: '8px 12px',
                      backgroundColor: token.colorBgLayout,
                      borderRadius: 6,
                      border: `1px solid ${token.colorBorderSecondary}`,
                    }}
                  >
                    {/* Radio or Checkbox for correct answer */}
                    <Form.Item
                      {...restField}
                      name={[name, 'is_correct']}
                      valuePropName="checked"
                      noStyle
                    >
                      {selectedQuestionType === 'single_choice' ? (
                        <Radio
                          checked={questionForm.getFieldValue(['options', name, 'is_correct'])}
                          onChange={() => {
                            // Uncheck all other options
                            const currentOpts = questionForm.getFieldValue('options') || [];
                            const updated = currentOpts.map(
                              (opt: { content: string; is_correct: boolean }, i: number) => ({
                                ...opt,
                                is_correct: i === name,
                              })
                            );
                            questionForm.setFieldsValue({ options: updated });
                          }}
                        />
                      ) : (
                        <Checkbox />
                      )}
                    </Form.Item>

                    <Text strong style={{ fontSize: 13, width: 24 }}>
                      {String.fromCharCode(65 + idx)}.
                    </Text>

                    <Form.Item
                      {...restField}
                      name={[name, 'content']}
                      rules={[{ required: true, message: t('optionRequired') }]}
                      style={{ flex: 1, marginBottom: 0 }}
                    >
                      <Input placeholder={t('optionPlaceholder', { number: idx + 1 })} style={{ borderRadius: 4 }} />
                    </Form.Item>

                    {fields.length > 2 && (
                      <Button
                        type="text"
                        danger
                        aria-label={t('common:actions.delete')}
                        icon={<Trash2Icon />}
                        onClick={() => remove(name)}
                        size="small"
                      />
                    )}
                  </div>
                ))}

                {fields.length < 8 && (
                  <Button
                    type="dashed"
                    onClick={() => add({ content: '', is_correct: false })}
                    icon={<PlusIcon />}
                    style={{ borderRadius: 4 }}
                  >
                    {t('addOption')}
                  </Button>
                )}
              </div>
            )}
          </Form.List>
        </Form>
      </Modal>
    </>
  );
};

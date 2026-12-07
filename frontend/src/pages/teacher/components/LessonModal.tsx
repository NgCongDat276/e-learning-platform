import React, { useState, useEffect } from 'react';
import {
  Modal,
  Form,
  Input,
  InputNumber,
  Radio,
  Button,
  Space,
  Typography,
  Progress,
  Upload,
  Alert,
  Tag,
  App,
  theme,
  Row,
  Col,
} from 'antd';
import {
  PlayCircleOutlined,
  FileTextOutlined,
  QuestionCircleOutlined,
  UploadOutlined,
  CheckCircleFilled,
  SaveOutlined,
  LinkOutlined,
  ClockCircleOutlined,
} from '@ant-design/icons';
import { isAxiosError } from 'axios';
import { Trans, useTranslation } from 'react-i18next';
import { createLessonApi, updateLessonApi } from '../../../api/lesson.api';
import { getPresignedUrlApi, uploadFileToR2Api } from '../../../api/upload.api';
import type { Lesson, LessonType } from '../../../types/lesson.types';

const { Text, Paragraph } = Typography;
const { TextArea } = Input;

interface LessonModalProps {
  open: boolean;
  onClose: () => void;
  onSuccess: () => void;
  chapterId: string;
  chapterTitle?: string;
  lessonToEdit?: Lesson | null;
}

interface LessonFormValues {
  title: string;
  lesson_type: LessonType;
  content_url?: string;
  lesson_content?: string;
  duration_minutes?: number;
}

export const LessonModal: React.FC<LessonModalProps> = ({
  open,
  onClose,
  onSuccess,
  chapterId,
  chapterTitle,
  lessonToEdit,
}) => {
  const { t } = useTranslation('courseBuilder');
  const { token } = theme.useToken();
  const { message } = App.useApp();
  const [form] = Form.useForm<LessonFormValues>();

  const [submitting, setSubmitting] = useState<boolean>(false);
  const watchedType = Form.useWatch('lesson_type', form);
  const contentUrl = Form.useWatch('content_url', form);
  const selectedType: LessonType = (watchedType as LessonType) || lessonToEdit?.lesson_type || 'video';

  // Cloudflare R2 Upload states
  const [uploading, setUploading] = useState<boolean>(false);
  const [uploadProgress, setUploadProgress] = useState<number>(0);
  const [uploadedFileName, setUploadedFileName] = useState<string>('');
  const [detectedVideoSeconds, setDetectedVideoSeconds] = useState<number | null>(null);

  const isEditing = !!lessonToEdit;

  // Tự động phát hiện thời lượng video từ URL khi dán link
  const extractDurationFromUrl = (url: string) => {
    if (!url || !url.trim() || !url.startsWith('http')) return;
    try {
      const video = document.createElement('video');
      video.preload = 'metadata';
      video.src = url.trim();
      video.onloadedmetadata = () => {
        const secs = Math.round(video.duration);
        if (secs > 0) {
          setDetectedVideoSeconds(secs);
        }
      };
    } catch {
      // Bỏ qua nếu URL không thể preload metadata
    }
  };

  useEffect(() => {
    if (selectedType === 'video' && contentUrl) {
      extractDurationFromUrl(contentUrl);
    }
  }, [contentUrl, selectedType]);

  useEffect(() => {
    if (open) {
      if (lessonToEdit) {
        setDetectedVideoSeconds(lessonToEdit.duration_seconds || null);
        form.setFieldsValue({
          title: lessonToEdit.title,
          lesson_type: lessonToEdit.lesson_type,
          content_url: lessonToEdit.content_url || '',
          lesson_content: lessonToEdit.lesson_content || '',
          duration_minutes: lessonToEdit.duration_seconds
            ? Math.ceil(lessonToEdit.duration_seconds / 60)
            : 0,
        });
        if (lessonToEdit.content_url && lessonToEdit.lesson_type === 'video') {
          extractDurationFromUrl(lessonToEdit.content_url);
        }
      } else {
        setDetectedVideoSeconds(null);
        form.resetFields();
        form.setFieldsValue({
          lesson_type: 'video',
          duration_minutes: 0,
        });
      }
    }
  }, [open, lessonToEdit, form]);

  const handleClose = () => {
    setUploadedFileName('');
    setUploadProgress(0);
    setDetectedVideoSeconds(null);
    onClose();
  };

  // Xử lý upload file thẳng lên Cloudflare R2 qua Presigned URL
  const handleUploadR2 = async (file: File) => {
    console.group('🚀 [Cloudflare R2 Upload Flow]');
    console.log('1. [File Selected]:', {
      name: file.name,
      size: `${(file.size / 1024 / 1024).toFixed(2)} MB (${file.size} bytes)`,
      type: file.type,
      lastModified: file.lastModified,
    });

    setUploading(true);
    setUploadProgress(0);
    setUploadedFileName(file.name);

    try {
      const isVideo = file.type.startsWith('video/');
      const isPdf = file.type === 'application/pdf';
      const folder = isVideo ? 'lessons/videos' : isPdf ? 'lessons/documents' : 'lessons/videos';
      const mimeType = file.type || (isPdf ? 'application/pdf' : isVideo ? 'video/mp4' : 'application/octet-stream');

      console.log('2. [Requesting Presigned URL from Backend]:', {
        folder,
        fileName: file.name,
        contentType: mimeType,
        fileSize: file.size,
      });

      // 1. Lấy Presigned URL từ backend
      const presignedRes = await getPresignedUrlApi({
        fileName: file.name,
        contentType: mimeType,
        folder,
        fileSize: file.size,
      });

      console.log('3. [Presigned URL Result from Server]:', presignedRes);

      if (!presignedRes.success || !presignedRes.data) {
        throw new Error(t('lessonModal.presignedFailed'));
      }

      const { uploadUrl, fileUrl } = presignedRes.data;
      console.log('4. [Starting Direct PUT Upload to Cloudflare R2]:', {
        uploadUrl,
        fileUrl,
      });

      // 2. Upload trực tiếp file lên Cloudflare R2
      await uploadFileToR2Api(uploadUrl, file, (percent) => {
        console.log(`[Upload Progress]: ${percent}%`);
        setUploadProgress(percent);
      });

      console.log('5. [Upload Successful!]: Final file URL =', fileUrl);
      console.groupEnd();

      // 3. Cập nhật URL vào form
      form.setFieldsValue({ content_url: fileUrl });
      message.success(t('lessonModal.uploadSuccess', { name: file.name }));

      // 4. Nếu là video, tự động phát hiện độ dài (duration)
      if (isVideo) {
        const videoElement = document.createElement('video');
        videoElement.preload = 'metadata';
        videoElement.src = URL.createObjectURL(file);
        videoElement.onloadedmetadata = () => {
          URL.revokeObjectURL(videoElement.src);
          const durationSeconds = Math.round(videoElement.duration);
          if (durationSeconds > 0) {
            setDetectedVideoSeconds(durationSeconds);
            form.setFieldsValue({
              duration_minutes: Math.ceil(durationSeconds / 60),
            });
          }
        };
      }
    } catch (error: unknown) {
      console.error('❌ [Upload Error Occurred]:', error);

      if (isAxiosError(error)) {
        console.error('Axios Error Details:', {
          message: error.message,
          code: error.code,
          configUrl: error.config?.url,
          configMethod: error.config?.method,
          headers: error.config?.headers,
          status: error.response?.status,
          responseData: error.response?.data,
        });
      }
      console.groupEnd();

      if (isAxiosError(error) && error.response?.data?.message) {
        message.error(error.response.data.message);
      } else if (
        isAxiosError(error) &&
        (error.code === 'ERR_NETWORK' || error.message === 'Network Error')
      ) {
        message.error(t('lessonModal.networkError'));
      } else if (error instanceof Error) {
        message.error(error.message);
      } else {
        message.error(t('lessonModal.uploadFailed'));
      }
      setUploadedFileName('');
    } finally {
      setUploading(false);
    }
  };

  const handleSubmit = async () => {
    try {
      const values = await form.validateFields();
      setSubmitting(true);

      let durationSeconds = 0;
      if (values.lesson_type === 'video') {
        durationSeconds =
          detectedVideoSeconds ||
          (values.duration_minutes ? Math.round(values.duration_minutes * 60) : 0);
      } else if (values.lesson_type === 'text') {
        durationSeconds = values.duration_minutes
          ? Math.round(values.duration_minutes * 60)
          : 0;
      }

      const payload = {
        title: values.title.trim(),
        lesson_type: values.lesson_type,
        content_url: values.content_url?.trim() || null,
        lesson_content: values.lesson_content?.trim() || null,
        duration_seconds: durationSeconds,
      };

      if (isEditing && lessonToEdit) {
        const res = await updateLessonApi(lessonToEdit.id, payload);
        if (res.success) {
          message.success(t('lessonModal.updateSuccess'));
          onSuccess();
          handleClose();
        }
      } else {
        const res = await createLessonApi({
          chapter_id: chapterId,
          ...payload,
        });
        if (res.success) {
          message.success(t('lessonModal.createSuccess'));
          onSuccess();
          handleClose();
        }
      }
    } catch (error: unknown) {
      if (isAxiosError(error) && error.response?.data?.message) {
        message.error(error.response.data.message);
      } else if (error instanceof Error && error.message.includes('validate')) {
        // Form validation error caught by AntD
      } else {
        message.error(isEditing ? t('lessonModal.updateFailed') : t('lessonModal.createFailed'));
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      open={open}
      title={
        <Space align="center" size="small">
          <PlayCircleOutlined style={{ color: token.colorText, fontSize: 18 }} />
          <Text strong style={{ fontSize: 18 }}>
            {isEditing ? t('lessonModal.editTitle') : t('lessonModal.addTitle')}
          </Text>
        </Space>
      }
      onCancel={handleClose}
      destroyOnClose
      width={680}
      footer={[
        <Button key="cancel" onClick={handleClose} style={{ borderRadius: 4 }}>
          {t('common:actions.cancel')}
        </Button>,
        <Button
          key="submit"
          type="primary"
          icon={<SaveOutlined />}
          loading={submitting || uploading}
          onClick={handleSubmit}
          style={{
            backgroundColor: token.colorPrimary,
            color: token.colorText,
            border: `1px solid ${token.colorText}`,
            borderRadius: 4,
            fontWeight: 600,
            boxShadow: '1px 1px 0px 0px var(--c-shadow)',
          }}
        >
          {isEditing ? t('lessonModal.saveChanges') : t('lessonModal.createLesson')}
        </Button>,
      ]}
    >
      <Paragraph type="secondary" style={{ fontSize: 13, marginBottom: 18 }}>
        {chapterTitle ? (
          <Trans
            i18nKey="lessonModal.belongsTo"
            ns="courseBuilder"
            values={{ title: chapterTitle }}
            components={{ b: <Text strong /> }}
          />
        ) : (
          t('lessonModal.configureHint')
        )}
      </Paragraph>

      <Form form={form} layout="vertical" initialValues={{ lesson_type: 'video', duration_minutes: 10 }}>
        {/* Title */}
        <Form.Item
          label={<Text strong>{t('lessonModal.lessonTitle')}</Text>}
          name="title"
          rules={[
            { required: true, message: t('lessonModal.titleRequired') },
            { min: 3, message: t('lessonModal.titleMin') },
            { max: 255, message: t('lessonModal.titleMax') },
          ]}
        >
          <Input placeholder={t('lessonModal.titlePlaceholder')} style={{ borderRadius: 4 }} />
        </Form.Item>

        {/* Lesson Type */}
        <Form.Item label={<Text strong>{t('lessonModal.format')}</Text>} name="lesson_type">
          <Radio.Group
            style={{ width: '100%', display: 'flex', gap: 12 }}
          >
            <Radio.Button
              value="video"
              style={{
                flex: 1,
                textAlign: 'center',
                height: 42,
                lineHeight: '40px',
                borderRadius: 4,
                fontWeight: 600,
              }}
            >
              <PlayCircleOutlined style={{ marginRight: 6 }} /> {t('lessonModal.formatVideo')}
            </Radio.Button>
            <Radio.Button
              value="text"
              style={{
                flex: 1,
                textAlign: 'center',
                height: 42,
                lineHeight: '40px',
                borderRadius: 4,
                fontWeight: 600,
              }}
            >
              <FileTextOutlined style={{ marginRight: 6 }} /> {t('lessonModal.formatText')}
            </Radio.Button>
            <Radio.Button
              value="quiz"
              style={{
                flex: 1,
                textAlign: 'center',
                height: 42,
                lineHeight: '40px',
                borderRadius: 4,
                fontWeight: 600,
              }}
            >
              <QuestionCircleOutlined style={{ marginRight: 6 }} /> {t('lessonModal.formatQuiz')}
            </Radio.Button>
          </Radio.Group>
        </Form.Item>

        {/* Type 1: Video Lecture */}
        {selectedType === 'video' && (
          <div
            style={{
              padding: 16,
              borderRadius: 6,
              backgroundColor: token.colorBgLayout,
              border: `1px solid ${token.colorBorder}`,
              marginBottom: 20,
            }}
          >
            <Text strong style={{ fontSize: 14, display: 'block', marginBottom: 8 }}>
              {t('lessonModal.videoMedia')}
            </Text>
            <Paragraph type="secondary" style={{ fontSize: 12, marginBottom: 12 }}>
              {t('lessonModal.videoHint')}
            </Paragraph>

            <Upload
              showUploadList={false}
              beforeUpload={(file) => {
                void handleUploadR2(file);
                return false;
              }}
              accept="video/mp4,video/webm,video/quicktime,.mp4,.webm,.mov"
            >
              <Button
                icon={<UploadOutlined />}
                loading={uploading}
                style={{
                  borderRadius: 4,
                  fontWeight: 600,
                  backgroundColor: token.colorBgContainer,
                }}
              >
                {uploading ? t('lessonModal.uploadingR2') : t('lessonModal.selectVideo')}
              </Button>
            </Upload>

            {uploading && (
              <div style={{ marginTop: 12 }}>
                <Progress percent={uploadProgress} strokeColor={token.colorPrimary} />
                <Text type="secondary" style={{ fontSize: 12 }}>
                  {t('lessonModal.uploadingFile', { name: uploadedFileName, percent: uploadProgress })}
                </Text>
              </div>
            )}

            {!!(uploadedFileName || contentUrl) && !uploading && (
              <div style={{ marginTop: 10, display: 'flex', alignItems: 'center', gap: 6 }}>
                <CheckCircleFilled style={{ color: '#059669' }} />
                <Text style={{ fontSize: 12 }}>
                  {uploadedFileName
                    ? t('lessonModal.ready', { name: uploadedFileName })
                    : t('lessonModal.mediaLinked')}
                </Text>
              </div>
            )}

            <Form.Item
              label={<Text strong style={{ marginTop: 12, display: 'block' }}>{t('lessonModal.videoUrl')}</Text>}
              name="content_url"
              tooltip={t('lessonModal.videoUrlTooltip')}
              style={{ marginTop: 12, marginBottom: 8 }}
            >
              <Input
                prefix={<LinkOutlined style={{ color: token.colorTextSecondary }} />}
                placeholder="https://pub-xxxxxx.r2.dev/lessons/videos/lesson.mp4"
                style={{ borderRadius: 4 }}
                allowClear
              />
            </Form.Item>

            {/* Tự động hiển thị thời lượng video */}
            <div
              style={{
                marginTop: 10,
                padding: '10px 14px',
                borderRadius: 6,
                backgroundColor: detectedVideoSeconds ? 'var(--c-success-bg)' : 'var(--c-surface-alt)',
                border: detectedVideoSeconds ? '1px solid var(--c-success-border)' : '1px solid var(--c-border)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
              }}
            >
              <Space size={8}>
                {detectedVideoSeconds ? (
                  <CheckCircleFilled style={{ color: '#16a34a' }} />
                ) : (
                  <ClockCircleOutlined style={{ color: token.colorTextSecondary }} />
                )}
                <Text
                  style={{
                    fontSize: 12,
                    fontWeight: detectedVideoSeconds ? 600 : 400,
                    color: detectedVideoSeconds ? 'var(--c-success-text)' : token.colorTextSecondary,
                  }}
                >
                  {detectedVideoSeconds
                    ? t('lessonModal.durationDetected', {
                        minutes: Math.floor(detectedVideoSeconds / 60),
                        seconds: detectedVideoSeconds % 60,
                      })
                    : t('lessonModal.durationAuto')}
                </Text>
              </Space>
              {detectedVideoSeconds ? (
                <Tag color="success" style={{ borderRadius: 9999, fontWeight: 700, margin: 0 }}>
                  {detectedVideoSeconds}s
                </Tag>
              ) : null}
            </div>
          </div>
        )}

        {/* Type 2: Reading / Text */}
        {selectedType === 'text' && (
          <div
            style={{
              padding: 16,
              borderRadius: 6,
              backgroundColor: token.colorBgLayout,
              border: `1px solid ${token.colorBorder}`,
              marginBottom: 20,
            }}
          >
            <Form.Item
              label={<Text strong>{t('lessonModal.readingContent')}</Text>}
              name="lesson_content"
            >
              <TextArea
                rows={6}
                placeholder={t('lessonModal.readingPlaceholder')}
                style={{ borderRadius: 4 }}
              />
            </Form.Item>

            <Row gutter={16} style={{ marginBottom: 12 }}>
              <Col span={12}>
                <Form.Item
                  label={<Text strong>{t('lessonModal.readingTime')}</Text>}
                  name="duration_minutes"
                  style={{ marginBottom: 0 }}
                >
                  <InputNumber
                    min={0}
                    step={1}
                    prefix={<ClockCircleOutlined style={{ color: token.colorTextSecondary }} />}
                    style={{ width: '100%', borderRadius: 4 }}
                    placeholder={t('lessonModal.readingTimePlaceholder')}
                  />
                </Form.Item>
              </Col>
            </Row>

            <Text strong style={{ fontSize: 13, display: 'block', marginBottom: 6 }}>
              {t('lessonModal.pdfAttachment')}
            </Text>
            <Upload
              showUploadList={false}
              beforeUpload={(file) => {
                void handleUploadR2(file);
                return false;
              }}
              accept="application/pdf,.pdf"
            >
              <Button
                icon={<UploadOutlined />}
                loading={uploading}
                size="small"
                style={{ borderRadius: 4 }}
              >
                {t('lessonModal.uploadPdf')}
              </Button>
            </Upload>

            {uploading && (
              <div style={{ marginTop: 8 }}>
                <Progress percent={uploadProgress} strokeColor={token.colorPrimary} size="small" />
              </div>
            )}

            <Form.Item
              label={<Text strong style={{ marginTop: 10, display: 'block' }}>{t('lessonModal.documentUrl')}</Text>}
              name="content_url"
              style={{ marginTop: 10, marginBottom: 0 }}
            >
              <Input
                prefix={<LinkOutlined style={{ color: token.colorTextSecondary }} />}
                placeholder="https://pub-xxxxxx.r2.dev/lessons/documents/slide.pdf"
                style={{ borderRadius: 4 }}
                allowClear
              />
            </Form.Item>
          </div>
        )}

        {/* Type 3: Quiz Assessment */}
        {selectedType === 'quiz' && (
          <Alert
            type="info"
            showIcon
            icon={<QuestionCircleOutlined />}
            message={t('lessonModal.quizLinkedTitle')}
            description={t('lessonModal.quizLinkedDesc')}
            style={{ marginBottom: 20, borderRadius: 6 }}
          />
        )}
      </Form>
    </Modal>
  );
};

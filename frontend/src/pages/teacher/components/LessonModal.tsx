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
        throw new Error('Không thể lấy URL tải lên từ máy chủ');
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
      message.success(`Đã tải tệp "${file.name}" lên Cloudflare R2 thành công!`);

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
        message.error(
          'Lỗi mạng: Trình duyệt bị chặn khi tải file lên Cloudflare R2. Nguyên nhân thường do Bucket R2 chưa cấu hình CORS hoặc R2 Token bị từ chối (Xem F12 Console).'
        );
      } else if (error instanceof Error) {
        message.error(error.message);
      } else {
        message.error('Không thể tải tệp lên Cloudflare R2');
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
          message.success('Cập nhật bài học thành công');
          onSuccess();
          handleClose();
        }
      } else {
        const res = await createLessonApi({
          chapter_id: chapterId,
          ...payload,
        });
        if (res.success) {
          message.success('Tạo bài học thành công');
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
        message.error(isEditing ? 'Không thể cập nhật bài học' : 'Không thể tạo bài học');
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
            {isEditing ? 'Chỉnh sửa bài học' : `Thêm bài học vào chương`}
          </Text>
        </Space>
      }
      onCancel={handleClose}
      destroyOnClose
      width={680}
      footer={[
        <Button key="cancel" onClick={handleClose} style={{ borderRadius: 4 }}>
          Hủy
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
            boxShadow: '1px 1px 0px 0px #262626',
          }}
        >
          {isEditing ? 'Lưu thay đổi' : 'Tạo bài học'}
        </Button>,
      ]}
    >
      <Paragraph type="secondary" style={{ fontSize: 13, marginBottom: 18 }}>
        {chapterTitle ? (
          <>
            Thuộc chương: <Text strong>{chapterTitle}</Text>
          </>
        ) : (
          'Cấu hình loại bài học, tài nguyên đa phương tiện trên Cloudflare R2 và nội dung.'
        )}
      </Paragraph>

      <Form form={form} layout="vertical" initialValues={{ lesson_type: 'video', duration_minutes: 10 }}>
        {/* Title */}
        <Form.Item
          label={<Text strong>Tên bài học</Text>}
          name="title"
          rules={[
            { required: true, message: 'Vui lòng nhập tên bài học' },
            { min: 3, message: 'Tên bài học phải có ít nhất 3 ký tự' },
            { max: 255, message: 'Tên bài học không được vượt quá 255 ký tự' },
          ]}
        >
          <Input placeholder="VD: Cài đặt Prisma ORM & lược đồ cơ sở dữ liệu" style={{ borderRadius: 4 }} />
        </Form.Item>

        {/* Lesson Type */}
        <Form.Item label={<Text strong>Định dạng bài học</Text>} name="lesson_type">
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
              <PlayCircleOutlined style={{ marginRight: 6 }} /> Bài giảng video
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
              <FileTextOutlined style={{ marginRight: 6 }} /> Bài đọc / PDF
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
              <QuestionCircleOutlined style={{ marginRight: 6 }} /> Bài kiểm tra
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
              Video bài giảng (tải lên trực tiếp Cloudflare R2)
            </Text>
            <Paragraph type="secondary" style={{ fontSize: 12, marginBottom: 12 }}>
              Tải tệp video (.mp4, .webm, .mov) trực tiếp lên bucket Cloudflare R2.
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
                {uploading ? 'Đang tải lên R2...' : 'Chọn tệp video để tải lên'}
              </Button>
            </Upload>

            {uploading && (
              <div style={{ marginTop: 12 }}>
                <Progress percent={uploadProgress} strokeColor={token.colorPrimary} />
                <Text type="secondary" style={{ fontSize: 12 }}>
                  Đang tải lên {uploadedFileName} ({uploadProgress}%)
                </Text>
              </div>
            )}

            {!!(uploadedFileName || contentUrl) && !uploading && (
              <div style={{ marginTop: 10, display: 'flex', alignItems: 'center', gap: 6 }}>
                <CheckCircleFilled style={{ color: '#059669' }} />
                <Text style={{ fontSize: 12 }}>
                  {uploadedFileName ? `Sẵn sàng: ${uploadedFileName}` : 'Đã liên kết tệp đa phương tiện'}
                </Text>
              </div>
            )}

            <Form.Item
              label={<Text strong style={{ marginTop: 12, display: 'block' }}>URL nội dung video</Text>}
              name="content_url"
              tooltip="URL trực tiếp đến tệp video trên Cloudflare R2 hoặc nguồn video bên ngoài."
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
                backgroundColor: detectedVideoSeconds ? '#f0fdf4' : '#f8fafc',
                border: detectedVideoSeconds ? '1px solid #bbf7d0' : '1px solid #e2e8f0',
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
                    color: detectedVideoSeconds ? '#166534' : token.colorTextSecondary,
                  }}
                >
                  {detectedVideoSeconds
                    ? `Thời lượng: ${Math.floor(detectedVideoSeconds / 60)} phút ${
                        detectedVideoSeconds % 60
                      } giây (tự động nhận diện từ video)`
                    : 'Thời lượng được tự động nhận diện từ tệp video hoặc URL.'}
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
              label={<Text strong>Nội dung bài đọc (Markdown / văn bản)</Text>}
              name="lesson_content"
            >
              <TextArea
                rows={6}
                placeholder="Viết ghi chú bài học, hướng dẫn kiến trúc hoặc giải thích mã nguồn..."
                style={{ borderRadius: 4 }}
              />
            </Form.Item>

            <Row gutter={16} style={{ marginBottom: 12 }}>
              <Col span={12}>
                <Form.Item
                  label={<Text strong>Thời gian đọc ước tính (phút)</Text>}
                  name="duration_minutes"
                  style={{ marginBottom: 0 }}
                >
                  <InputNumber
                    min={0}
                    step={1}
                    prefix={<ClockCircleOutlined style={{ color: token.colorTextSecondary }} />}
                    style={{ width: '100%', borderRadius: 4 }}
                    placeholder="VD: 5"
                  />
                </Form.Item>
              </Col>
            </Row>

            <Text strong style={{ fontSize: 13, display: 'block', marginBottom: 6 }}>
              Tệp PDF đính kèm (không bắt buộc, Cloudflare R2)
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
                Tải lên tài liệu PDF
              </Button>
            </Upload>

            {uploading && (
              <div style={{ marginTop: 8 }}>
                <Progress percent={uploadProgress} strokeColor={token.colorPrimary} size="small" />
              </div>
            )}

            <Form.Item
              label={<Text strong style={{ marginTop: 10, display: 'block' }}>URL tài liệu đính kèm</Text>}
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
            message="Đã liên kết bài kiểm tra"
            description="Bài học này là một bài kiểm tra đánh giá. Sau khi tạo, hãy nhấn vào biểu tượng cài đặt trên thẻ bài học trong Trình xây dựng nội dung để cấu hình quy tắc lấy câu hỏi, thời gian làm bài và điểm đạt."
            style={{ marginBottom: 20, borderRadius: 6 }}
          />
        )}
      </Form>
    </Modal>
  );
};

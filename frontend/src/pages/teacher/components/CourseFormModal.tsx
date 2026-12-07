import React, { useState, useEffect } from 'react';
import {
  Modal,
  Form,
  Input,
  InputNumber,
  Select,
  Button,
  Space,
  Typography,
  Image,
  App,
  theme,
  Row,
  Col,
} from 'antd';
import {
  BookOutlined,
  DollarOutlined,
  LinkOutlined,
  PictureOutlined,
  SaveOutlined,
} from '@ant-design/icons';
import { isAxiosError } from 'axios';
import { createCourseApi, updateCourseApi } from '../../../api/course.api';
import type {
  Course,
  CourseLevel,
  CreateCourseRequest,
  UpdateCourseRequest,
} from '../../../types/course.types';

const { Text, Paragraph } = Typography;
const { TextArea } = Input;
const { Option } = Select;

interface CourseFormValues {
  title: string;
  level: CourseLevel;
  price: number;
  thumbnail_url?: string;
  description?: string;
}

interface CourseFormModalProps {
  open: boolean;
  onClose: () => void;
  onSuccess: (course: Course) => void;
  courseToEdit?: Course | null;
}

export const CourseFormModal: React.FC<CourseFormModalProps> = ({
  open,
  onClose,
  onSuccess,
  courseToEdit,
}) => {
  const { token } = theme.useToken();
  const { message } = App.useApp();
  const [form] = Form.useForm<CourseFormValues>();
  const [submitting, setSubmitting] = useState<boolean>(false);
  const watchedThumbnail = Form.useWatch('thumbnail_url', form);
  const thumbnailPreview =
    watchedThumbnail !== undefined
      ? watchedThumbnail
      : courseToEdit?.thumbnail_url || '';

  const isEditing = !!courseToEdit;

  // Điền dữ liệu khi mở modal sửa hoặc reset khi tạo mới
  useEffect(() => {
    if (open) {
      if (courseToEdit) {
        form.setFieldsValue({
          title: courseToEdit.title,
          level: courseToEdit.level,
          price: Number(courseToEdit.price) || 0,
          thumbnail_url: courseToEdit.thumbnail_url || '',
          description: courseToEdit.description || '',
        });
      } else {
        form.resetFields();
      }
    }
  }, [open, courseToEdit, form]);

  const handleSubmit = async () => {
    try {
      const values = await form.validateFields();
      setSubmitting(true);

      if (isEditing && courseToEdit) {
        // Cập nhật khóa học
        const updatePayload: UpdateCourseRequest = {
          title: values.title.trim(),
          level: values.level,
          price: values.price,
          thumbnail_url: values.thumbnail_url?.trim() || null,
          description: values.description?.trim() || null,
        };

        const res = await updateCourseApi(courseToEdit.id, updatePayload);
        if (res.success && res.data) {
          message.success('Cập nhật khóa học thành công!');
          onSuccess(res.data);
          onClose();
        }
      } else {
        // Tạo khóa học mới
        const createPayload: CreateCourseRequest = {
          title: values.title.trim(),
          level: values.level,
          price: values.price,
          thumbnail_url: values.thumbnail_url?.trim() || null,
          description: values.description?.trim() || null,
        };

        const res = await createCourseApi(createPayload);
        if (res.success && res.data) {
          message.success('Tạo khóa học thành công (bản nháp)!');
          onSuccess(res.data);
          onClose();
        }
      }
    } catch (error) {
      if (isAxiosError(error) && error.response?.data?.message) {
        message.error(error.response.data.message);
      } else if (error instanceof Error && error.message.includes('validate')) {
        // Form validation error caught by AntD, no toast needed
      } else {
        message.error(isEditing ? 'Không thể cập nhật khóa học' : 'Không thể tạo khóa học');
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
          <BookOutlined style={{ color: token.colorText, fontSize: 18 }} />
          <Text strong style={{ fontSize: 18, letterSpacing: -0.3 }}>
            {isEditing ? 'Chỉnh sửa thông tin khóa học' : 'Tạo khóa học mới'}
          </Text>
        </Space>
      }
      onCancel={onClose}
      width={680}
      footer={[
        <Button key="cancel" onClick={onClose} style={{ borderRadius: 4 }}>
          Hủy
        </Button>,
        <Button
          key="submit"
          type="primary"
          icon={<SaveOutlined />}
          loading={submitting}
          onClick={handleSubmit}
          style={{
            backgroundColor: token.colorPrimary,
            color: token.colorText,
            border: `1px solid ${token.colorText}`,
            borderRadius: 4,
            fontWeight: 600,
            boxShadow: '1px 1px 0 0 #262626',
          }}
        >
          {isEditing ? 'Lưu thay đổi' : 'Tạo khóa học'}
        </Button>,
      ]}
      destroyOnClose
    >
      <Paragraph type="secondary" style={{ fontSize: 14, marginBottom: 20 }}>
        {isEditing
          ? 'Cập nhật thông tin khóa học. Đường dẫn (slug) của khóa học sẽ được cập nhật nếu bạn đổi tên.'
          : 'Nhập thông tin ban đầu cho khóa học mới. Khóa học sẽ được lưu dưới dạng bản nháp cho đến khi bạn xuất bản.'}
      </Paragraph>

      <Form form={form} layout="vertical" initialValues={{ level: 'beginner', price: 0 }}>
        {/* Title */}
        <Form.Item
          label={<Text strong>Tên khóa học</Text>}
          name="title"
          rules={[
            { required: true, message: 'Vui lòng nhập tên khóa học' },
            { min: 5, message: 'Tên khóa học phải có ít nhất 5 ký tự' },
            { max: 255, message: 'Tên khóa học không được vượt quá 255 ký tự' },
          ]}
          tooltip="Một tên ngắn gọn và hấp dẫn cho khóa học của bạn."
        >
          <Input
            placeholder="VD: Làm chủ kiến trúc Fullstack với React & Node.js"
            style={{ borderRadius: 4 }}
          />
        </Form.Item>

        {/* Level and Price */}
        <Row gutter={16}>
          <Col xs={24} sm={12}>
            <Form.Item
              label={<Text strong>Cấp độ khóa học</Text>}
              name="level"
              rules={[{ required: true, message: 'Vui lòng chọn cấp độ' }]}
            >
              <Select style={{ borderRadius: 4 }}>
                <Option value="beginner">Cơ bản</Option>
                <Option value="intermediate">Trung cấp</Option>
                <Option value="advanced">Nâng cao</Option>
              </Select>
            </Form.Item>
          </Col>

          <Col xs={24} sm={12}>
            <Form.Item
              label={<Text strong>Giá (VND)</Text>}
              name="price"
              rules={[
                { required: true, message: 'Vui lòng nhập giá' },
                {
                  type: 'number',
                  min: 0,
                  message: 'Giá phải lớn hơn hoặc bằng 0',
                },
              ]}
              tooltip="Đặt bằng 0 nếu là khóa học miễn phí."
            >
              <InputNumber<number>
                style={{ width: '100%', borderRadius: 4 }}
                prefix={<DollarOutlined style={{ color: token.colorTextSecondary }} />}
                formatter={(val) => `${val}`.replace(/\B(?=(\d{3})+(?!\d))/g, ',')}
                parser={(val) => Number(val?.replace(/\$\s?|(,*)/g, '') || 0)}
                step={50000}
                min={0}
              />
            </Form.Item>
          </Col>
        </Row>

        {/* Thumbnail URL & Live Preview */}
        <Form.Item
          label={<Text strong>URL ảnh bìa</Text>}
          name="thumbnail_url"
          rules={[{ type: 'url', warningOnly: true, message: 'Vui lòng nhập URL hợp lệ' }]}
          tooltip="Liên kết trực tiếp đến ảnh bìa khóa học (JPEG, PNG, WebP)."
        >
          <Input
            prefix={<LinkOutlined style={{ color: token.colorTextSecondary }} />}
            placeholder="https://example.com/course-cover.jpg"
            style={{ borderRadius: 4 }}
            allowClear
          />
        </Form.Item>

        {/* Live Thumbnail Preview Box */}
        {thumbnailPreview ? (
          <div
            style={{
              marginBottom: 20,
              padding: 12,
              borderRadius: 6,
              border: `1px dashed ${token.colorBorder}`,
              backgroundColor: token.colorBgLayout,
              display: 'flex',
              alignItems: 'center',
              gap: 16,
            }}
          >
            <Image
              src={thumbnailPreview}
              alt="Xem trước ảnh bìa"
              width={120}
              height={70}
              style={{ objectFit: 'cover', borderRadius: 4 }}
              fallback="https://placehold.co/120x70?text=Anh+khong+hop+le"
            />
            <div>
              <Text strong style={{ fontSize: 13, display: 'block' }}>
                Xem trước ảnh bìa
              </Text>
              <Text type="secondary" style={{ fontSize: 12 }}>
                Đây là cách ảnh bìa khóa học hiển thị trong danh mục.
              </Text>
            </div>
          </div>
        ) : (
          <div
            style={{
              marginBottom: 20,
              padding: '10px 14px',
              borderRadius: 6,
              border: `1px dashed ${token.colorBorder}`,
              backgroundColor: token.colorBgLayout,
            }}
          >
            <Space size="small">
              <PictureOutlined style={{ color: token.colorTextSecondary }} />
              <Text type="secondary" style={{ fontSize: 12 }}>
                Nhập URL ảnh ở trên để xem trước ảnh bìa khóa học.
              </Text>
            </Space>
          </div>
        )}

        {/* Description */}
        <Form.Item
          label={<Text strong>Tổng quan & mô tả khóa học</Text>}
          name="description"
          rules={[{ max: 5000, message: 'Mô tả không được vượt quá 5000 ký tự' }]}
        >
          <TextArea
            rows={4}
            placeholder="Tóm tắt đầy đủ những gì học viên sẽ học, yêu cầu đầu vào và đối tượng phù hợp..."
            style={{ borderRadius: 4 }}
            showCount
            maxLength={5000}
          />
        </Form.Item>
      </Form>
    </Modal>
  );
};

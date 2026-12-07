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
import { useTranslation } from 'react-i18next';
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
  const { t } = useTranslation('teacherCourses');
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
          message.success(t('courseForm.updateSuccess'));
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
          message.success(t('courseForm.createSuccess'));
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
        message.error(isEditing ? t('courseForm.updateFailed') : t('courseForm.createFailed'));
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
            {isEditing ? t('courseForm.editTitle') : t('courseForm.createTitle')}
          </Text>
        </Space>
      }
      onCancel={onClose}
      width={680}
      footer={[
        <Button key="cancel" onClick={onClose} style={{ borderRadius: 4 }}>
          {t('common:actions.cancel')}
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
            boxShadow: '1px 1px 0 0 var(--c-shadow)',
          }}
        >
          {isEditing ? t('courseForm.saveChanges') : t('courseForm.createCourse')}
        </Button>,
      ]}
      destroyOnClose
    >
      <Paragraph type="secondary" style={{ fontSize: 14, marginBottom: 20 }}>
        {isEditing
          ? t('courseForm.editHint')
          : t('courseForm.createHint')}
      </Paragraph>

      <Form form={form} layout="vertical" initialValues={{ level: 'beginner', price: 0 }}>
        {/* Title */}
        <Form.Item
          label={<Text strong>{t('courseForm.courseTitle')}</Text>}
          name="title"
          rules={[
            { required: true, message: t('courseForm.titleRequired') },
            { min: 5, message: t('courseForm.titleMin') },
            { max: 255, message: t('courseForm.titleMax') },
          ]}
          tooltip={t('courseForm.titleTooltip')}
        >
          <Input
            placeholder={t('courseForm.titlePlaceholder')}
            style={{ borderRadius: 4 }}
          />
        </Form.Item>

        {/* Level and Price */}
        <Row gutter={16}>
          <Col xs={24} sm={12}>
            <Form.Item
              label={<Text strong>{t('courseForm.level')}</Text>}
              name="level"
              rules={[{ required: true, message: t('courseForm.levelRequired') }]}
            >
              <Select style={{ borderRadius: 4 }}>
                <Option value="beginner">{t('common:level.beginner')}</Option>
                <Option value="intermediate">{t('common:level.intermediate')}</Option>
                <Option value="advanced">{t('common:level.advanced')}</Option>
              </Select>
            </Form.Item>
          </Col>

          <Col xs={24} sm={12}>
            <Form.Item
              label={<Text strong>{t('courseForm.price')}</Text>}
              name="price"
              rules={[
                { required: true, message: t('courseForm.priceRequired') },
                {
                  type: 'number',
                  min: 0,
                  message: t('courseForm.priceMin'),
                },
              ]}
              tooltip={t('courseForm.priceTooltip')}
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
          label={<Text strong>{t('courseForm.thumbnailUrl')}</Text>}
          name="thumbnail_url"
          rules={[{ type: 'url', warningOnly: true, message: t('courseForm.urlInvalid') }]}
          tooltip={t('courseForm.thumbnailTooltip')}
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
              alt={t('courseForm.thumbnailPreview')}
              width={120}
              height={70}
              style={{ objectFit: 'cover', borderRadius: 4 }}
              fallback={`https://placehold.co/120x70?text=${t('courseForm.invalidImageText')}`}
            />
            <div>
              <Text strong style={{ fontSize: 13, display: 'block' }}>
                {t('courseForm.thumbnailPreview')}
              </Text>
              <Text type="secondary" style={{ fontSize: 12 }}>
                {t('courseForm.thumbnailPreviewHint')}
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
                {t('courseForm.thumbnailEmptyHint')}
              </Text>
            </Space>
          </div>
        )}

        {/* Description */}
        <Form.Item
          label={<Text strong>{t('courseForm.description')}</Text>}
          name="description"
          rules={[{ max: 5000, message: t('courseForm.descriptionMax') }]}
        >
          <TextArea
            rows={4}
            placeholder={t('courseForm.descriptionPlaceholder')}
            style={{ borderRadius: 4 }}
            showCount
            maxLength={5000}
          />
        </Form.Item>
      </Form>
    </Modal>
  );
};

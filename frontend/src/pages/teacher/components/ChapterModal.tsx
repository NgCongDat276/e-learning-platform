import React, { useState, useEffect } from 'react';
import { Modal, Form, Input, Button, Space, Typography, App, theme } from 'antd';
import { FolderOutlined, SaveOutlined } from '@ant-design/icons';
import { isAxiosError } from 'axios';
import { createChapterApi, updateChapterApi } from '../../../api/chapter.api';
import type { Chapter } from '../../../types/chapter.types';

const { Text, Paragraph } = Typography;

interface ChapterModalProps {
  open: boolean;
  onClose: () => void;
  onSuccess: () => void;
  courseId: string;
  chapterToEdit?: Chapter | null;
}

interface ChapterFormValues {
  title: string;
}

export const ChapterModal: React.FC<ChapterModalProps> = ({
  open,
  onClose,
  onSuccess,
  courseId,
  chapterToEdit,
}) => {
  const { token } = theme.useToken();
  const { message } = App.useApp();
  const [form] = Form.useForm<ChapterFormValues>();
  const [submitting, setSubmitting] = useState<boolean>(false);

  const isEditing = !!chapterToEdit;

  useEffect(() => {
    if (open) {
      if (chapterToEdit) {
        form.setFieldsValue({
          title: chapterToEdit.title,
        });
      } else {
        form.resetFields();
      }
    }
  }, [open, chapterToEdit, form]);

  const handleSubmit = async () => {
    try {
      const values = await form.validateFields();
      setSubmitting(true);

      if (isEditing && chapterToEdit) {
        const res = await updateChapterApi(chapterToEdit.id, {
          title: values.title.trim(),
        });
        if (res.success) {
          message.success('Cập nhật chương thành công');
          onSuccess();
          onClose();
        }
      } else {
        const res = await createChapterApi({
          course_id: courseId,
          title: values.title.trim(),
        });
        if (res.success) {
          message.success('Tạo chương thành công');
          onSuccess();
          onClose();
        }
      }
    } catch (error: unknown) {
      if (isAxiosError(error) && error.response?.data?.message) {
        message.error(error.response.data.message);
      } else if (error instanceof Error && error.message.includes('validate')) {
        // Form validation error caught by AntD
      } else {
        message.error(isEditing ? 'Không thể cập nhật chương' : 'Không thể tạo chương');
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
          <FolderOutlined style={{ color: token.colorText, fontSize: 18 }} />
          <Text strong style={{ fontSize: 18 }}>
            {isEditing ? 'Chỉnh sửa tên chương' : 'Thêm chương mới'}
          </Text>
        </Space>
      }
      onCancel={onClose}
      destroyOnClose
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
            boxShadow: '1px 1px 0px 0px #262626',
          }}
        >
          {isEditing ? 'Lưu thay đổi' : 'Tạo chương'}
        </Button>,
      ]}
    >
      <Paragraph type="secondary" style={{ fontSize: 14, marginBottom: 20 }}>
        {isEditing
          ? 'Đổi tên chương này. Tất cả bài học trong chương sẽ được giữ nguyên.'
          : 'Chương giúp tổ chức nội dung khóa học thành các phần hoặc chủ đề theo trình tự.'}
      </Paragraph>

      <Form form={form} layout="vertical">
        <Form.Item
          label={<Text strong>Tên chương</Text>}
          name="title"
          rules={[
            { required: true, message: 'Vui lòng nhập tên chương' },
            { min: 3, message: 'Tên chương phải có ít nhất 3 ký tự' },
            { max: 255, message: 'Tên chương không được vượt quá 255 ký tự' },
          ]}
        >
          <Input
            placeholder="VD: Chương 1: Giới thiệu về kiến trúc hệ thống"
            style={{ borderRadius: 4 }}
            autoFocus
          />
        </Form.Item>
      </Form>
    </Modal>
  );
};

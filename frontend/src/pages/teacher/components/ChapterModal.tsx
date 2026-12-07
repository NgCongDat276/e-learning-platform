import React, { useState, useEffect } from 'react';
import { Modal, Form, Input, Button, Space, Typography, App, theme } from 'antd';
import { FolderOutlined, SaveOutlined } from '@ant-design/icons';
import { isAxiosError } from 'axios';
import { useTranslation } from 'react-i18next';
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
  const { t } = useTranslation('courseBuilder');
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
          message.success(t('chapterModal.updateSuccess'));
          onSuccess();
          onClose();
        }
      } else {
        const res = await createChapterApi({
          course_id: courseId,
          title: values.title.trim(),
        });
        if (res.success) {
          message.success(t('chapterModal.createSuccess'));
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
        message.error(isEditing ? t('chapterModal.updateFailed') : t('chapterModal.createFailed'));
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
            {isEditing ? t('chapterModal.editTitle') : t('chapterModal.addTitle')}
          </Text>
        </Space>
      }
      onCancel={onClose}
      destroyOnClose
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
            boxShadow: '1px 1px 0px 0px var(--c-shadow)',
          }}
        >
          {isEditing ? t('chapterModal.saveChanges') : t('chapterModal.createChapter')}
        </Button>,
      ]}
    >
      <Paragraph type="secondary" style={{ fontSize: 14, marginBottom: 20 }}>
        {isEditing
          ? t('chapterModal.editHint')
          : t('chapterModal.addHint')}
      </Paragraph>

      <Form form={form} layout="vertical">
        <Form.Item
          label={<Text strong>{t('chapterModal.chapterTitle')}</Text>}
          name="title"
          rules={[
            { required: true, message: t('chapterModal.titleRequired') },
            { min: 3, message: t('chapterModal.titleMin') },
            { max: 255, message: t('chapterModal.titleMax') },
          ]}
        >
          <Input
            placeholder={t('chapterModal.titlePlaceholder')}
            style={{ borderRadius: 4 }}
            autoFocus
          />
        </Form.Item>
      </Form>
    </Modal>
  );
};

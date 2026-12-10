import React, { useEffect, useState } from 'react';
import { Card, Form, Input, Select, Button, Typography, Space, Alert, theme, App } from 'antd';
import { LandmarkIcon, SaveIcon } from "../../../components/icons";
import { isAxiosError } from 'axios';
import { useTranslation } from 'react-i18next';
import { VIETNAM_BANKS } from '../../../constants/vietnam-banks';
import { updateLecturerBankAccountApi } from '../../../api/revenue.api';
import type { BankAccountInfo } from '../../../types/revenue.types';

const { Title, Text } = Typography;

interface BankAccountFormCardProps {
  bankAccount: BankAccountInfo | null;
  onSuccess: (updated: BankAccountInfo) => void;
}

interface BankFormValues {
  bankBin: string;
  bankAccountNumber: string;
  bankAccountName: string;
}

export const BankAccountFormCard: React.FC<BankAccountFormCardProps> = ({
  bankAccount,
  onSuccess,
}) => {
  const { t } = useTranslation('teacherRevenue');
  const { token } = theme.useToken();
  const { message } = App.useApp();
  const [form] = Form.useForm<BankFormValues>();
  const [saving, setSaving] = useState<boolean>(false);

  useEffect(() => {
    if (bankAccount) {
      form.setFieldsValue({
        bankBin: bankAccount.bankBin,
        bankAccountNumber: bankAccount.bankAccountNumber,
        bankAccountName: bankAccount.bankAccountName,
      });
    }
  }, [bankAccount, form]);

  const handleSubmit = async (values: BankFormValues) => {
    const selectedBank = VIETNAM_BANKS.find((b) => b.bin === values.bankBin);
    if (!selectedBank) {
      message.error(t('bank.selectValidBank'));
      return;
    }

    setSaving(true);
    try {
      const res = await updateLecturerBankAccountApi({
        bankBin: selectedBank.bin,
        bankName: selectedBank.shortName,
        bankAccountNumber: values.bankAccountNumber.trim(),
        bankAccountName: values.bankAccountName.trim().toUpperCase(),
      });
      if (res.success && res.data) {
        message.success(t('bank.updateSuccess'));
        onSuccess(res.data);
      }
    } catch (error: unknown) {
      if (isAxiosError(error) && error.response?.data?.message) {
        message.error(error.response.data.message);
      } else {
        message.error(t('bank.saveFailed'));
      }
    } finally {
      setSaving(false);
    }
  };

  return (
    <Card
      style={{
        borderRadius: 8,
        border: `1.5px solid ${token.colorBorder}`,
        boxShadow: `2px 2px 0 0 ${token.colorBorder}`,
        maxWidth: 640,
      }}
    >
      <Space align="center" style={{ marginBottom: 16 }}>
        <LandmarkIcon style={{ fontSize: 22 }} />
        <div>
          <Title level={4} style={{ margin: 0 }}>
            {t('bank.title')}
          </Title>
          <Text type="secondary">
            {t('bank.subtitle')}
          </Text>
        </div>
      </Space>

      <Alert
        type="info"
        showIcon
        message={t('bank.alert')}
        style={{ marginBottom: 20, borderRadius: 6 }}
      />

      <Form form={form} layout="vertical" onFinish={handleSubmit}>
        <Form.Item
          name="bankBin"
          label={t('bank.bank')}
          rules={[{ required: true, message: t('bank.bankRequired') }]}
        >
          <Select
            showSearch
            placeholder={t('bank.bankPlaceholder')}
            optionFilterProp="label"
            options={VIETNAM_BANKS.map((b) => ({
              value: b.bin,
              label: `${b.shortName} — ${b.name}`,
            }))}
          />
        </Form.Item>

        <Form.Item
          name="bankAccountNumber"
          label={t('bank.accountNumber')}
          rules={[
            { required: true, message: t('bank.accountNumberRequired') },
            { pattern: /^[A-Za-z0-9]+$/, message: t('bank.accountNumberPattern') },
          ]}
        >
          <Input placeholder={t('bank.accountNumberPlaceholder')} style={{ borderRadius: 4 }} />
        </Form.Item>

        <Form.Item
          name="bankAccountName"
          label={t('bank.accountName')}
          rules={[{ required: true, message: t('bank.accountNameRequired') }]}
        >
          <Input
            placeholder={t('bank.accountNamePlaceholder')}
            style={{ borderRadius: 4, textTransform: 'uppercase' }}
          />
        </Form.Item>

        <Button
          type="primary"
          htmlType="submit"
          loading={saving}
          icon={<SaveIcon />}
          style={{
            backgroundColor: '#a3e635',
            borderColor: 'var(--c-ink-fixed)',
            color: 'var(--c-ink-fixed)',
            fontWeight: 700,
            borderRadius: 4,
            boxShadow: '2px 2px 0 0 var(--c-shadow)',
          }}
        >
          {t('bank.save')}
        </Button>
      </Form>
    </Card>
  );
};

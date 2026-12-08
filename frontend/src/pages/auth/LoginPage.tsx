import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Form, Input, Button, Card, Typography, Alert, App, theme } from 'antd';
import { ArrowRightIcon, LockIcon, LogInIcon, MailIcon } from "../../components/icons";
import { isAxiosError } from 'axios';
import { useTranslation } from 'react-i18next';
import { PageMascot } from '../../components/PageMascot';
import { useAuth } from '../../context/useAuth';
import type { LoginRequest } from '../../types/auth.types';
import type { ApiResponse } from '../../types/api';

const { Title, Text, Paragraph } = Typography;

export const LoginPage: React.FC = () => {
  const { token } = theme.useToken();
  const { t } = useTranslation('auth');
  const { login } = useAuth();
  const navigate = useNavigate();
  const { message } = App.useApp();

  const [form] = Form.useForm();
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const handleSubmit = async (values: LoginRequest) => {
    setLoading(true);
    setErrorMessage(null);

    try {
      await login({
        email: values.email.trim(),
        password: values.password,
      });

      message.success(t('login.success'));
      navigate('/');
    } catch (error: unknown) {
      let msg = t('login.failed');
      if (isAxiosError<ApiResponse>(error)) {
        msg = error.response?.data?.message || error.message || msg;
      } else if (error instanceof Error) {
        msg = error.message;
      }
      setErrorMessage(msg);
      message.error(msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Card
      className="auth-card"
      style={{
        width: '100%',
        maxWidth: 460,
        backgroundColor: token.colorBgContainer,
        borderColor: token.colorBorder,
        borderRadius: token.borderRadiusLG,
        boxShadow: 'var(--shadow-hard)',
      }}
      styles={{
        body: { padding: '36px 32px' },
      }}
    >
      <PageMascot placement="peek" />
      {/* Header Form */}
      <div style={{ textAlign: 'center', marginBottom: 28 }}>
        <div
          style={{
            width: 48,
            height: 48,
            borderRadius: 8,
            backgroundColor: token.colorPrimary,
            border: `1px solid ${token.colorText}`,
            boxShadow: '1px 1px 0px 0px var(--c-shadow)',
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
            marginBottom: 12,
          }}
        >
          <LogInIcon style={{ fontSize: 24, color: 'var(--c-ink-fixed)' }} />
        </div>

        <Title level={1} style={{ fontSize: 26, margin: '0 0 6px 0', letterSpacing: -0.5 }}>
          {t('login.title')}
        </Title>
        <Paragraph type="secondary" style={{ fontSize: 14, margin: 0 }}>
          {t('login.subtitle')}
        </Paragraph>
      </div>

      {/* Error Alert */}
      {errorMessage && (
        <Alert
          message={errorMessage}
          type="error"
          showIcon
          style={{
            marginBottom: 24,
            borderRadius: 4,
            border: `1px solid ${token.colorError}`,
          }}
        />
      )}

      {/* Sign In Form */}
      <Form
        form={form}
        layout="vertical"
        onFinish={handleSubmit}
        initialValues={{ remember: true }}
        requiredMark={false}
      >
        <Form.Item
          label={<Text strong>{t('fields.email')}</Text>}
          name="email"
          rules={[
            { required: true, message: t('validation.emailRequired') },
            { type: 'email', message: t('validation.emailInvalid') },
          ]}
        >
          <Input
            size="large"
            prefix={<MailIcon style={{ color: token.colorTextSecondary }} />}
            placeholder="example@domain.com"
            autoComplete="email"
            style={{ borderRadius: token.borderRadius }}
          />
        </Form.Item>

        <Form.Item
          label={<Text strong>{t('fields.password')}</Text>}
          name="password"
          rules={[{ required: true, message: t('validation.passwordRequired') }]}
        >
          <Input.Password
            size="large"
            prefix={<LockIcon style={{ color: token.colorTextSecondary }} />}
            placeholder="••••••••"
            autoComplete="current-password"
            style={{ borderRadius: token.borderRadius }}
          />
        </Form.Item>

        <Form.Item style={{ marginBottom: 20 }}>
          <Button
            type="primary"
            htmlType="submit"
            size="large"
            className="hero-btn"
            block
            loading={loading}
            icon={<ArrowRightIcon />}
            iconPosition="end"
            style={{
              height: 46,
              fontSize: 15,
              fontWeight: 600,
            }}
          >
            {t('login.submit')}
          </Button>
        </Form.Item>
      </Form>

      {/* Footer Switch to Register */}
      <div
        style={{
          borderTop: `1px solid ${token.colorBorder}`,
          paddingTop: 20,
          textAlign: 'center',
          fontSize: 14,
        }}
      >
        <Text type="secondary">{t('login.noAccount')} </Text>
        <Link
          to="/register"
          style={{
            color: token.colorText,
            fontWeight: 600,
            textDecoration: 'underline',
          }}
        >
          {t('login.signUpNow')}
        </Link>
      </div>
    </Card>
  );
};

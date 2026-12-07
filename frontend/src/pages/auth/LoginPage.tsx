import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Form, Input, Button, Card, Typography, Alert, App, theme } from 'antd';
import { MailOutlined, LockOutlined, ArrowRightOutlined, LoginOutlined } from '@ant-design/icons';
import { isAxiosError } from 'axios';
import { useAuth } from '../../context/useAuth';
import type { LoginRequest } from '../../types/auth.types';
import type { ApiResponse } from '../../types/api';

const { Title, Text, Paragraph } = Typography;

export const LoginPage: React.FC = () => {
  const { token } = theme.useToken();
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

      message.success('Đăng nhập thành công! Chào mừng bạn quay lại.');
      navigate('/');
    } catch (error: unknown) {
      let msg = 'Đăng nhập thất bại. Vui lòng kiểm tra lại email hoặc mật khẩu.';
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
      {/* Header Form */}
      <div style={{ textAlign: 'center', marginBottom: 28 }}>
        <div
          style={{
            width: 48,
            height: 48,
            borderRadius: 8,
            backgroundColor: token.colorPrimary,
            border: `1px solid ${token.colorText}`,
            boxShadow: '1px 1px 0px 0px #262626',
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
            marginBottom: 12,
          }}
        >
          <LoginOutlined style={{ fontSize: 24, color: token.colorText }} />
        </div>

        <Title level={2} style={{ fontSize: 26, margin: '0 0 6px 0', letterSpacing: -0.5 }}>
          Đăng nhập
        </Title>
        <Paragraph type="secondary" style={{ fontSize: 14, margin: 0 }}>
          Nhập thông tin đăng nhập để tiếp tục hành trình học tập của bạn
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
          label={<Text strong>Địa chỉ email</Text>}
          name="email"
          rules={[
            { required: true, message: 'Vui lòng nhập địa chỉ email' },
            { type: 'email', message: 'Vui lòng nhập địa chỉ email hợp lệ' },
          ]}
        >
          <Input
            size="large"
            prefix={<MailOutlined style={{ color: token.colorTextSecondary }} />}
            placeholder="example@domain.com"
            autoComplete="email"
            style={{ borderRadius: token.borderRadius }}
          />
        </Form.Item>

        <Form.Item
          label={<Text strong>Mật khẩu</Text>}
          name="password"
          rules={[{ required: true, message: 'Vui lòng nhập mật khẩu' }]}
        >
          <Input.Password
            size="large"
            prefix={<LockOutlined style={{ color: token.colorTextSecondary }} />}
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
            block
            loading={loading}
            icon={<ArrowRightOutlined />}
            iconPosition="end"
            style={{
              height: 46,
              fontSize: 15,
              fontWeight: 600,
            }}
          >
            Đăng nhập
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
        <Text type="secondary">Chưa có tài khoản EDUTECH? </Text>
        <Link
          to="/register"
          style={{
            color: token.colorText,
            fontWeight: 600,
            textDecoration: 'underline',
          }}
        >
          Đăng ký ngay
        </Link>
      </div>
    </Card>
  );
};

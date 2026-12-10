import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Form,
  Input,
  Button,
  // Checkbox,
  Card,
  Typography,
  Space,
  Alert,
  Segmented,
  Select,
  Tag,
  App,
  theme,
  Row,
  Col,
} from 'antd';
import { ArrowRightIcon, BookOpenIcon, CircleCheckIcon, ClipboardListIcon, Link2Icon, LockIcon, MailIcon, ShieldCheckIcon, UserIcon } from "../../components/icons";
import { isAxiosError } from 'axios';
import { Trans, useTranslation } from 'react-i18next';
import { PageMascot } from '../../components/PageMascot';
import { useAuth } from '../../context/useAuth';
import type { RegisterRequest } from '../../types/auth.types';
import type { ApiResponse } from '../../types/api';

interface RegisterFormValues {
  full_name: string;
  email: string;
  password: string;
  confirmPassword?: string;
  degree?: string;
  expertise?: string;
  certificates?: string;
  cv_url?: string;
  bio?: string;
  agreement?: boolean;
}

const { Title, Text, Paragraph } = Typography;
const { Option } = Select;

export const RegisterPage: React.FC = () => {
  const { token } = theme.useToken();
  const { t } = useTranslation('auth');
  const { register } = useAuth();
  const navigate = useNavigate();
  const { message } = App.useApp();

  const [form] = Form.useForm();
  const [role, setRole] = useState<'student' | 'lecturer'>('student');
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const handleRoleChange = (value: string | number) => {
    const selectedRole = value as 'student' | 'lecturer';
    setRole(selectedRole);
    form.setFieldsValue({ role: selectedRole });
  };

  const handleSubmit = async (values: RegisterFormValues) => {
    setLoading(true);
    setErrorMessage(null);

    const payload: RegisterRequest = {
      email: values.email.trim(),
      password: values.password,
      full_name: values.full_name.trim(),
      role,
    };

    if (role === 'lecturer') {
      payload.degree = values.degree;
      payload.expertise = values.expertise?.trim();
      payload.certificates = values.certificates?.trim();
      payload.cv_url = values.cv_url?.trim() || undefined;
      payload.bio = values.bio?.trim();
    }

    try {
      await register(payload);
      message.success(
        role === 'lecturer'
          ? t('register.successLecturer')
          : t('register.successStudent')
      );
      navigate('/');
    } catch (error: unknown) {
      let msg = t('register.failed');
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
        maxWidth: 620,
        backgroundColor: token.colorBgContainer,
        borderColor: token.colorBorder,
        borderRadius: token.borderRadiusLG,
        boxShadow: 'var(--shadow-hard)',
        margin: '12px 0',
      }}
      styles={{
        body: { padding: '36px 32px' },
      }}
    >
      <PageMascot placement="peek" />
      {/* Header Form */}
      <div style={{ textAlign: 'center', marginBottom: 24 }}>
        <Title level={1} style={{ fontSize: 26, margin: '0 0 6px 0', letterSpacing: -0.5 }}>
          {t('register.title')}
        </Title>
        <Paragraph type="secondary" style={{ fontSize: 14, margin: 0 }}>
          {t('register.subtitle')}
        </Paragraph>
      </div>

      {/* Role Selection Switcher */}
      <div style={{ marginBottom: 28 }}>
        <Text strong style={{ display: 'block', marginBottom: 8, fontSize: 13 }}>
          {t('register.rolePrompt')}
        </Text>
        <Segmented
          block
          size="large"
          value={role}
          onChange={handleRoleChange}
          options={[
            {
              label: (
                <div style={{ padding: '6px 0' }}>
                  <BookOpenIcon className="hide-on-narrow" style={{ marginRight: 8, color: role === 'student' ? token.colorText : undefined }} />
                  <span style={{ fontWeight: role === 'student' ? 600 : 400 }}>{t('common:role.student')}</span>
                </div>
              ),
              value: 'student',
            },
            {
              label: (
                <div style={{ padding: '6px 0' }}>
                  <ClipboardListIcon className="hide-on-narrow" style={{ marginRight: 8, color: role === 'lecturer' ? token.colorText : undefined }} />
                  <span style={{ fontWeight: role === 'lecturer' ? 600 : 400 }}>{t('common:role.lecturer')}</span>
                </div>
              ),
              value: 'lecturer',
            },
          ]}
          style={{
            border: `1px solid ${token.colorBorder}`,
            padding: 4,
            borderRadius: token.borderRadius,
            backgroundColor: token.colorBgLayout,
          }}
        />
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

      {/* Registration Form */}
      <Form
        form={form}
        layout="vertical"
        onFinish={handleSubmit}
        initialValues={{ role: 'student', agreement: true }}
        requiredMark={false}
      >
        {/* SECTION 1: ACCOUNT INFORMATION */}
        <div style={{ marginBottom: role === 'lecturer' ? 24 : 12 }}>
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              marginBottom: 16,
              paddingBottom: 8,
              borderBottom: `1px solid ${token.colorBorder}`,
            }}
          >
            <Text strong style={{ fontSize: 14, color: token.colorText }}>
              {t('register.accountSection')}
            </Text>
            <Tag style={{ borderRadius: 9999, border: `1px solid ${token.colorBorder}` }}>
              {t('register.required')}
            </Tag>
          </div>

          <Row gutter={[16, 0]}>
            <Col xs={24} md={12}>
              <Form.Item
                label={<Text strong>{t('fields.fullName')}</Text>}
                name="full_name"
                rules={[
                  { required: true, message: t('validation.fullNameRequired') },
                  { min: 2, message: t('validation.fullNameMin') },
                ]}
              >
                <Input
                  size="large"
                  prefix={<UserIcon style={{ color: token.colorTextSecondary }} />}
                  placeholder={t('placeholders.fullName')}
                  style={{ borderRadius: token.borderRadius }}
                />
              </Form.Item>
            </Col>

            <Col xs={24} md={12}>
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
                  placeholder="name@example.com"
                  autoComplete="email"
                  style={{ borderRadius: token.borderRadius }}
                />
              </Form.Item>
            </Col>
          </Row>

          <Row gutter={[16, 0]}>
            <Col xs={24} md={12}>
              <Form.Item
                label={<Text strong>{t('fields.password')}</Text>}
                name="password"
                rules={[
                  { required: true, message: t('validation.passwordRequired') },
                  { min: 8, message: t('validation.passwordMin') },
                ]}
              >
                <Input.Password
                  size="large"
                  prefix={<LockIcon style={{ color: token.colorTextSecondary }} />}
                  placeholder={t('placeholders.password')}
                  autoComplete="new-password"
                  style={{ borderRadius: token.borderRadius }}
                />
              </Form.Item>
            </Col>

            <Col xs={24} md={12}>
              <Form.Item
                label={<Text strong>{t('fields.confirmPassword')}</Text>}
                name="confirmPassword"
                dependencies={['password']}
                rules={[
                  { required: true, message: t('validation.confirmPasswordRequired') },
                  ({ getFieldValue }) => ({
                    validator(_, value) {
                      if (!value || getFieldValue('password') === value) {
                        return Promise.resolve();
                      }
                      return Promise.reject(new Error(t('validation.passwordMismatch')));
                    },
                  }),
                ]}
              >
                <Input.Password
                  size="large"
                  prefix={<ShieldCheckIcon style={{ color: token.colorTextSecondary }} />}
                  placeholder={t('placeholders.confirmPassword')}
                  autoComplete="new-password"
                  style={{ borderRadius: token.borderRadius }}
                />
              </Form.Item>
            </Col>
          </Row>
        </div>

        {/* SECTION 2: PROFESSIONAL PROFILE (LECTURER ONLY) */}
        {role === 'lecturer' && (
          <div
            style={{
              marginBottom: 24,
              padding: 20,
              backgroundColor: token.colorBgLayout, // #fcfff7 Cream
              borderRadius: token.borderRadiusLG,
              border: `1px solid ${token.colorBorder}`,
              transition: 'all 0.3s ease',
            }}
          >
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                marginBottom: 16,
                paddingBottom: 8,
                borderBottom: `1px solid ${token.colorBorder}`,
              }}
            >
              <Text strong style={{ fontSize: 14, color: token.colorText }}>
                {t('register.professionalSection')}
              </Text>
              <Tag
                style={{
                  backgroundColor: 'var(--c-success-bg)',
                  borderColor: 'var(--c-success-border)',
                  color: 'var(--c-text)',
                  borderRadius: 9999,
                  fontWeight: 600,
                  fontSize: 12,
                }}
              >
                {t('register.forLecturers')}
              </Tag>
            </div>

            <Row gutter={[16, 0]}>
              <Col xs={24} md={12}>
                <Form.Item
                  label={<Text strong>{t('fields.degree')}</Text>}
                  name="degree"
                  rules={[{ required: true, message: t('validation.degreeRequired') }]}
                >
                  <Select
                    size="large"
                    placeholder={t('placeholders.degree')}
                    style={{ width: '100%', borderRadius: token.borderRadius }}
                  >
                    <Option value="Bachelor's Degree">{t('layout:degree.bachelor')}</Option>
                    <Option value="Engineer's Degree">{t('layout:degree.engineer')}</Option>
                    <Option value="Master's Degree">{t('layout:degree.master')}</Option>
                    <Option value="Ph.D. / Doctorate">{t('layout:degree.doctorate')}</Option>
                    <Option value="Professor / Associate Professor">{t('layout:degree.professor')}</Option>
                    <Option value="Industry Expert">{t('layout:degree.industryExpert')}</Option>
                  </Select>
                </Form.Item>
              </Col>

              <Col xs={24} md={12}>
                <Form.Item
                  label={<Text strong>{t('fields.expertise')}</Text>}
                  name="expertise"
                  rules={[{ required: true, message: t('validation.expertiseRequired') }]}
                >
                  <Input
                    size="large"
                    placeholder={t('placeholders.expertise')}
                    style={{ borderRadius: token.borderRadius }}
                  />
                </Form.Item>
              </Col>
            </Row>

            <Form.Item
              label={
                <Space size={4}>
                  <Text strong>{t('fields.cvUrl')}</Text>
                  <Text type="secondary" style={{ fontSize: 12 }}>{t('register.optional')}</Text>
                </Space>
              }
              name="cv_url"
              rules={[{ type: 'url', message: t('validation.urlInvalid') }]}
            >
              <Input
                size="large"
                prefix={<Link2Icon style={{ color: token.colorTextSecondary }} />}
                placeholder={t('placeholders.cvUrl')}
                style={{ borderRadius: token.borderRadius }}
              />
            </Form.Item>

            <Form.Item
              label={
                <Space size={4}>
                  <Text strong>{t('fields.certificates')}</Text>
                  <Text type="secondary" style={{ fontSize: 12 }}>{t('register.optional')}</Text>
                </Space>
              }
              name="certificates"
            >
              <Input
                size="large"
                placeholder={t('placeholders.certificates')}
                style={{ borderRadius: token.borderRadius }}
              />
            </Form.Item>

            <Form.Item
              label={
                <Space size={4}>
                  <Text strong>{t('fields.bio')}</Text>
                  <Text type="secondary" style={{ fontSize: 12 }}>{t('register.optional')}</Text>
                </Space>
              }
              name="bio"
            >
              <Input.TextArea
                rows={3}
                placeholder={t('placeholders.bio')}
                style={{ borderRadius: token.borderRadius }}
              />
            </Form.Item>

            {/* Application Review Notice */}
            <div
              style={{
                backgroundColor: 'var(--c-success-bg)', // Mint Wash
                border: '1px solid var(--c-success-border)', // Mint Edge
                borderRadius: 4,
                padding: '12px 16px',
                marginTop: 8,
              }}
            >
              <div style={{ display: 'flex', alignItems: 'flex-start', gap: 10 }}>
                <CircleCheckIcon style={{ color: token.colorSuccess, marginTop: 2, fontSize: 16 }} />
                <div style={{ fontSize: 13, color: 'var(--c-text)', lineHeight: 1.5 }}>
                  <Trans i18nKey="register.reviewNotice" ns="auth" components={{ strong: <strong /> }} />
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Terms Agreement Checkbox */}
        <Form.Item
          name="agreement"
          valuePropName="checked"
          rules={[
            {
              validator: (_, value) =>
                value
                  ? Promise.resolve()
                  : Promise.reject(new Error(t('validation.agreementRequired'))),
            },
          ]}
          style={{ marginBottom: 24 }}
        >
          {/* <Checkbox style={{ fontSize: 13, color: token.colorTextSecondary }}>
            I agree to the{' '}
            <Link to="/terms" style={{ color: token.colorText, textDecoration: 'underline' }}>
              Terms of Service
            </Link>{' '}
            and{' '}
            <Link to="/privacy" style={{ color: token.colorText, textDecoration: 'underline' }}>
              Privacy Policy
            </Link>{' '}
            of EDUTECH LMS.
          </Checkbox> */}
        </Form.Item>

        {/* Submit Button */}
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
            {role === 'lecturer' ? t('register.submitLecturer') : t('register.submitStudent')}
          </Button>
        </Form.Item>
      </Form>

      {/* Footer Switch to Login */}
      <div
        style={{
          borderTop: `1px solid ${token.colorBorder}`,
          paddingTop: 20,
          textAlign: 'center',
          fontSize: 14,
        }}
      >
        <Text type="secondary">{t('register.haveAccount')} </Text>
        <Link
          to="/login"
          style={{
            color: token.colorText,
            fontWeight: 600,
            textDecoration: 'underline',
          }}
        >
          {t('register.signInHere')}
        </Link>
      </div>
    </Card>
  );
};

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
import {
  UserOutlined,
  MailOutlined,
  LockOutlined,
  SafetyCertificateOutlined,
  LinkOutlined,
  ArrowRightOutlined,
  CheckCircleFilled,
  ReadOutlined,
  SolutionOutlined,
} from '@ant-design/icons';
import { isAxiosError } from 'axios';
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
          ? 'Gửi đơn đăng ký giảng viên thành công! Hồ sơ của bạn đã được gửi để xét duyệt.'
          : 'Tạo tài khoản học viên thành công! Chào mừng bạn đến với EDUTECH.'
      );
      navigate('/');
    } catch (error: unknown) {
      let msg = 'Đăng ký thất bại. Vui lòng kiểm tra lại thông tin đã nhập.';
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
      {/* Header Form */}
      <div style={{ textAlign: 'center', marginBottom: 24 }}>
        <Title level={2} style={{ fontSize: 26, margin: '0 0 6px 0', letterSpacing: -0.5 }}>
          Tạo tài khoản mới
        </Title>
        <Paragraph type="secondary" style={{ fontSize: 14, margin: 0 }}>
          Tham gia cộng đồng học tập và giảng dạy thực tiễn, chất lượng cao của chúng tôi
        </Paragraph>
      </div>

      {/* Role Selection Switcher */}
      <div style={{ marginBottom: 28 }}>
        <Text strong style={{ display: 'block', marginBottom: 8, fontSize: 13 }}>
          Vai trò nào mô tả đúng nhất về bạn?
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
                  <ReadOutlined style={{ marginRight: 8, color: role === 'student' ? token.colorText : undefined }} />
                  <span style={{ fontWeight: role === 'student' ? 600 : 400 }}>Học viên</span>
                </div>
              ),
              value: 'student',
            },
            {
              label: (
                <div style={{ padding: '6px 0' }}>
                  <SolutionOutlined style={{ marginRight: 8, color: role === 'lecturer' ? token.colorText : undefined }} />
                  <span style={{ fontWeight: role === 'lecturer' ? 600 : 400 }}>Giảng viên</span>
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
              1. Thông tin tài khoản
            </Text>
            <Tag style={{ borderRadius: 9999, border: `1px solid ${token.colorBorder}` }}>
              Bắt buộc
            </Tag>
          </div>

          <Row gutter={[16, 0]}>
            <Col xs={24} md={12}>
              <Form.Item
                label={<Text strong>Họ và tên</Text>}
                name="full_name"
                rules={[
                  { required: true, message: 'Vui lòng nhập họ và tên' },
                  { min: 2, message: 'Họ và tên phải có ít nhất 2 ký tự' },
                ]}
              >
                <Input
                  size="large"
                  prefix={<UserOutlined style={{ color: token.colorTextSecondary }} />}
                  placeholder="Nguyễn Văn A"
                  style={{ borderRadius: token.borderRadius }}
                />
              </Form.Item>
            </Col>

            <Col xs={24} md={12}>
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
                label={<Text strong>Mật khẩu</Text>}
                name="password"
                rules={[
                  { required: true, message: 'Vui lòng nhập mật khẩu' },
                  { min: 8, message: 'Mật khẩu phải có ít nhất 8 ký tự' },
                ]}
              >
                <Input.Password
                  size="large"
                  prefix={<LockOutlined style={{ color: token.colorTextSecondary }} />}
                  placeholder="Ít nhất 8 ký tự"
                  autoComplete="new-password"
                  style={{ borderRadius: token.borderRadius }}
                />
              </Form.Item>
            </Col>

            <Col xs={24} md={12}>
              <Form.Item
                label={<Text strong>Xác nhận mật khẩu</Text>}
                name="confirmPassword"
                dependencies={['password']}
                rules={[
                  { required: true, message: 'Vui lòng xác nhận mật khẩu' },
                  ({ getFieldValue }) => ({
                    validator(_, value) {
                      if (!value || getFieldValue('password') === value) {
                        return Promise.resolve();
                      }
                      return Promise.reject(new Error('Mật khẩu không khớp!'));
                    },
                  }),
                ]}
              >
                <Input.Password
                  size="large"
                  prefix={<SafetyCertificateOutlined style={{ color: token.colorTextSecondary }} />}
                  placeholder="Nhập lại mật khẩu"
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
                2. Hồ sơ nghề nghiệp & chuyên môn giảng dạy
              </Text>
              <Tag
                style={{
                  backgroundColor: '#dcfff1',
                  borderColor: '#7ee2b8',
                  color: '#262626',
                  borderRadius: 9999,
                  fontWeight: 600,
                  fontSize: 11,
                }}
              >
                Dành cho giảng viên
              </Tag>
            </div>

            <Row gutter={[16, 0]}>
              <Col xs={24} md={12}>
                <Form.Item
                  label={<Text strong>Học vị / Trình độ cao nhất</Text>}
                  name="degree"
                  rules={[{ required: true, message: 'Vui lòng chọn trình độ của bạn' }]}
                >
                  <Select
                    size="large"
                    placeholder="Chọn trình độ"
                    style={{ width: '100%', borderRadius: token.borderRadius }}
                  >
                    <Option value="Bachelor's Degree">Cử nhân</Option>
                    <Option value="Engineer's Degree">Kỹ sư</Option>
                    <Option value="Master's Degree">Thạc sĩ</Option>
                    <Option value="Ph.D. / Doctorate">Tiến sĩ</Option>
                    <Option value="Professor / Associate Professor">Giáo sư / Phó giáo sư</Option>
                    <Option value="Industry Expert">Chuyên gia trong ngành</Option>
                  </Select>
                </Form.Item>
              </Col>

              <Col xs={24} md={12}>
                <Form.Item
                  label={<Text strong>Chuyên môn chính</Text>}
                  name="expertise"
                  rules={[{ required: true, message: 'Vui lòng nhập chuyên môn chính của bạn' }]}
                >
                  <Input
                    size="large"
                    placeholder="VD: Phát triển web Fullstack, AI, Điện toán đám mây..."
                    style={{ borderRadius: token.borderRadius }}
                  />
                </Form.Item>
              </Col>
            </Row>

            <Form.Item
              label={
                <Space size={4}>
                  <Text strong>CV / Hồ sơ năng lực / Liên kết LinkedIn</Text>
                  <Text type="secondary" style={{ fontSize: 12 }}>(Tùy chọn)</Text>
                </Space>
              }
              name="cv_url"
              rules={[{ type: 'url', message: 'Định dạng liên kết không hợp lệ (phải bắt đầu bằng http:// hoặc https://)' }]}
            >
              <Input
                size="large"
                prefix={<LinkOutlined style={{ color: token.colorTextSecondary }} />}
                placeholder="https://linkedin.com/in/... hoặc liên kết CV trên Google Drive"
                style={{ borderRadius: token.borderRadius }}
              />
            </Form.Item>

            <Form.Item
              label={
                <Space size={4}>
                  <Text strong>Chứng chỉ nghề nghiệp</Text>
                  <Text type="secondary" style={{ fontSize: 12 }}>(Tùy chọn)</Text>
                </Space>
              }
              name="certificates"
            >
              <Input
                size="large"
                placeholder="VD: AWS Solutions Architect, PMP, Google Cloud Professional..."
                style={{ borderRadius: token.borderRadius }}
              />
            </Form.Item>

            <Form.Item
              label={
                <Space size={4}>
                  <Text strong>Giới thiệu bản thân & kinh nghiệm giảng dạy</Text>
                  <Text type="secondary" style={{ fontSize: 12 }}>(Tùy chọn)</Text>
                </Space>
              }
              name="bio"
            >
              <Input.TextArea
                rows={3}
                placeholder="Tóm tắt ngắn gọn số năm kinh nghiệm, phương pháp giảng dạy và các dự án nổi bật của bạn..."
                style={{ borderRadius: token.borderRadius }}
              />
            </Form.Item>

            {/* Application Review Notice */}
            <div
              style={{
                backgroundColor: '#dcfff1', // Mint Wash
                border: '1px solid #7ee2b8', // Mint Edge
                borderRadius: 4,
                padding: '12px 16px',
                marginTop: 8,
              }}
            >
              <div style={{ display: 'flex', alignItems: 'flex-start', gap: 10 }}>
                <CheckCircleFilled style={{ color: token.colorSuccess, marginTop: 2, fontSize: 16 }} />
                <div style={{ fontSize: 13, color: '#262626', lineHeight: 1.5 }}>
                  <strong>Quy trình xét duyệt đơn:</strong> Sau khi đăng ký, hồ sơ của bạn sẽ được
                  hội đồng chuyên môn xác minh trong vòng <strong>24 giờ làm việc</strong> để cấp quyền
                  xuất bản khóa học. Bạn vẫn có thể đăng nhập ngay để khám phá không gian tạo khóa học.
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
                  : Promise.reject(new Error('Vui lòng chấp nhận Điều khoản dịch vụ để tiếp tục')),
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
            {role === 'lecturer' ? 'Gửi đơn đăng ký giảng viên' : 'Tạo tài khoản học viên'}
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
        <Text type="secondary">Đã có tài khoản? </Text>
        <Link
          to="/login"
          style={{
            color: token.colorText,
            fontWeight: 600,
            textDecoration: 'underline',
          }}
        >
          Đăng nhập tại đây
        </Link>
      </div>
    </Card>
  );
};

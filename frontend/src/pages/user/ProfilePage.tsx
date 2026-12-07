import React, { useState, useEffect } from 'react';
import {
  Card,
  Typography,
  Tabs,
  Form,
  Input,
  Button,
  Select,
  Row,
  Col,
  Avatar,
  Tag,
  Space,
  Alert,
  App,
  theme,
  Divider,
  Popconfirm,
} from 'antd';
import {
  UserOutlined,
  LockOutlined,
  SaveOutlined,
  MailOutlined,
  CheckCircleFilled,
  IdcardOutlined,
  SafetyCertificateOutlined,
  LinkOutlined,
  ClockCircleOutlined,
  ReloadOutlined,
} from '@ant-design/icons';
import { isAxiosError } from 'axios';
import { useAuth } from '../../context/useAuth';
import { updateProfileApi, changePasswordApi, reapplyLecturerApi } from '../../api/user.api';
import type { ApiResponse } from '../../types/api';
import type { UpdateProfileRequest, ChangePasswordRequest } from '../../types/user.types';

const { Title, Text, Paragraph } = Typography;
const { Option } = Select;

const ROLE_LABELS: Record<string, string> = {
  student: 'Học viên',
  lecturer: 'Giảng viên',
  admin: 'Quản trị viên',
};

interface ProfileFormValues {
  full_name: string;
  avatar_url?: string;
  degree?: string;
  expertise?: string;
  cv_url?: string;
  certificates?: string;
  bio?: string;
}

interface ChangePasswordFormValues {
  current_password: string;
  new_password: string;
  confirm_password?: string;
}

export const ProfilePage: React.FC = () => {
  const { token } = theme.useToken();
  const { user, setUser, refreshUser } = useAuth();
  const { message } = App.useApp();

  const [profileForm] = Form.useForm<ProfileFormValues>();
  const [passwordForm] = Form.useForm<ChangePasswordFormValues>();

  const [profileLoading, setProfileLoading] = useState(false);
  const [passwordLoading, setPasswordLoading] = useState(false);
  const [reapplying, setReapplying] = useState(false);
  const [profileError, setProfileError] = useState<string | null>(null);
  const [passwordError, setPasswordError] = useState<string | null>(null);

  // Always fetch latest profile data on mount to ensure lecturer status & credentials are in sync
  useEffect(() => {
    refreshUser();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Sync form initial values when user changes
  useEffect(() => {
    if (user) {
      profileForm.setFieldsValue({
        full_name: user.full_name,
        avatar_url: user.avatar_url || '',
        degree: user.teacher_profile?.degree || undefined,
        expertise: user.teacher_profile?.expertise || '',
        cv_url: user.teacher_profile?.cv_url || '',
        certificates: user.teacher_profile?.certificates || '',
        bio: user.teacher_profile?.bio || '',
      });
    }
  }, [user, profileForm]);

  // Handle Profile Update
  const handleUpdateProfile = async (values: ProfileFormValues) => {
    setProfileLoading(true);
    setProfileError(null);

    const payload: UpdateProfileRequest = {
      full_name: values.full_name.trim(),
      avatar_url: values.avatar_url?.trim() || null,
    };

    if (user?.role === 'lecturer' || !!user?.teacher_profile || !!user?.lecturer_request) {
      payload.degree = values.degree || null;
      payload.expertise = values.expertise?.trim() || null;
      payload.cv_url = values.cv_url?.trim() || null;
      payload.certificates = values.certificates?.trim() || null;
      payload.bio = values.bio?.trim() || null;
    }

    try {
      const response = await updateProfileApi(payload);
      if (response.success && response.data) {
        setUser(response.data);
        message.success('Cập nhật hồ sơ thành công!');
      }
    } catch (error: unknown) {
      let msg = 'Không thể cập nhật hồ sơ. Vui lòng thử lại.';
      if (isAxiosError<ApiResponse>(error)) {
        msg = error.response?.data?.message || error.message || msg;
      } else if (error instanceof Error) {
        msg = error.message;
      }
      setProfileError(msg);
    } finally {
      setProfileLoading(false);
    }
  };

  // Handle Change Password
  const handleChangePassword = async (values: ChangePasswordFormValues) => {
    setPasswordLoading(true);
    setPasswordError(null);

    const payload: ChangePasswordRequest = {
      current_password: values.current_password,
      new_password: values.new_password,
    };

    try {
      const response = await changePasswordApi(payload);
      if (response.success) {
        message.success('Đổi mật khẩu thành công! Vui lòng dùng mật khẩu mới cho lần đăng nhập sau.');
        passwordForm.resetFields();
      }
    } catch (error: unknown) {
      let msg = 'Không thể đổi mật khẩu. Vui lòng kiểm tra lại mật khẩu hiện tại.';
      if (isAxiosError<ApiResponse>(error)) {
        msg = error.response?.data?.message || error.message || msg;
      } else if (error instanceof Error) {
        msg = error.message;
      }
      setPasswordError(msg);
    } finally {
      setPasswordLoading(false);
    }
  };

  // Handle Lecturer Re-application
  const handleReapply = async () => {
    setReapplying(true);
    try {
      const response = await reapplyLecturerApi();
      if (response.success) {
        message.success('Đơn đăng ký của bạn đã được gửi lại để xét duyệt!');
        await refreshUser();
      }
    } catch (error: unknown) {
      let msg = 'Không thể gửi lại đơn đăng ký. Vui lòng thử lại.';
      if (isAxiosError<ApiResponse>(error)) {
        msg = error.response?.data?.message || error.message || msg;
      } else if (error instanceof Error) {
        msg = error.message;
      }
      message.error(msg);
    } finally {
      setReapplying(false);
    }
  };

  const avatarUrlWatch = Form.useWatch('avatar_url', profileForm);

  return (
    <div>
      {/* Header Banner */}
      <div style={{ marginBottom: 28 }}>
        <Title level={2} style={{ margin: '0 0 6px 0', letterSpacing: -0.5 }}>
          Cài đặt tài khoản
        </Title>
        <Paragraph type="secondary" style={{ margin: 0, fontSize: 15 }}>
          Quản lý hồ sơ cá nhân, thông tin chuyên môn và cài đặt bảo mật.
        </Paragraph>
      </div>

      {/* User Info Overview Card */}
      <Card
        style={{
          marginBottom: 24,
          backgroundColor: token.colorBgContainer,
          borderColor: token.colorBorder,
          borderRadius: token.borderRadiusLG,
          boxShadow: 'var(--shadow-hard)',
        }}
        styles={{ body: { padding: '24px 28px' } }}
      >
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 16 }}>
          <Space orientation="horizontal" size="middle" align="center">
            <Avatar
              size={64}
              src={avatarUrlWatch || user?.avatar_url || undefined}
              style={{
                backgroundColor: token.colorPrimary,
                color: token.colorText,
                fontSize: 26,
                fontWeight: 700,
                border: `2px solid ${token.colorBorder}`,
              }}
            >
              {user?.full_name?.charAt(0).toUpperCase() || 'U'}
            </Avatar>
            <div>
              <Space size={8} align="center">
                <Title level={4} style={{ margin: 0 }}>
                  {user?.full_name}
                </Title>
                <Tag
                  style={{
                    textTransform: 'uppercase',
                    fontWeight: 600,
                    borderRadius: 9999,
                    backgroundColor: token.colorBgLayout,
                    borderColor: token.colorBorder,
                  }}
                >
                  {user?.role && (ROLE_LABELS[user.role] ?? user.role)}
                </Tag>
                {user?.lecturer_request?.status === 'pending' && (
                  <Tag
                    icon={<ClockCircleOutlined />}
                    style={{
                      borderRadius: 9999,
                      backgroundColor: '#fef3c7',
                      color: '#b45309',
                      border: '1px solid #fcd34d',
                      fontWeight: 600,
                    }}
                  >
                    Ứng viên giảng viên (Chờ duyệt)
                  </Tag>
                )}
                {user?.lecturer_request?.status === 'rejected' && (
                  <Tag
                    style={{
                      borderRadius: 9999,
                      backgroundColor: '#fee2e2',
                      color: '#ef4444',
                      border: '1px solid #fca5a5',
                      fontWeight: 600,
                    }}
                  >
                    Đơn đăng ký bị từ chối
                  </Tag>
                )}
              </Space>
              <Text type="secondary" style={{ display: 'block', fontSize: 13, marginTop: 4 }}>
                <MailOutlined style={{ marginRight: 6 }} />
                {user?.email}
              </Text>
            </div>
          </Space>

          <Space size="small">
            <Tag color="success" icon={<CheckCircleFilled />} style={{ borderRadius: 9999, padding: '2px 10px' }}>
              Tài khoản đang hoạt động
            </Tag>
          </Space>
        </div>
      </Card>

      {/* Main Settings Tabs */}
      <Card
        style={{
          backgroundColor: token.colorBgContainer,
          borderColor: token.colorBorder,
          borderRadius: token.borderRadiusLG,
          boxShadow: 'var(--shadow-hard)',
        }}
        styles={{ body: { padding: '24px 28px' } }}
      >
        <Tabs
          defaultActiveKey="profile"
          items={[
            {
              key: 'profile',
              label: (
                <span>
                  <IdcardOutlined style={{ marginRight: 8 }} />
                  Hồ sơ cá nhân
                </span>
              ),
              children: (
                <div style={{ maxWidth: 720, paddingTop: 12 }}>
                  {profileError && (
                    <Alert
                      message={profileError}
                      type="error"
                      showIcon
                      style={{ marginBottom: 20 }}
                    />
                  )}

                {/* Lecturer Application Status Alerts */}
                {user?.lecturer_request?.status === 'pending' && (
                  <Alert
                    type="warning"
                    showIcon
                    icon={<ClockCircleOutlined />}
                    message="Đơn đăng ký giảng viên đang chờ xét duyệt"
                    description="Đơn đăng ký trở thành giảng viên của bạn đang được quản trị viên xem xét. Trong lúc chờ, bạn có thể xem lại và cập nhật thông tin chuyên môn bên dưới."
                    style={{
                      marginBottom: 20,
                      borderRadius: 6,
                      border: '1px solid #fcd34d',
                      backgroundColor: '#fffbeb',
                    }}
                  />
                )}

                {user?.lecturer_request?.status === 'rejected' && (
                  <Alert
                    type="error"
                    showIcon
                    message="Đơn đăng ký giảng viên bị từ chối"
                    description={
                      <div style={{ marginTop: 4 }}>
                        <div>
                          Đơn đăng ký trở thành giảng viên của bạn đã được xem xét nhưng chưa được chấp thuận ở thời điểm này.
                        </div>
                        {user.lecturer_request.note && (
                          <div
                            style={{
                              marginTop: 8,
                              padding: '8px 12px',
                              backgroundColor: 'rgba(239, 68, 68, 0.08)',
                              borderRadius: 4,
                              borderLeft: '3px solid #ef4444',
                              color: '#991b1b',
                              fontSize: 13,
                              fontWeight: 500,
                            }}
                          >
                            <strong>Phản hồi từ quản trị viên:</strong> {user.lecturer_request.note}
                          </div>
                        )}
                        <div
                          style={{
                            marginTop: 14,
                            paddingTop: 12,
                            borderTop: '1px dashed #fca5a5',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                            flexWrap: 'wrap',
                            gap: 12,
                          }}
                        >
                          <Text type="secondary" style={{ fontSize: 13 }}>
                            Vui lòng cập nhật thông tin chuyên môn và CV bên dưới, sau đó gửi lại đơn đăng ký.
                          </Text>
                          <Popconfirm
                            title="Gửi lại đơn đăng ký giảng viên"
                            description="Bạn đã cập nhật thông tin chuyên môn và CV bên dưới chưa? Nhấn xác nhận để gửi đơn đăng ký xét duyệt."
                            onConfirm={handleReapply}
                            okText="Đăng ký lại"
                            cancelText="Hủy"
                            okButtonProps={{
                              style: {
                                backgroundColor: '#262626',
                                borderColor: '#262626',
                                color: '#ffffff',
                              },
                            }}
                          >
                            <Button
                              type="primary"
                              loading={reapplying}
                              icon={<ReloadOutlined />}
                              style={{
                                backgroundColor: '#262626',
                                borderColor: '#262626',
                                color: '#fcfff7',
                                fontWeight: 600,
                                boxShadow: '2px 2px 0 0 #262626',
                              }}
                            >
                              Đăng ký lại làm giảng viên
                            </Button>
                          </Popconfirm>
                        </div>
                      </div>
                    }
                    style={{
                      marginBottom: 20,
                      borderRadius: 6,
                      border: '1px solid #fca5a5',
                      backgroundColor: '#fef2f2',
                    }}
                  />
                )}

                {/* Fallback for candidates whose request record might not have status synced yet */}
                {!user?.lecturer_request && user?.role !== 'lecturer' && !!user?.teacher_profile && (
                  <Alert
                    type="info"
                    showIcon
                    icon={<ClockCircleOutlined />}
                    message="Đơn đăng ký giảng viên đang chờ xét duyệt"
                    description="Đơn đăng ký trở thành giảng viên của bạn đang chờ quản trị viên xem xét. Bạn có thể xem lại và cập nhật thông tin chuyên môn bên dưới."
                    style={{ marginBottom: 20, borderRadius: 6 }}
                  />
                )}

                  <Form
                    form={profileForm}
                    layout="vertical"
                    onFinish={handleUpdateProfile}
                    requiredMark={false}
                  >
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
                          <Input size="large" prefix={<UserOutlined style={{ color: token.colorTextSecondary }} />} />
                        </Form.Item>
                      </Col>

                      <Col xs={24} md={12}>
                        <Form.Item label={<Text strong>Địa chỉ email</Text>}>
                          <Input
                            size="large"
                            value={user?.email}
                            disabled
                            prefix={<MailOutlined style={{ color: token.colorTextSecondary }} />}
                          />
                        </Form.Item>
                      </Col>
                    </Row>

                    <Form.Item
                      label={
                        <Space size={4}>
                          <Text strong>Đường dẫn ảnh đại diện</Text>
                          <Text type="secondary" style={{ fontSize: 12 }}>(Liên kết trực tiếp đến ảnh)</Text>
                        </Space>
                      }
                      name="avatar_url"
                      rules={[{ type: 'url', message: 'Vui lòng nhập đường dẫn ảnh hợp lệ (http:// hoặc https://)' }]}
                    >
                      <Input
                        size="large"
                        prefix={<LinkOutlined style={{ color: token.colorTextSecondary }} />}
                        placeholder="https://images.unsplash.com/... hoặc đường dẫn ảnh đại diện trên đám mây"
                      />
                    </Form.Item>

                    {/* Teacher profile section if role is lecturer or candidate */}
                    {(user?.role === 'lecturer' || !!user?.teacher_profile || !!user?.lecturer_request) && (
                      <>
                        <Divider titlePlacement="left" style={{ margin: '24px 0 20px 0' }}>
                          <Text strong style={{ fontSize: 14 }}>
                            Thông tin giảng dạy và học thuật
                          </Text>
                        </Divider>

                        <Row gutter={[16, 0]}>
                          <Col xs={24} md={12}>
                            <Form.Item
                              label={<Text strong>Học vị / Trình độ cao nhất</Text>}
                              name="degree"
                            >
                              <Select size="large" placeholder="Chọn học vị">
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
                            >
                              <Input size="large" placeholder="VD: AI, Fullstack, Cloud..." />
                            </Form.Item>
                          </Col>
                        </Row>

                        <Form.Item
                          label={
                            <Space size={4}>
                              <Text strong>Đường dẫn CV / Portfolio / LinkedIn</Text>
                              <Text type="secondary" style={{ fontSize: 12 }}>(Không bắt buộc)</Text>
                            </Space>
                          }
                          name="cv_url"
                          rules={[{ type: 'url', message: 'Định dạng đường dẫn không hợp lệ' }]}
                        >
                          <Input
                            size="large"
                            prefix={<LinkOutlined style={{ color: token.colorTextSecondary }} />}
                            placeholder="https://linkedin.com/in/..."
                          />
                        </Form.Item>

                        <Form.Item
                          label={
                            <Space size={4}>
                              <Text strong>Chứng chỉ chuyên môn</Text>
                              <Text type="secondary" style={{ fontSize: 12 }}>(Không bắt buộc)</Text>
                            </Space>
                          }
                          name="certificates"
                        >
                          <Input size="large" placeholder="VD: AWS Solutions Architect, PMP..." />
                        </Form.Item>

                        <Form.Item
                          label={
                            <Space size={4}>
                              <Text strong>Giới thiệu bản thân và kinh nghiệm giảng dạy</Text>
                              <Text type="secondary" style={{ fontSize: 12 }}>(Không bắt buộc)</Text>
                            </Space>
                          }
                          name="bio"
                        >
                          <Input.TextArea
                            rows={4}
                            placeholder="Mô tả ngắn gọn về nền tảng, phương pháp giảng dạy và thành tích của bạn..."
                          />
                        </Form.Item>
                      </>
                    )}

                    <Form.Item style={{ marginTop: 24 }}>
                      <Button
                        type="primary"
                        htmlType="submit"
                        size="large"
                        loading={profileLoading}
                        icon={<SaveOutlined />}
                        style={{ height: 44, padding: '0 28px', fontWeight: 600 }}
                      >
                        Lưu thay đổi hồ sơ
                      </Button>
                    </Form.Item>
                  </Form>
                </div>
              ),
            },
            {
              key: 'security',
              label: (
                <span>
                  <SafetyCertificateOutlined style={{ marginRight: 8 }} />
                  Bảo mật và mật khẩu
                </span>
              ),
              children: (
                <div style={{ maxWidth: 520, paddingTop: 12 }}>
                  {passwordError && (
                    <Alert
                      message={passwordError}
                      type="error"
                      showIcon
                      style={{ marginBottom: 20 }}
                    />
                  )}

                  <Form
                    form={passwordForm}
                    layout="vertical"
                    onFinish={handleChangePassword}
                    requiredMark={false}
                  >
                    <Form.Item
                      label={<Text strong>Mật khẩu hiện tại</Text>}
                      name="current_password"
                      rules={[{ required: true, message: 'Vui lòng nhập mật khẩu hiện tại' }]}
                    >
                      <Input.Password
                        size="large"
                        prefix={<LockOutlined style={{ color: token.colorTextSecondary }} />}
                        placeholder="••••••••"
                        autoComplete="current-password"
                      />
                    </Form.Item>

                    <Form.Item
                      label={<Text strong>Mật khẩu mới</Text>}
                      name="new_password"
                      rules={[
                        { required: true, message: 'Vui lòng nhập mật khẩu mới' },
                        { min: 8, message: 'Mật khẩu mới phải có ít nhất 8 ký tự' },
                      ]}
                    >
                      <Input.Password
                        size="large"
                        prefix={<LockOutlined style={{ color: token.colorTextSecondary }} />}
                        placeholder="Ít nhất 8 ký tự"
                        autoComplete="new-password"
                      />
                    </Form.Item>

                    <Form.Item
                      label={<Text strong>Xác nhận mật khẩu mới</Text>}
                      name="confirm_password"
                      dependencies={['new_password']}
                      rules={[
                        { required: true, message: 'Vui lòng xác nhận mật khẩu mới' },
                        ({ getFieldValue }) => ({
                          validator(_, value) {
                            if (!value || getFieldValue('new_password') === value) {
                              return Promise.resolve();
                            }
                            return Promise.reject(new Error('Mật khẩu xác nhận không khớp!'));
                          },
                        }),
                      ]}
                    >
                      <Input.Password
                        size="large"
                        prefix={<LockOutlined style={{ color: token.colorTextSecondary }} />}
                        placeholder="Nhập lại mật khẩu mới"
                        autoComplete="new-password"
                      />
                    </Form.Item>

                    <Form.Item style={{ marginTop: 24 }}>
                      <Button
                        type="primary"
                        htmlType="submit"
                        size="large"
                        loading={passwordLoading}
                        icon={<SaveOutlined />}
                        style={{ height: 44, padding: '0 28px', fontWeight: 600 }}
                      >
                        Cập nhật mật khẩu
                      </Button>
                    </Form.Item>
                  </Form>
                </div>
              ),
            },
          ]}
        />
      </Card>
    </div>
  );
};

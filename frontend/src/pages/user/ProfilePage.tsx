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
import { useTranslation } from 'react-i18next';
import { isAxiosError } from 'axios';
import { useAuth } from '../../context/useAuth';
import { updateProfileApi, changePasswordApi, reapplyLecturerApi } from '../../api/user.api';
import type { ApiResponse } from '../../types/api';
import type { UpdateProfileRequest, ChangePasswordRequest } from '../../types/user.types';

const { Title, Text, Paragraph } = Typography;
const { Option } = Select;

const ROLE_LABEL_KEYS: Record<string, string> = {
  student: 'common:role.student',
  lecturer: 'common:role.lecturer',
  admin: 'common:role.admin',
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
  const { t } = useTranslation('profile');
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
        message.success(t('messages.profileUpdated'));
      }
    } catch (error: unknown) {
      let msg = t('messages.profileUpdateError');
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
        message.success(t('messages.passwordChanged'));
        passwordForm.resetFields();
      }
    } catch (error: unknown) {
      let msg = t('messages.passwordChangeError');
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
        message.success(t('messages.reapplied'));
        await refreshUser();
      }
    } catch (error: unknown) {
      let msg = t('messages.reapplyError');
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
          {t('header.title')}
        </Title>
        <Paragraph type="secondary" style={{ margin: 0, fontSize: 15 }}>
          {t('header.subtitle')}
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
                color: 'var(--c-ink-fixed)',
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
                  {user?.role && (ROLE_LABEL_KEYS[user.role] ? t(ROLE_LABEL_KEYS[user.role]) : user.role)}
                </Tag>
                {user?.lecturer_request?.status === 'pending' && (
                  <Tag
                    icon={<ClockCircleOutlined />}
                    style={{
                      borderRadius: 9999,
                      backgroundColor: 'var(--c-warning-bg)',
                      color: 'var(--c-warning-text)',
                      border: '1px solid var(--c-warning-border)',
                      fontWeight: 600,
                    }}
                  >
                    {t('overview.applicantPending')}
                  </Tag>
                )}
                {user?.lecturer_request?.status === 'rejected' && (
                  <Tag
                    style={{
                      borderRadius: 9999,
                      backgroundColor: 'var(--c-danger-bg)',
                      color: '#ef4444',
                      border: '1px solid var(--c-danger-border)',
                      fontWeight: 600,
                    }}
                  >
                    {t('overview.applicationDeclined')}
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
              {t('overview.accountActive')}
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
                  {t('tabs.profile')}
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
                    message={t('alerts.pendingTitle')}
                    description={t('alerts.pendingDescription')}
                    style={{
                      marginBottom: 20,
                      borderRadius: 6,
                      border: '1px solid var(--c-warning-border)',
                      backgroundColor: 'var(--c-warning-bg)',
                    }}
                  />
                )}

                {user?.lecturer_request?.status === 'rejected' && (
                  <Alert
                    type="error"
                    showIcon
                    message={t('alerts.declinedTitle')}
                    description={
                      <div style={{ marginTop: 4 }}>
                        <div>
                          {t('alerts.declinedDescription')}
                        </div>
                        {user.lecturer_request.note && (
                          <div
                            style={{
                              marginTop: 8,
                              padding: '8px 12px',
                              backgroundColor: 'rgba(239, 68, 68, 0.08)',
                              borderRadius: 4,
                              borderLeft: '3px solid #ef4444',
                              color: 'var(--c-danger-text)',
                              fontSize: 13,
                              fontWeight: 500,
                            }}
                          >
                            <strong>{t('alerts.adminFeedback')}:</strong> {user.lecturer_request.note}
                          </div>
                        )}
                        <div
                          style={{
                            marginTop: 14,
                            paddingTop: 12,
                            borderTop: '1px dashed var(--c-danger-border)',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                            flexWrap: 'wrap',
                            gap: 12,
                          }}
                        >
                          <Text type="secondary" style={{ fontSize: 13 }}>
                            {t('alerts.reapplyHint')}
                          </Text>
                          <Popconfirm
                            title={t('alerts.reapplyConfirmTitle')}
                            description={t('alerts.reapplyConfirmDescription')}
                            onConfirm={handleReapply}
                            okText={t('alerts.reapplyOk')}
                            cancelText={t('common:actions.cancel')}
                            okButtonProps={{
                              style: {
                                backgroundColor: 'var(--c-ink-fixed)',
                                borderColor: 'var(--c-text)',
                                color: '#ffffff',
                              },
                            }}
                          >
                            <Button
                              type="primary"
                              loading={reapplying}
                              icon={<ReloadOutlined />}
                              style={{
                                backgroundColor: 'var(--c-ink-fixed)',
                                borderColor: 'var(--c-text)',
                                color: '#fcfff7',
                                fontWeight: 600,
                                boxShadow: '2px 2px 0 0 var(--c-shadow)',
                              }}
                            >
                              {t('alerts.reapplyButton')}
                            </Button>
                          </Popconfirm>
                        </div>
                      </div>
                    }
                    style={{
                      marginBottom: 20,
                      borderRadius: 6,
                      border: '1px solid var(--c-danger-border)',
                      backgroundColor: 'var(--c-danger-bg)',
                    }}
                  />
                )}

                {/* Fallback for candidates whose request record might not have status synced yet */}
                {!user?.lecturer_request && user?.role !== 'lecturer' && !!user?.teacher_profile && (
                  <Alert
                    type="info"
                    showIcon
                    icon={<ClockCircleOutlined />}
                    message={t('alerts.pendingTitle')}
                    description={t('alerts.awaitingDescription')}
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
                          label={<Text strong>{t('form.fullName')}</Text>}
                          name="full_name"
                          rules={[
                            { required: true, message: t('form.fullNameRequired') },
                            { min: 2, message: t('form.fullNameMin') },
                          ]}
                        >
                          <Input size="large" prefix={<UserOutlined style={{ color: token.colorTextSecondary }} />} />
                        </Form.Item>
                      </Col>

                      <Col xs={24} md={12}>
                        <Form.Item label={<Text strong>{t('form.email')}</Text>}>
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
                          <Text strong>{t('form.avatarUrl')}</Text>
                          <Text type="secondary" style={{ fontSize: 12 }}>({t('form.avatarUrlHint')})</Text>
                        </Space>
                      }
                      name="avatar_url"
                      rules={[{ type: 'url', message: t('form.avatarUrlInvalid') }]}
                    >
                      <Input
                        size="large"
                        prefix={<LinkOutlined style={{ color: token.colorTextSecondary }} />}
                        placeholder={t('form.avatarUrlPlaceholder')}
                      />
                    </Form.Item>

                    {/* Teacher profile section if role is lecturer or candidate */}
                    {(user?.role === 'lecturer' || !!user?.teacher_profile || !!user?.lecturer_request) && (
                      <>
                        <Divider titlePlacement="left" style={{ margin: '24px 0 20px 0' }}>
                          <Text strong style={{ fontSize: 14 }}>
                            {t('form.credentialsTitle')}
                          </Text>
                        </Divider>

                        <Row gutter={[16, 0]}>
                          <Col xs={24} md={12}>
                            <Form.Item
                              label={<Text strong>{t('form.degree')}</Text>}
                              name="degree"
                            >
                              <Select size="large" placeholder={t('form.degreePlaceholder')}>
                                <Option value="Bachelor's Degree">{t('form.degreeBachelor')}</Option>
                                <Option value="Engineer's Degree">{t('form.degreeEngineer')}</Option>
                                <Option value="Master's Degree">{t('form.degreeMaster')}</Option>
                                <Option value="Ph.D. / Doctorate">{t('form.degreeDoctorate')}</Option>
                                <Option value="Professor / Associate Professor">{t('form.degreeProfessor')}</Option>
                                <Option value="Industry Expert">{t('form.degreeIndustryExpert')}</Option>
                              </Select>
                            </Form.Item>
                          </Col>

                          <Col xs={24} md={12}>
                            <Form.Item
                              label={<Text strong>{t('form.expertise')}</Text>}
                              name="expertise"
                            >
                              <Input size="large" placeholder={t('form.expertisePlaceholder')} />
                            </Form.Item>
                          </Col>
                        </Row>

                        <Form.Item
                          label={
                            <Space size={4}>
                              <Text strong>{t('form.cvUrl')}</Text>
                              <Text type="secondary" style={{ fontSize: 12 }}>({t('form.optional')})</Text>
                            </Space>
                          }
                          name="cv_url"
                          rules={[{ type: 'url', message: t('form.cvUrlInvalid') }]}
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
                              <Text strong>{t('form.certificates')}</Text>
                              <Text type="secondary" style={{ fontSize: 12 }}>({t('form.optional')})</Text>
                            </Space>
                          }
                          name="certificates"
                        >
                          <Input size="large" placeholder={t('form.certificatesPlaceholder')} />
                        </Form.Item>

                        <Form.Item
                          label={
                            <Space size={4}>
                              <Text strong>{t('form.bio')}</Text>
                              <Text type="secondary" style={{ fontSize: 12 }}>({t('form.optional')})</Text>
                            </Space>
                          }
                          name="bio"
                        >
                          <Input.TextArea
                            rows={4}
                            placeholder={t('form.bioPlaceholder')}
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
                        {t('form.saveProfile')}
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
                  {t('tabs.security')}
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
                      label={<Text strong>{t('password.current')}</Text>}
                      name="current_password"
                      rules={[{ required: true, message: t('password.currentRequired') }]}
                    >
                      <Input.Password
                        size="large"
                        prefix={<LockOutlined style={{ color: token.colorTextSecondary }} />}
                        placeholder="••••••••"
                        autoComplete="current-password"
                      />
                    </Form.Item>

                    <Form.Item
                      label={<Text strong>{t('password.new')}</Text>}
                      name="new_password"
                      rules={[
                        { required: true, message: t('password.newRequired') },
                        { min: 8, message: t('password.newMin') },
                      ]}
                    >
                      <Input.Password
                        size="large"
                        prefix={<LockOutlined style={{ color: token.colorTextSecondary }} />}
                        placeholder={t('password.newPlaceholder')}
                        autoComplete="new-password"
                      />
                    </Form.Item>

                    <Form.Item
                      label={<Text strong>{t('password.confirm')}</Text>}
                      name="confirm_password"
                      dependencies={['new_password']}
                      rules={[
                        { required: true, message: t('password.confirmRequired') },
                        ({ getFieldValue }) => ({
                          validator(_, value) {
                            if (!value || getFieldValue('new_password') === value) {
                              return Promise.resolve();
                            }
                            return Promise.reject(new Error(t('password.mismatch')));
                          },
                        }),
                      ]}
                    >
                      <Input.Password
                        size="large"
                        prefix={<LockOutlined style={{ color: token.colorTextSecondary }} />}
                        placeholder={t('password.confirmPlaceholder')}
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
                        {t('password.update')}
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

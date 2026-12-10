import React, { useState, useEffect, useCallback } from 'react';
import {
  Table,
  Input,
  Select,
  Button,
  Space,
  Tag,
  Avatar,
  Typography,
  Card,
  Row,
  Col,
  Popconfirm,
  Tooltip,
  theme,
  App,
} from 'antd';
import type { ColumnsType, TablePaginationConfig } from 'antd/es/table';
import { BanIcon, BookOpenIcon, CircleCheckIcon, CrownIcon, GraduationCapIcon, RotateCwIcon, SearchIcon, UserIcon, UsersIcon } from "../../../components/icons";
import { isAxiosError } from 'axios';
import { Trans, useTranslation } from 'react-i18next';
import { getNumberLocale } from '../../../i18n';
import { useAuth } from '../../../context/useAuth';
import { getUsersListApi, updateUserStatusApi } from '../../../api/user.api';
import type { User, UserRole } from '../../../types/auth.types';
import type { UsersListQuery } from '../../../types/user.types';

const { Title, Text } = Typography;
const { Option } = Select;

export const UsersDirectoryTab: React.FC = () => {
  const { t } = useTranslation('adminUsers');
  const { token } = theme.useToken();
  const { user: currentUser } = useAuth();
  const { message } = App.useApp();

  // State danh sách người dùng & phân trang
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState<boolean>(false);
  const [pagination, setPagination] = useState<{
    page: number;
    limit: number;
    total: number;
  }>({
    page: 1,
    limit: 10,
    total: 0,
  });

  // State bộ lọc tìm kiếm
  const [searchKeyword, setSearchKeyword] = useState<string>('');
  const [roleFilter, setRoleFilter] = useState<UserRole | 'all'>('all');

  // State cập nhật trạng thái
  const [updatingUserId, setUpdatingUserId] = useState<string | null>(null);

  // Fetch danh sách người dùng
  const fetchUsers = useCallback(
    async (
      page = pagination.page,
      limit = pagination.limit,
      search = searchKeyword,
      role = roleFilter
    ) => {
      setLoading(true);
      try {
        const queryParams: UsersListQuery = {
          page,
          limit,
        };

        if (search.trim()) {
          queryParams.search = search.trim();
        }

        if (role !== 'all') {
          queryParams.role = role;
        }

        const res = await getUsersListApi(queryParams);
        if (res.success && res.data) {
          setUsers(res.data);
          if (res.pagination) {
            setPagination({
              page: res.pagination.page,
              limit: res.pagination.limit,
              total: res.pagination.total,
            });
          }
        }
      } catch (error) {
        if (isAxiosError(error) && error.response?.data?.message) {
          message.error(error.response.data.message);
        } else {
          message.error(t('directory.loadError'));
        }
      } finally {
        setLoading(false);
      }
    },
    [pagination.page, pagination.limit, searchKeyword, roleFilter, message, t]
  );

  useEffect(() => {
    let ignore = false;
    const run = async () => {
      await Promise.resolve();
      if (!ignore) {
        fetchUsers(1, pagination.limit, searchKeyword, roleFilter);
      }
    };
    void run();
    return () => {
      ignore = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [roleFilter]);

  const handleSearch = () => {
    fetchUsers(1, pagination.limit, searchKeyword, roleFilter);
  };

  const handleReset = () => {
    setSearchKeyword('');
    setRoleFilter('all');
    fetchUsers(1, pagination.limit, '', 'all');
  };

  const handleTableChange = (newPagination: TablePaginationConfig) => {
    const newPage = newPagination.current || 1;
    const newLimit = newPagination.pageSize || 10;
    fetchUsers(newPage, newLimit, searchKeyword, roleFilter);
  };

  const handleToggleStatus = async (userRecord: User) => {
    if (userRecord.id === currentUser?.id) {
      message.warning(t('directory.cannotDeactivateSelf'));
      return;
    }

    const nextStatus = !userRecord.is_active;
    setUpdatingUserId(userRecord.id);

    try {
      const res = await updateUserStatusApi(userRecord.id, nextStatus);
      if (res.success) {
        message.success(
          nextStatus
            ? t('directory.activated', { name: userRecord.full_name })
            : t('directory.deactivated', { name: userRecord.full_name })
        );
        // Cập nhật lại UI tại chỗ
        setUsers((prev) =>
          prev.map((u) => (u.id === userRecord.id ? { ...u, is_active: nextStatus } : u))
        );
      }
    } catch (error) {
      if (isAxiosError(error) && error.response?.data?.message) {
        message.error(error.response.data.message);
      } else {
        message.error(t('directory.updateStatusError'));
      }
    } finally {
      setUpdatingUserId(null);
    }
  };

  // Thống kê nhanh
  const stats = {
    total: pagination.total,
    active: users.filter((u) => u.is_active).length,
    lecturers: users.filter((u) => u.role === 'lecturer').length,
    students: users.filter((u) => u.role === 'student').length,
  };

  const renderRoleTag = (role: UserRole) => {
    switch (role) {
      case 'admin':
        return (
          <Tag
            icon={<CrownIcon />}
            style={{
              borderRadius: 9999,
              border: `1px solid ${token.colorText}`,
              backgroundColor: 'var(--c-warning-bg)',
              color: 'var(--c-warning-text)',
              fontWeight: 600,
              padding: '2px 10px',
            }}
          >
            {t('common:role.admin')}
          </Tag>
        );
      case 'lecturer':
        return (
          <Tag
            icon={<BookOpenIcon />}
            style={{
              borderRadius: 9999,
              border: `1px solid ${token.colorText}`,
              backgroundColor: 'var(--c-info-bg)',
              color: 'var(--c-info-text)',
              fontWeight: 600,
              padding: '2px 10px',
            }}
          >
            {t('common:role.lecturer')}
          </Tag>
        );
      case 'student':
      default:
        return (
          <Tag
            icon={<UserIcon />}
            style={{
              borderRadius: 9999,
              border: `1px solid ${token.colorBorder}`,
              backgroundColor: 'var(--c-surface-sunken)',
              color: token.colorTextSecondary,
              fontWeight: 500,
              padding: '2px 10px',
            }}
          >
            {t('common:role.student')}
          </Tag>
        );
    }
  };

  const columns: ColumnsType<User> = [
    {
      title: t('directory.columns.profile'),
      key: 'user',
      render: (_, record) => (
        <Space size="middle" align="center">
          <Avatar
            size={42}
            src={record.avatar_url}
            icon={<UserIcon />}
            style={{
              backgroundColor: token.colorPrimary,
              color: 'var(--c-ink-fixed)',
              fontWeight: 700,
              border: `1px solid ${token.colorBorder}`,
              boxShadow: '1px 1px 0 0 var(--c-shadow)',
            }}
          >
            {record.full_name?.charAt(0).toUpperCase()}
          </Avatar>
          <div>
            <Text strong style={{ fontSize: 15, color: token.colorText, display: 'block' }}>
              {record.full_name}
              {record.id === currentUser?.id && (
                <Tag
                  color="default"
                  style={{
                    marginLeft: 8,
                    fontSize: 12,
                    borderRadius: 9999,
                    border: `1px solid ${token.colorText}`,
                  }}
                >
                  {t('directory.you')}
                </Tag>
              )}
            </Text>
            <Text type="secondary" style={{ fontSize: 13 }}>
              {record.email}
            </Text>
          </div>
        </Space>
      ),
    },
    {
      title: t('directory.columns.role'),
      dataIndex: 'role',
      key: 'role',
      width: 140,
      render: (role: UserRole) => renderRoleTag(role),
    },
    {
      title: t('directory.columns.professionalInfo'),
      key: 'teacher_profile',
      width: 220,
      render: (_, record) => {
        if (record.role === 'lecturer' && record.teacher_profile) {
          const { degree, expertise } = record.teacher_profile;
          return (
            <div>
              {degree && (
                <Text strong style={{ fontSize: 13, display: 'block' }}>
                  {degree}
                </Text>
              )}
              {expertise ? (
                <Text type="secondary" style={{ fontSize: 12 }}>
                  {expertise}
                </Text>
              ) : (
                <Text type="secondary" style={{ fontSize: 12, fontStyle: 'italic' }}>
                  {t('directory.noExpertise')}
                </Text>
              )}
            </div>
          );
        }
        return (
          <Text type="secondary" style={{ fontSize: 12 }}>
            —
          </Text>
        );
      },
    },
    {
      title: t('directory.columns.joinedDate'),
      dataIndex: 'created_at',
      key: 'created_at',
      width: 130,
      render: (dateStr?: string) => {
        if (!dateStr) return '—';
        const d = new Date(dateStr);
        return (
          <Text style={{ fontSize: 13 }}>
            {d.toLocaleDateString(getNumberLocale(), {
              day: '2-digit',
              month: '2-digit',
              year: 'numeric',
            })}
          </Text>
        );
      },
    },
    {
      title: t('directory.columns.status'),
      dataIndex: 'is_active',
      key: 'is_active',
      width: 130,
      render: (isActive: boolean) =>
        isActive ? (
          <Tag
            icon={<CircleCheckIcon />}
            style={{
              backgroundColor: 'var(--c-success-bg)',
              color: 'var(--c-success-text)',
              border: '1px solid var(--c-success-border)',
              borderRadius: 9999,
              fontWeight: 600,
              padding: '2px 8px',
            }}
          >
            {t('directory.active')}
          </Tag>
        ) : (
          <Tag
            icon={<BanIcon />}
            style={{
              backgroundColor: 'var(--c-danger-bg)',
              color: 'var(--c-danger-text)',
              border: '1px solid var(--c-danger-border)',
              borderRadius: 9999,
              fontWeight: 600,
              padding: '2px 8px',
            }}
          >
            {t('directory.suspended')}
          </Tag>
        ),
    },
    {
      title: t('directory.columns.action'),
      key: 'action',
      width: 140,
      render: (_, record) => {
        const isSelf = record.id === currentUser?.id;
        const isUpdating = updatingUserId === record.id;
        const willActivate = !record.is_active;

        if (isSelf) {
          return (
            <Tooltip title={t('directory.cannotChangeOwnStatus')}>
              <Button size="small" disabled style={{ borderRadius: 4 }}>
                {t('directory.currentUser')}
              </Button>
            </Tooltip>
          );
        }

        return (
          <Popconfirm
            title={willActivate ? t('directory.confirm.activateTitle') : t('directory.confirm.deactivateTitle')}
            description={
              willActivate
                ? t('directory.confirm.activateDescription')
                : t('directory.confirm.deactivateDescription')
            }
            okText={willActivate ? t('directory.activate') : t('directory.deactivate')}
            cancelText={t('common:actions.cancel')}
            okButtonProps={{
              danger: !willActivate,
              style: willActivate
                ? {
                    backgroundColor: token.colorPrimary,
                    color: 'var(--c-ink-fixed)',
                    border: `1px solid ${token.colorText}`,
                    boxShadow: '1px 1px 0 0 var(--c-shadow)',
                  }
                : undefined,
            }}
            onConfirm={() => handleToggleStatus(record)}
          >
            <Button
              size="small"
              loading={isUpdating}
              danger={record.is_active}
              style={{
                borderRadius: 4,
                fontWeight: 600,
                ...(willActivate
                  ? {
                      borderColor: '#059669',
                      color: 'var(--c-success-text)',
                    }
                  : {}),
              }}
            >
              {willActivate ? t('directory.activate') : t('directory.deactivate')}
            </Button>
          </Popconfirm>
        );
      },
    },
  ];

  return (
    <div>
      {/* Metric Cards */}
      <Row gutter={[16, 16]} style={{ marginBottom: 24 }}>
        <Col xs={12} sm={6}>
          <Card
            bordered
            style={{
              borderRadius: 8,
              borderColor: token.colorBorder,
              boxShadow: '2px 2px 0 0 var(--c-shadow)',
              height: '100%',
            }}
            styles={{ body: { padding: '16px 20px' } }}
          >
            <Space direction="vertical" size={2}>
              <Text type="secondary" style={{ fontSize: 13, textTransform: 'uppercase' }}>
                <UsersIcon style={{ marginRight: 6 }} />
                {t('directory.metrics.total')}
              </Text>
              <Title level={3} style={{ margin: 0, fontSize: 28, color: token.colorText }}>
                {stats.total}
              </Title>
            </Space>
          </Card>
        </Col>
        <Col xs={12} sm={6}>
          <Card
            bordered
            style={{
              borderRadius: 8,
              borderColor: token.colorBorder,
              boxShadow: '2px 2px 0 0 var(--c-shadow)',
              height: '100%',
            }}
            styles={{ body: { padding: '16px 20px' } }}
          >
            <Space direction="vertical" size={2}>
              <Text type="secondary" style={{ fontSize: 13, textTransform: 'uppercase' }}>
                <CircleCheckIcon style={{ marginRight: 6 }} />
                {t('directory.metrics.activeInView')}
              </Text>
              <Title level={3} style={{ margin: 0, fontSize: 28, color: 'var(--c-success-text)' }}>
                {stats.active}
              </Title>
            </Space>
          </Card>
        </Col>
        <Col xs={12} sm={6}>
          <Card
            bordered
            style={{
              borderRadius: 8,
              borderColor: token.colorBorder,
              boxShadow: '2px 2px 0 0 var(--c-shadow)',
              height: '100%',
            }}
            styles={{ body: { padding: '16px 20px' } }}
          >
            <Space direction="vertical" size={2}>
              <Text type="secondary" style={{ fontSize: 13, textTransform: 'uppercase' }}>
                <GraduationCapIcon style={{ marginRight: 6 }} />
                {t('directory.metrics.lecturersInView')}
              </Text>
              <Title level={3} style={{ margin: 0, fontSize: 28, color: 'var(--c-indigo-text)' }}>
                {stats.lecturers}
              </Title>
            </Space>
          </Card>
        </Col>
        <Col xs={12} sm={6}>
          <Card
            bordered
            style={{
              borderRadius: 8,
              borderColor: token.colorBorder,
              boxShadow: '2px 2px 0 0 var(--c-shadow)',
              height: '100%',
            }}
            styles={{ body: { padding: '16px 20px' } }}
          >
            <Space direction="vertical" size={2}>
              <Text type="secondary" style={{ fontSize: 13, textTransform: 'uppercase' }}>
                <BookOpenIcon style={{ marginRight: 6 }} />
                {t('directory.metrics.studentsInView')}
              </Text>
              <Title level={3} style={{ margin: 0, fontSize: 28, color: token.colorText }}>
                {stats.students}
              </Title>
            </Space>
          </Card>
        </Col>
      </Row>

      {/* Filter and Table Container */}
      <Card
        bordered
        style={{
          borderRadius: 8,
          borderColor: token.colorBorder,
          boxShadow: '2px 2px 0 0 var(--c-shadow)',
          backgroundColor: token.colorBgContainer,
        }}
        styles={{ body: { padding: 24 } }}
      >
        {/* Filter Controls Toolbar */}
        <Row
          gutter={[16, 16]}
          justify="space-between"
          align="middle"
          style={{ marginBottom: 20 }}
        >
          <Col xs={24} md={16}>
            <Space wrap size="middle">
              <Input
                aria-label={t('directory.searchPlaceholder')}
                placeholder={t('directory.searchPlaceholder')}
                prefix={<SearchIcon style={{ color: token.colorTextSecondary }} />}
                value={searchKeyword}
                onChange={(e) => setSearchKeyword(e.target.value)}
                onPressEnter={handleSearch}
                style={{ width: 280, borderRadius: 4 }}
                allowClear
              />
              <Select
                aria-label={t('common:filters.role')}
                value={roleFilter}
                onChange={(val) => setRoleFilter(val)}
                style={{ width: 160, borderRadius: 4 }}
              >
                <Option value="all">{t('directory.roleFilter.all')}</Option>
                <Option value="student">{t('directory.roleFilter.student')}</Option>
                <Option value="lecturer">{t('directory.roleFilter.lecturer')}</Option>
                <Option value="admin">{t('directory.roleFilter.admin')}</Option>
              </Select>
              <Button
                type="primary"
                onClick={handleSearch}
                style={{
                  borderRadius: 4,
                  backgroundColor: token.colorPrimary,
                  color: 'var(--c-ink-fixed)',
                  border: `1px solid ${token.colorText}`,
                  boxShadow: '1px 1px 0 0 var(--c-shadow)',
                  fontWeight: 600,
                }}
              >
                {t('directory.filter')}
              </Button>
              {(searchKeyword || roleFilter !== 'all') && (
                <Button
                  icon={<RotateCwIcon />}
                  onClick={handleReset}
                  style={{ borderRadius: 4 }}
                >
                  {t('directory.reset')}
                </Button>
              )}
            </Space>
          </Col>
          <Col xs={24} md={8} style={{ textAlign: 'right' }}>
            <Text type="secondary" style={{ fontSize: 13 }}>
              <Trans
                i18nKey="directory.displaying"
                ns="adminUsers"
                values={{ shown: users.length, total: pagination.total }}
                components={{ bold: <Text strong /> }}
              />
            </Text>
          </Col>
        </Row>

        {/* Data Table */}
        <Table
          columns={columns}
          dataSource={users}
          rowKey="id"
          loading={loading}
          pagination={{
            current: pagination.page,
            pageSize: pagination.limit,
            total: pagination.total,
            showSizeChanger: true,
            pageSizeOptions: ['5', '10', '20', '50'],
            showTotal: (total, range) => t('directory.paginationTotal', {
              from: range[0],
              to: range[1],
              count: total,
            }),
          }}
          onChange={handleTableChange}
          scroll={{ x: 800 }}
          style={{
            border: `1px solid ${token.colorBorder}`,
            borderRadius: 6,
          }}
        />
      </Card>
    </div>
  );
};

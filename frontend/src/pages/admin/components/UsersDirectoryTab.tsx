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
import {
  UserOutlined,
  SearchOutlined,
  ReloadOutlined,
  CheckCircleOutlined,
  StopOutlined,
  ReadOutlined,
  CrownOutlined,
} from '@ant-design/icons';
import { isAxiosError } from 'axios';
import { useAuth } from '../../../context/useAuth';
import { getUsersListApi, updateUserStatusApi } from '../../../api/user.api';
import type { User, UserRole } from '../../../types/auth.types';
import type { UsersListQuery } from '../../../types/user.types';

const { Title, Text } = Typography;
const { Option } = Select;

export const UsersDirectoryTab: React.FC = () => {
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
          message.error('Không thể tải danh sách người dùng');
        }
      } finally {
        setLoading(false);
      }
    },
    [pagination.page, pagination.limit, searchKeyword, roleFilter, message]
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
      message.warning('Bạn không thể khóa tài khoản của chính mình');
      return;
    }

    const nextStatus = !userRecord.is_active;
    setUpdatingUserId(userRecord.id);

    try {
      const res = await updateUserStatusApi(userRecord.id, nextStatus);
      if (res.success) {
        message.success(
          nextStatus
            ? `Đã mở khóa người dùng "${userRecord.full_name}".`
            : `Đã khóa người dùng "${userRecord.full_name}".`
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
        message.error('Không thể cập nhật trạng thái người dùng');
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
            icon={<CrownOutlined />}
            style={{
              borderRadius: 9999,
              border: `1px solid ${token.colorText}`,
              backgroundColor: '#fef08a',
              color: '#713f12',
              fontWeight: 600,
              padding: '2px 10px',
            }}
          >
            Quản trị viên
          </Tag>
        );
      case 'lecturer':
        return (
          <Tag
            icon={<ReadOutlined />}
            style={{
              borderRadius: 9999,
              border: `1px solid ${token.colorText}`,
              backgroundColor: '#e0e7ff',
              color: '#3730a3',
              fontWeight: 600,
              padding: '2px 10px',
            }}
          >
            Giảng viên
          </Tag>
        );
      case 'student':
      default:
        return (
          <Tag
            icon={<UserOutlined />}
            style={{
              borderRadius: 9999,
              border: `1px solid ${token.colorBorder}`,
              backgroundColor: '#f5f5f5',
              color: token.colorTextSecondary,
              fontWeight: 500,
              padding: '2px 10px',
            }}
          >
            Học viên
          </Tag>
        );
    }
  };

  const columns: ColumnsType<User> = [
    {
      title: 'Hồ sơ người dùng',
      key: 'user',
      render: (_, record) => (
        <Space size="middle" align="center">
          <Avatar
            size={42}
            src={record.avatar_url}
            icon={<UserOutlined />}
            style={{
              backgroundColor: token.colorPrimary,
              color: token.colorText,
              fontWeight: 700,
              border: `1px solid ${token.colorBorder}`,
              boxShadow: '1px 1px 0 0 #262626',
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
                    fontSize: 11,
                    borderRadius: 9999,
                    border: `1px solid ${token.colorText}`,
                  }}
                >
                  Bạn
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
      title: 'Vai trò',
      dataIndex: 'role',
      key: 'role',
      width: 140,
      render: (role: UserRole) => renderRoleTag(role),
    },
    {
      title: 'Thông tin chuyên môn',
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
                  Chưa cung cấp chuyên môn
                </Text>
              )}
            </div>
          );
        }
        return (
          <Text type="secondary" style={{ fontSize: 12, color: token.colorTextDisabled }}>
            —
          </Text>
        );
      },
    },
    {
      title: 'Ngày tham gia',
      dataIndex: 'created_at',
      key: 'created_at',
      width: 130,
      render: (dateStr?: string) => {
        if (!dateStr) return '—';
        const d = new Date(dateStr);
        return (
          <Text style={{ fontSize: 13 }}>
            {d.toLocaleDateString('vi-VN', {
              day: '2-digit',
              month: '2-digit',
              year: 'numeric',
            })}
          </Text>
        );
      },
    },
    {
      title: 'Trạng thái',
      dataIndex: 'is_active',
      key: 'is_active',
      width: 130,
      render: (isActive: boolean) =>
        isActive ? (
          <Tag
            icon={<CheckCircleOutlined />}
            style={{
              backgroundColor: '#dcfff1',
              color: '#059669',
              border: '1px solid #7ee2b8',
              borderRadius: 9999,
              fontWeight: 600,
              padding: '2px 8px',
            }}
          >
            Hoạt động
          </Tag>
        ) : (
          <Tag
            icon={<StopOutlined />}
            style={{
              backgroundColor: '#fee2e2',
              color: '#ef4444',
              border: '1px solid #fca5a5',
              borderRadius: 9999,
              fontWeight: 600,
              padding: '2px 8px',
            }}
          >
            Bị khóa
          </Tag>
        ),
    },
    {
      title: 'Thao tác',
      key: 'action',
      width: 140,
      render: (_, record) => {
        const isSelf = record.id === currentUser?.id;
        const isUpdating = updatingUserId === record.id;
        const willActivate = !record.is_active;

        if (isSelf) {
          return (
            <Tooltip title="Bạn không thể thay đổi trạng thái tài khoản của chính mình">
              <Button size="small" disabled style={{ borderRadius: 4 }}>
                Người dùng hiện tại
              </Button>
            </Tooltip>
          );
        }

        return (
          <Popconfirm
            title={willActivate ? 'Mở khóa tài khoản này?' : 'Khóa tài khoản này?'}
            description={
              willActivate
                ? 'Người dùng sẽ có thể đăng nhập và sử dụng nền tảng.'
                : 'Người dùng sẽ tạm thời bị chặn đăng nhập.'
            }
            okText={willActivate ? 'Mở khóa' : 'Khóa'}
            cancelText="Hủy"
            okButtonProps={{
              danger: !willActivate,
              style: willActivate
                ? {
                    backgroundColor: token.colorPrimary,
                    color: token.colorText,
                    border: `1px solid ${token.colorText}`,
                    boxShadow: '1px 1px 0 0 #262626',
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
                      color: '#059669',
                    }
                  : {}),
              }}
            >
              {willActivate ? 'Mở khóa' : 'Khóa'}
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
              boxShadow: '2px 2px 0 0 #262626',
            }}
            styles={{ body: { padding: '16px 20px' } }}
          >
            <Space direction="vertical" size={2}>
              <Text type="secondary" style={{ fontSize: 13, textTransform: 'uppercase' }}>
                Tổng số tài khoản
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
              boxShadow: '2px 2px 0 0 #262626',
            }}
            styles={{ body: { padding: '16px 20px' } }}
          >
            <Space direction="vertical" size={2}>
              <Text type="secondary" style={{ fontSize: 13, textTransform: 'uppercase' }}>
                Đang hoạt động (trong danh sách)
              </Text>
              <Title level={3} style={{ margin: 0, fontSize: 28, color: '#059669' }}>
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
              boxShadow: '2px 2px 0 0 #262626',
            }}
            styles={{ body: { padding: '16px 20px' } }}
          >
            <Space direction="vertical" size={2}>
              <Text type="secondary" style={{ fontSize: 13, textTransform: 'uppercase' }}>
                Giảng viên (trong danh sách)
              </Text>
              <Title level={3} style={{ margin: 0, fontSize: 28, color: '#4f46e5' }}>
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
              boxShadow: '2px 2px 0 0 #262626',
            }}
            styles={{ body: { padding: '16px 20px' } }}
          >
            <Space direction="vertical" size={2}>
              <Text type="secondary" style={{ fontSize: 13, textTransform: 'uppercase' }}>
                Học viên (trong danh sách)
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
          boxShadow: '2px 2px 0 0 #262626',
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
                placeholder="Tìm theo tên hoặc email..."
                prefix={<SearchOutlined style={{ color: token.colorTextSecondary }} />}
                value={searchKeyword}
                onChange={(e) => setSearchKeyword(e.target.value)}
                onPressEnter={handleSearch}
                style={{ width: 280, borderRadius: 4 }}
                allowClear
              />
              <Select
                value={roleFilter}
                onChange={(val) => setRoleFilter(val)}
                style={{ width: 160, borderRadius: 4 }}
              >
                <Option value="all">Tất cả vai trò</Option>
                <Option value="student">Học viên</Option>
                <Option value="lecturer">Giảng viên</Option>
                <Option value="admin">Quản trị viên</Option>
              </Select>
              <Button
                type="primary"
                onClick={handleSearch}
                style={{
                  borderRadius: 4,
                  backgroundColor: token.colorPrimary,
                  color: token.colorText,
                  border: `1px solid ${token.colorText}`,
                  boxShadow: '1px 1px 0 0 #262626',
                  fontWeight: 600,
                }}
              >
                Lọc
              </Button>
              {(searchKeyword || roleFilter !== 'all') && (
                <Button
                  icon={<ReloadOutlined />}
                  onClick={handleReset}
                  style={{ borderRadius: 4 }}
                >
                  Đặt lại
                </Button>
              )}
            </Space>
          </Col>
          <Col xs={24} md={8} style={{ textAlign: 'right' }}>
            <Text type="secondary" style={{ fontSize: 13 }}>
              Hiển thị <Text strong>{users.length}</Text> / <Text strong>{pagination.total}</Text>{' '}
              tài khoản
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
            showTotal: (total, range) => `${range[0]}-${range[1]} / ${total} người dùng`,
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

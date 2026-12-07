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
  Modal,
  Drawer,
  theme,
  App,
  Descriptions,
} from 'antd';
import type { ColumnsType, TablePaginationConfig } from 'antd/es/table';
import { BanIcon, CheckIcon, CircleCheckIcon, CircleXIcon, ClockIcon, EyeIcon, FileTextIcon, Link2Icon, RotateCwIcon, SearchIcon, UserIcon } from "../../../components/icons";
import { isAxiosError } from 'axios';
import { Trans, useTranslation } from 'react-i18next';
import { getNumberLocale } from '../../../i18n';
import {
  getLecturerRequestsApi,
  getLecturerRequestsStatsApi,
  reviewLecturerRequestApi,
} from '../../../api/lecturer-request.api';
import type {
  LecturerRequest,
  LecturerRequestStatus,
  LecturerRequestsStats,
  LecturerRequestsQuery,
} from '../../../types/lecturer-request.types';

const { Title, Text, Paragraph } = Typography;
const { Option } = Select;
const { TextArea } = Input;

interface LecturerRequestsTabProps {
  onStatsChange?: () => void;
}

export const LecturerRequestsTab: React.FC<LecturerRequestsTabProps> = ({ onStatsChange }) => {
  const { t } = useTranslation('adminLecturerRequests');
  const { token } = theme.useToken();
  const { message } = App.useApp();

  // State danh sách đơn & phân trang
  const [requests, setRequests] = useState<LecturerRequest[]>([]);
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

  // State thống kê số lượng đơn
  const [stats, setStats] = useState<LecturerRequestsStats>({
    pending: 0,
    approved: 0,
    rejected: 0,
    total: 0,
  });

  // State bộ lọc tìm kiếm
  const [searchKeyword, setSearchKeyword] = useState<string>('');
  const [statusFilter, setStatusFilter] = useState<LecturerRequestStatus | 'all'>('pending');

  // State xử lý hành động duyệt/từ chối
  const [reviewingId, setReviewingId] = useState<string | null>(null);

  // State Modal từ chối (Nhập lý do)
  const [rejectModalOpen, setRejectModalOpen] = useState<boolean>(false);
  const [rejectTargetRequest, setRejectTargetRequest] = useState<LecturerRequest | null>(null);
  const [rejectNote, setRejectNote] = useState<string>('');
  const [submittingReject, setSubmittingReject] = useState<boolean>(false);

  // State Drawer xem chi tiết hồ sơ
  const [detailDrawerOpen, setDetailDrawerOpen] = useState<boolean>(false);
  const [selectedRequest, setSelectedRequest] = useState<LecturerRequest | null>(null);

  // Fetch thống kê
  const fetchStats = useCallback(async () => {
    try {
      const res = await getLecturerRequestsStatsApi();
      if (res.success && res.data) {
        setStats(res.data);
      }
    } catch {
      // Bỏ qua lỗi thống kê nhẹ
    }
  }, []);

  // Fetch danh sách đơn
  const fetchRequests = useCallback(
    async (
      page = pagination.page,
      limit = pagination.limit,
      search = searchKeyword,
      status = statusFilter
    ) => {
      setLoading(true);
      try {
        const queryParams: LecturerRequestsQuery = {
          page,
          limit,
        };

        if (search.trim()) {
          queryParams.search = search.trim();
        }

        if (status) {
          queryParams.status = status;
        }

        const res = await getLecturerRequestsApi(queryParams);
        if (res.success && res.data) {
          setRequests(res.data.items);
          if (res.data.pagination) {
            setPagination({
              page: res.data.pagination.page,
              limit: res.data.pagination.limit,
              total: res.data.pagination.total,
            });
          }
        }
      } catch (error) {
        if (isAxiosError(error) && error.response?.data?.message) {
          message.error(error.response.data.message);
        } else {
          message.error(t('loadError'));
        }
      } finally {
        setLoading(false);
      }
    },
    [pagination.page, pagination.limit, searchKeyword, statusFilter, message, t]
  );

  useEffect(() => {
    let ignore = false;
    const run = async () => {
      await Promise.resolve();
      if (!ignore) {
        fetchRequests(1, pagination.limit, searchKeyword, statusFilter);
        fetchStats();
      }
    };
    void run();
    return () => {
      ignore = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [statusFilter]);

  const handleSearch = () => {
    fetchRequests(1, pagination.limit, searchKeyword, statusFilter);
  };

  const handleReset = () => {
    setSearchKeyword('');
    setStatusFilter('pending');
    fetchRequests(1, pagination.limit, '', 'pending');
  };

  const handleTableChange = (newPagination: TablePaginationConfig) => {
    const newPage = newPagination.current || 1;
    const newLimit = newPagination.pageSize || 10;
    fetchRequests(newPage, newLimit, searchKeyword, statusFilter);
  };

  // 1. Phê duyệt đơn
  const handleApprove = async (record: LecturerRequest) => {
    setReviewingId(record.id);
    try {
      const res = await reviewLecturerRequestApi(record.id, {
        status: 'approved',
        note: t('approveDefaultNote'),
      });
      if (res.success) {
        message.success(t('approveSuccess', { name: record.candidate.full_name }));
        fetchRequests(pagination.page, pagination.limit, searchKeyword, statusFilter);
        fetchStats();
        if (onStatsChange) onStatsChange();
      }
    } catch (error) {
      if (isAxiosError(error) && error.response?.data?.message) {
        message.error(error.response.data.message);
      } else {
        message.error(t('approveError'));
      }
    } finally {
      setReviewingId(null);
    }
  };

  // 2. Mở Modal từ chối
  const handleOpenRejectModal = (record: LecturerRequest) => {
    setRejectTargetRequest(record);
    setRejectNote('');
    setRejectModalOpen(true);
  };

  // 3. Xác nhận từ chối đơn
  const handleConfirmReject = async () => {
    if (!rejectTargetRequest) return;
    setSubmittingReject(true);
    try {
      const res = await reviewLecturerRequestApi(rejectTargetRequest.id, {
        status: 'rejected',
        note: rejectNote.trim() || t('rejectDefaultNote'),
      });
      if (res.success) {
        message.info(t('rejectInfo', { name: rejectTargetRequest.candidate.full_name }));
        setRejectModalOpen(false);
        fetchRequests(pagination.page, pagination.limit, searchKeyword, statusFilter);
        fetchStats();
        if (onStatsChange) onStatsChange();
      }
    } catch (error) {
      if (isAxiosError(error) && error.response?.data?.message) {
        message.error(error.response.data.message);
      } else {
        message.error(t('rejectError'));
      }
    } finally {
      setSubmittingReject(false);
    }
  };

  // 4. Mở Drawer xem chi tiết hồ sơ
  const handleOpenDetail = (record: LecturerRequest) => {
    setSelectedRequest(record);
    setDetailDrawerOpen(true);
  };

  const renderStatusTag = (status: LecturerRequestStatus) => {
    switch (status) {
      case 'pending':
        return (
          <Tag
            icon={<ClockIcon />}
            style={{
              backgroundColor: 'var(--c-warning-bg)',
              color: 'var(--c-warning-text)',
              border: '1px solid var(--c-warning-border)',
              borderRadius: 9999,
              fontWeight: 600,
              padding: '2px 8px',
            }}
          >
            {t('status.pending')}
          </Tag>
        );
      case 'approved':
        return (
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
            {t('status.approved')}
          </Tag>
        );
      case 'rejected':
        return (
          <Tag
            icon={<CircleXIcon />}
            style={{
              backgroundColor: 'var(--c-danger-bg)',
              color: 'var(--c-danger-text)',
              border: '1px solid var(--c-danger-border)',
              borderRadius: 9999,
              fontWeight: 600,
              padding: '2px 8px',
            }}
          >
            {t('status.rejected')}
          </Tag>
        );
    }
  };

  const columns: ColumnsType<LecturerRequest> = [
    {
      title: t('columns.applicant'),
      key: 'applicant',
      minWidth: 250,
      render: (_, record) => (
        <Space size="middle" align="center">
          <Avatar
            size={42}
            src={record.candidate.avatar_url}
            icon={<UserIcon />}
            style={{
              backgroundColor: 'var(--c-info-bg)',
              color: 'var(--c-info-text)',
              fontWeight: 700,
              border: `1px solid ${token.colorBorder}`,
              boxShadow: '1px 1px 0 0 var(--c-shadow)',
            }}
          >
            {record.candidate.full_name?.charAt(0).toUpperCase()}
          </Avatar>
          <div>
            <Text strong style={{ fontSize: 15, color: token.colorText, display: 'block' }}>
              {record.candidate.full_name}
            </Text>
            <Text type="secondary" style={{ fontSize: 13 }}>
              {record.candidate.email}
            </Text>
          </div>
        </Space>
      ),
    },
    {
      title: t('columns.credentials'),
      key: 'credentials',
      width: 250,
      render: (_, record) => (
        <Space direction="vertical" size={2}>
          {record.candidate.degree ? (
            <Tag
              style={{
                borderRadius: 4,
                backgroundColor: token.colorBgLayout,
                borderColor: token.colorBorder,
                color: token.colorText,
                fontWeight: 600,
                fontSize: 12,
              }}
            >
              {record.candidate.degree}
            </Tag>
          ) : (
            <Text type="secondary" style={{ fontSize: 12 }}>
              {t('noDegree')}
            </Text>
          )}
          <Text type="secondary" style={{ fontSize: 12 }} ellipsis={{ tooltip: record.candidate.expertise || '' }}>
            {record.candidate.expertise || t('noExpertise')}
          </Text>
          {record.candidate.cv_url && (
            <Button
              type="link"
              size="small"
              icon={<FileTextIcon />}
              href={record.candidate.cv_url}
              target="_blank"
              rel="noopener noreferrer"
              style={{ padding: 0, height: 'auto', fontSize: 12, color: token.colorInfo }}
            >
              {t('viewCv')} <Link2Icon style={{ fontSize: 12 }} />
            </Button>
          )}
        </Space>
      ),
    },
    {
      title: t('columns.appliedDate'),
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
      title: t('columns.status'),
      dataIndex: 'status',
      key: 'status',
      width: 140,
      render: (status: LecturerRequestStatus) => renderStatusTag(status),
    },
    {
      title: t('columns.reviewAudit'),
      key: 'review_audit',
      width: 180,
      render: (_, record) => {
        if (record.status === 'pending') {
          return (
            <Text type="secondary" style={{ fontSize: 12, fontStyle: 'italic' }}>
              {t('awaitingDecision')}
            </Text>
          );
        }
        return (
          <Space direction="vertical" size={2}>
            <Text style={{ fontSize: 12 }}>
              {t('reviewedBy')} <Text strong>{record.reviewer?.full_name || t('common:role.admin')}</Text>
            </Text>
            {record.reviewed_at && (
              <Text type="secondary" style={{ fontSize: 12 }}>
                {new Date(record.reviewed_at).toLocaleDateString(getNumberLocale(), {
                  day: '2-digit',
                  month: '2-digit',
                  year: 'numeric',
                })}
              </Text>
            )}
            {record.note && (
              <Tooltip title={record.note}>
                <Text
                  type="secondary"
                  style={{ fontSize: 12, maxWidth: 160 }}
                  ellipsis
                >
                  "{record.note}"
                </Text>
              </Tooltip>
            )}
          </Space>
        );
      },
    },
    {
      title: t('columns.actions'),
      key: 'actions',
      width: 180,
      render: (_, record) => {
        const isActionLoading = reviewingId === record.id;
        const isPending = record.status === 'pending';

        return (
          <Space size="small">
            {/* View Full Profile */}
            <Tooltip title={t('actions.viewProfile')}>
              <Button
                aria-label={t('actions.viewProfile')}
                size="small"
                icon={<EyeIcon />}
                onClick={() => handleOpenDetail(record)}
                style={{ borderRadius: 4 }}
              />
            </Tooltip>

            {isPending && (
              <>
                {/* Approve */}
                <Popconfirm
                  title={t('approveConfirm.title')}
                  description={t('approveConfirm.listDescription')}
                  okText={t('approveConfirm.ok')}
                  cancelText={t('common:actions.cancel')}
                  okButtonProps={{
                    style: {
                      backgroundColor: token.colorPrimary,
                      color: 'var(--c-ink-fixed)',
                      border: `1px solid ${token.colorText}`,
                      boxShadow: '1px 1px 0 0 var(--c-shadow)',
                      fontWeight: 600,
                    },
                  }}
                  onConfirm={() => handleApprove(record)}
                >
                  <Tooltip title={t('actions.approveAndGrant')}>
                    <Button
                      aria-label={t('actions.approveAndGrant')}
                      size="small"
                      loading={isActionLoading}
                      icon={<CheckIcon />}
                      style={{
                        borderRadius: 4,
                        borderColor: '#059669',
                        color: 'var(--c-success-text)',
                        fontWeight: 600,
                      }}
                    />
                  </Tooltip>
                </Popconfirm>

                {/* Reject */}
                <Tooltip title={t('actions.reject')}>
                  <Button
                    aria-label={t('actions.reject')}
                    size="small"
                    danger
                    icon={<BanIcon />}
                    onClick={() => handleOpenRejectModal(record)}
                    style={{ borderRadius: 4 }}
                  />
                </Tooltip>
              </>
            )}
          </Space>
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
            }}
            styles={{ body: { padding: '16px 20px' } }}
          >
            <Space direction="vertical" size={2}>
              <Text type="secondary" style={{ fontSize: 13, textTransform: 'uppercase' }}>
                {t('status.pending')}
              </Text>
              <Title level={3} style={{ margin: 0, fontSize: 28, color: 'var(--c-warning-text)' }}>
                {stats.pending}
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
            }}
            styles={{ body: { padding: '16px 20px' } }}
          >
            <Space direction="vertical" size={2}>
              <Text type="secondary" style={{ fontSize: 13, textTransform: 'uppercase' }}>
                {t('status.approved')}
              </Text>
              <Title level={3} style={{ margin: 0, fontSize: 28, color: 'var(--c-success-text)' }}>
                {stats.approved}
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
            }}
            styles={{ body: { padding: '16px 20px' } }}
          >
            <Space direction="vertical" size={2}>
              <Text type="secondary" style={{ fontSize: 13, textTransform: 'uppercase' }}>
                {t('status.rejected')}
              </Text>
              <Title level={3} style={{ margin: 0, fontSize: 28, color: 'var(--c-danger-text)' }}>
                {stats.rejected}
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
            }}
            styles={{ body: { padding: '16px 20px' } }}
          >
            <Space direction="vertical" size={2}>
              <Text type="secondary" style={{ fontSize: 13, textTransform: 'uppercase' }}>
                {t('metrics.total')}
              </Text>
              <Title level={3} style={{ margin: 0, fontSize: 28, color: token.colorText }}>
                {stats.total}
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
                placeholder={t('searchPlaceholder')}
                prefix={<SearchIcon style={{ color: token.colorTextSecondary }} />}
                value={searchKeyword}
                onChange={(e) => setSearchKeyword(e.target.value)}
                onPressEnter={handleSearch}
                style={{ width: 280, borderRadius: 4 }}
                allowClear
              />
              <Select
                value={statusFilter}
                onChange={(val) => setStatusFilter(val)}
                style={{ width: 170, borderRadius: 4 }}
              >
                <Option value="pending">{t('filter.pendingOnly')}</Option>
                <Option value="approved">{t('status.approved')}</Option>
                <Option value="rejected">{t('status.rejected')}</Option>
                <Option value="all">{t('filter.all')}</Option>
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
                {t('filter.apply')}
              </Button>
              {(searchKeyword || statusFilter !== 'pending') && (
                <Button
                  icon={<RotateCwIcon />}
                  onClick={handleReset}
                  style={{ borderRadius: 4 }}
                >
                  {t('filter.reset')}
                </Button>
              )}
            </Space>
          </Col>
          <Col xs={24} md={8} style={{ textAlign: 'right' }}>
            <Text type="secondary" style={{ fontSize: 13 }}>
              <Trans
                i18nKey="displaying"
                ns="adminLecturerRequests"
                values={{ shown: requests.length, total: pagination.total }}
                components={{ bold: <Text strong /> }}
              />
            </Text>
          </Col>
        </Row>

        {/* Data Table */}
        <Table
          columns={columns}
          dataSource={requests}
          rowKey="id"
          loading={loading}
          pagination={{
            current: pagination.page,
            pageSize: pagination.limit,
            total: pagination.total,
            showSizeChanger: true,
            pageSizeOptions: ['5', '10', '20', '50'],
            showTotal: (total, range) => t('paginationTotal', {
              from: range[0],
              to: range[1],
              count: total,
            }),
          }}
          onChange={handleTableChange}
          scroll={{ x: 900 }}
          style={{
            border: `1px solid ${token.colorBorder}`,
            borderRadius: 6,
          }}
        />
      </Card>

      {/* Reject Modal with Note */}
      <Modal
        open={rejectModalOpen}
        title={
          <Space align="center">
            <BanIcon style={{ color: token.colorError }} />
            <Text strong>{t('rejectModal.title')}</Text>
          </Space>
        }
        onCancel={() => setRejectModalOpen(false)}
        footer={[
          <Button key="cancel" onClick={() => setRejectModalOpen(false)} style={{ borderRadius: 4 }}>
            {t('common:actions.cancel')}
          </Button>,
          <Button
            key="confirm"
            danger
            type="primary"
            loading={submittingReject}
            onClick={handleConfirmReject}
            style={{ borderRadius: 4, fontWeight: 600 }}
          >
            {t('rejectModal.confirm')}
          </Button>,
        ]}
        destroyOnClose
      >
        <Paragraph type="secondary" style={{ fontSize: 14, marginTop: 8 }}>
          <Trans
            i18nKey="rejectModal.confirmText"
            ns="adminLecturerRequests"
            values={{ name: rejectTargetRequest?.candidate.full_name }}
            components={{ candidate: <Text strong style={{ color: token.colorText }} /> }}
          />
        </Paragraph>
        <div style={{ marginTop: 16 }}>
          <Text strong style={{ fontSize: 13, display: 'block', marginBottom: 6 }}>
            {t('rejectModal.noteLabel')}
          </Text>
          <TextArea
            rows={3}
            placeholder={t('rejectModal.notePlaceholder')}
            value={rejectNote}
            onChange={(e) => setRejectNote(e.target.value)}
            style={{ borderRadius: 4 }}
            maxLength={1000}
            showCount
          />
        </div>
      </Modal>

      {/* Candidate Profile Details Drawer */}
      <Drawer
        open={detailDrawerOpen}
        title={
          <Space align="center">
            <UserIcon style={{ color: token.colorPrimary }} />
            <Text strong style={{ fontSize: 16 }}>
              {t('drawer.title')}
            </Text>
          </Space>
        }
        onClose={() => setDetailDrawerOpen(false)}
        width={520}
      >
        {selectedRequest && (
          <Space direction="vertical" size="large" style={{ width: '100%' }}>
            {/* Applicant Summary */}
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 16,
                padding: 16,
                backgroundColor: token.colorBgLayout,
                borderRadius: 8,
                border: `1px solid ${token.colorBorder}`,
              }}
            >
              <Avatar
                size={56}
                src={selectedRequest.candidate.avatar_url}
                icon={<UserIcon />}
                style={{
                  backgroundColor: 'var(--c-info-bg)',
                  color: 'var(--c-info-text)',
                  fontSize: 22,
                  fontWeight: 700,
                  boxShadow: '1px 1px 0 0 var(--c-shadow)',
                }}
              >
                {selectedRequest.candidate.full_name?.charAt(0).toUpperCase()}
              </Avatar>
              <div>
                <Title level={4} style={{ margin: 0, color: token.colorText }}>
                  {selectedRequest.candidate.full_name}
                </Title>
                <Text type="secondary" style={{ fontSize: 13 }}>
                  {selectedRequest.candidate.email}
                </Text>
                <div style={{ marginTop: 6 }}>
                  {renderStatusTag(selectedRequest.status)}
                </div>
              </div>
            </div>

            {/* Academic Information */}
            <Descriptions
              title={<Text strong style={{ fontSize: 14 }}>{t('drawer.academic')}</Text>}
              bordered
              column={1}
              size="small"
              styles={{ label: { width: 140, fontWeight: 600 } }}
            >
              <Descriptions.Item label={t('drawer.highestDegree')}>
                {selectedRequest.candidate.degree || '—'}
              </Descriptions.Item>
              <Descriptions.Item label={t('drawer.primaryExpertise')}>
                {selectedRequest.candidate.expertise || '—'}
              </Descriptions.Item>
              <Descriptions.Item label={t('drawer.certifications')}>
                {selectedRequest.candidate.certificates || '—'}
              </Descriptions.Item>
              <Descriptions.Item label={t('drawer.cvDocument')}>
                {selectedRequest.candidate.cv_url ? (
                  <Button
                    type="link"
                    icon={<FileTextIcon />}
                    href={selectedRequest.candidate.cv_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    style={{ padding: 0 }}
                  >
                    {t('drawer.openDocument')} <Link2Icon />
                  </Button>
                ) : (
                  <Text type="secondary">{t('drawer.noLink')}</Text>
                )}
              </Descriptions.Item>
            </Descriptions>

            {/* Biography */}
            <div>
              <Text strong style={{ fontSize: 14, display: 'block', marginBottom: 8 }}>
                {t('drawer.biography')}
              </Text>
              <Paragraph
                style={{
                  backgroundColor: token.colorBgLayout,
                  padding: 12,
                  borderRadius: 6,
                  border: `1px solid ${token.colorBorder}`,
                  fontSize: 13,
                  lineHeight: 1.6,
                }}
              >
                {selectedRequest.candidate.bio || t('drawer.noBiography')}
              </Paragraph>
            </div>

            {/* Application Audit */}
            <Descriptions
              title={<Text strong style={{ fontSize: 14 }}>{t('drawer.timeline')}</Text>}
              bordered
              column={1}
              size="small"
              styles={{ label: { width: 140, fontWeight: 600 } }}
            >
              <Descriptions.Item label={t('drawer.submittedOn')}>
                {new Date(selectedRequest.created_at).toLocaleString(getNumberLocale())}
              </Descriptions.Item>
              {selectedRequest.reviewed_at && (
                <Descriptions.Item label={t('drawer.reviewedOn')}>
                  {new Date(selectedRequest.reviewed_at).toLocaleString(getNumberLocale())}
                </Descriptions.Item>
              )}
              {selectedRequest.reviewer && (
                <Descriptions.Item label={t('drawer.reviewedBy')}>
                  {selectedRequest.reviewer.full_name} ({selectedRequest.reviewer.email})
                </Descriptions.Item>
              )}
              {selectedRequest.note && (
                <Descriptions.Item label={t('drawer.reviewNote')}>
                  {selectedRequest.note}
                </Descriptions.Item>
              )}
            </Descriptions>

            {/* Quick Actions at bottom of Drawer if still pending */}
            {selectedRequest.status === 'pending' && (
              <div style={{ display: 'flex', gap: 12, marginTop: 8 }}>
                <Popconfirm
                  title={t('approveConfirm.title')}
                  description={t('approveConfirm.drawerDescription')}
                  okText={t('approveConfirm.ok')}
                  cancelText={t('common:actions.cancel')}
                  onConfirm={() => {
                    handleApprove(selectedRequest);
                    setDetailDrawerOpen(false);
                  }}
                >
                  <Button
                    type="primary"
                    icon={<CheckIcon />}
                    style={{
                      flex: 1,
                      backgroundColor: token.colorPrimary,
                      color: 'var(--c-ink-fixed)',
                      border: `1px solid ${token.colorText}`,
                      boxShadow: '1px 1px 0 0 var(--c-shadow)',
                      fontWeight: 600,
                    }}
                  >
                    {t('drawer.approve')}
                  </Button>
                </Popconfirm>
                <Button
                  danger
                  icon={<BanIcon />}
                  onClick={() => {
                    setDetailDrawerOpen(false);
                    handleOpenRejectModal(selectedRequest);
                  }}
                  style={{ flex: 1, borderRadius: 4, fontWeight: 600 }}
                >
                  {t('drawer.reject')}
                </Button>
              </div>
            )}
          </Space>
        )}
      </Drawer>
    </div>
  );
};

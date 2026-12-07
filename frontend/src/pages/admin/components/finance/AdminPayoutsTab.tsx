import React, { useCallback, useEffect, useState } from 'react';
import {
  Table,
  Tag,
  Typography,
  Space,
  Select,
  Button,
  Modal,
  Form,
  Input,
  Alert,
  Divider,
  Popconfirm,
  App,
} from 'antd';
import type { ColumnsType } from 'antd/es/table';
import {
  CheckCircleOutlined,
  CloseCircleOutlined,
  QrcodeOutlined,
  ReloadOutlined,
  ThunderboltOutlined,
} from '@ant-design/icons';
import { isAxiosError } from 'axios';
import {
  completeAdminPayoutApi,
  generateAdminPayoutCycleApi,
  getAdminPayoutsApi,
  rejectAdminPayoutApi,
} from '../../../../api/revenue.api';
import type {
  PayoutRequestItem,
  PayoutStatus,
} from '../../../../types/revenue.types';

const { Text, Title } = Typography;

const PAYOUT_STATUS_TAG: Record<PayoutStatus, { color: string; label: string }> = {
  pending: { color: 'warning', label: 'Chờ xử lý' },
  completed: { color: 'success', label: 'Hoàn tất' },
  rejected: { color: 'error', label: 'Từ chối' },
  cancelled: { color: 'default', label: 'Đã hủy' },
};

interface AdminPayoutsTabProps {
  onPayoutUpdated?: () => void;
}

export const AdminPayoutsTab: React.FC<AdminPayoutsTabProps> = ({
  onPayoutUpdated,
}) => {
  const { message } = App.useApp();

  const [payouts, setPayouts] = useState<PayoutRequestItem[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [status, setStatus] = useState<PayoutStatus | undefined>(undefined);
  const [page, setPage] = useState<number>(1);
  const [total, setTotal] = useState<number>(0);

  const [selectedPayout, setSelectedPayout] = useState<PayoutRequestItem | null>(
    null
  );
  const [modalMode, setModalMode] = useState<'complete' | 'reject' | null>(null);
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [generatingCycle, setGeneratingCycle] = useState<boolean>(false);

  const [completeForm] = Form.useForm();
  const [rejectForm] = Form.useForm();

  const fetchPayouts = useCallback(async () => {
    setLoading(true);
    try {
      const res = await getAdminPayoutsApi({ page, limit: 10, status });
      if (res.success && res.data) {
        setPayouts(res.data);
        setTotal(res.pagination?.total || res.data.length);
      }
    } catch {
      message.error('Không thể tải danh sách yêu cầu chi trả');
    } finally {
      setLoading(false);
    }
  }, [page, status, message]);

  useEffect(() => {
    let ignore = false;
    const load = async () => {
      try {
        const res = await getAdminPayoutsApi({ page, limit: 10, status });
        if (!ignore && res.success && res.data) {
          setPayouts(res.data);
          setTotal(res.pagination?.total || res.data.length);
        }
      } catch {
        if (!ignore) message.error('Không thể tải danh sách yêu cầu chi trả');
      } finally {
        if (!ignore) setLoading(false);
      }
    };
    void load();
    return () => {
      ignore = true;
    };
  }, [page, status, message]);

  const handleCompleteSubmit = async (values: {
    transactionReference: string;
    adminNote?: string;
  }) => {
    if (!selectedPayout) return;
    setSubmitting(true);
    try {
      const res = await completeAdminPayoutApi(selectedPayout.id, {
        transactionReference: values.transactionReference.trim(),
        adminNote: values.adminNote?.trim() || undefined,
      });
      if (res.success) {
        message.success('Đã đánh dấu chi trả hoàn tất');
        setSelectedPayout(null);
        setModalMode(null);
        completeForm.resetFields();
        await fetchPayouts();
        if (onPayoutUpdated) onPayoutUpdated();
      }
    } catch (error: unknown) {
      if (isAxiosError(error) && error.response?.data?.message) {
        message.error(error.response.data.message);
      } else {
        message.error('Không thể hoàn tất yêu cầu chi trả');
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleRejectSubmit = async (values: { adminNote: string }) => {
    if (!selectedPayout) return;
    setSubmitting(true);
    try {
      const res = await rejectAdminPayoutApi(selectedPayout.id, {
        adminNote: values.adminNote.trim(),
      });
      if (res.success) {
        message.success('Đã từ chối yêu cầu chi trả và hoàn lại số dư cho giảng viên');
        setSelectedPayout(null);
        setModalMode(null);
        rejectForm.resetFields();
        await fetchPayouts();
        if (onPayoutUpdated) onPayoutUpdated();
      }
    } catch (error: unknown) {
      if (isAxiosError(error) && error.response?.data?.message) {
        message.error(error.response.data.message);
      } else {
        message.error('Không thể từ chối yêu cầu chi trả');
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleGenerateCycle = async () => {
    setGeneratingCycle(true);
    try {
      const res = await generateAdminPayoutCycleApi();
      if (res.success && res.data) {
        const d = res.data;
        if (d.createdCount > 0) {
          message.success(
            `Đã tạo ${d.createdCount} khoản chi trả cho kỳ ${d.cycleMonth}, tổng cộng ${d.totalAmount.toLocaleString('vi-VN')} ₫.`
          );
        } else {
          message.info(
            `Không có số dư đủ điều kiện mới cho kỳ ${d.cycleMonth}${
              d.skippedMissingBankCount > 0
                ? ` (${d.skippedMissingBankCount} giảng viên chưa có tài khoản ngân hàng)`
                : ''
            }.`
          );
        }
        await fetchPayouts();
        if (onPayoutUpdated) onPayoutUpdated();
      }
    } catch (error: unknown) {
      if (isAxiosError(error) && error.response?.data?.message) {
        message.error(error.response.data.message);
      } else {
        message.error('Không thể chạy kỳ chi trả hằng tháng');
      }
    } finally {
      setGeneratingCycle(false);
    }
  };

  const formatVnd = (v: number) => `${v.toLocaleString('vi-VN')} ₫`;

  const columns: ColumnsType<PayoutRequestItem> = [
    {
      title: 'Kỳ chi trả',
      dataIndex: 'cycleMonth',
      render: (cycle: string | null | undefined) =>
        cycle ? (
          <Tag color="blue" style={{ borderRadius: 9999, fontWeight: 600 }}>
            {cycle}
          </Tag>
        ) : (
          <Text type="secondary">Thủ công</Text>
        ),
    },
    {
      title: 'Giảng viên',
      render: (_, r) => (
        <Space direction="vertical" size={0}>
          <Text strong>{r.lecturer?.fullName || 'Giảng viên'}</Text>
          <Text type="secondary" style={{ fontSize: 12 }}>
            {r.lecturer?.email}
          </Text>
        </Space>
      ),
    },
    {
      title: 'Số tiền',
      dataIndex: 'amount',
      align: 'right',
      render: (v: number) => (
        <Text strong style={{ color: '#059669' }}>
          {formatVnd(v)}
        </Text>
      ),
    },
    {
      title: 'Ngân hàng nhận',
      render: (_, r) => (
        <Space direction="vertical" size={0}>
          <Text strong>
            {r.bankName} · {r.bankAccountNumber}
          </Text>
          <Text type="secondary" style={{ fontSize: 12 }}>
            {r.bankAccountName} · Nội dung CK: <Text code>{r.transferContent}</Text>
          </Text>
        </Space>
      ),
    },
    {
      title: 'Trạng thái',
      dataIndex: 'status',
      render: (st: PayoutStatus) => {
        const cfg = PAYOUT_STATUS_TAG[st];
        return (
          <Tag color={cfg.color} style={{ borderRadius: 9999, fontWeight: 600 }}>
            {cfg.label}
          </Tag>
        );
      },
    },
    {
      title: 'Ngày tạo',
      dataIndex: 'createdAt',
      render: (d: string) => new Date(d).toLocaleString('vi-VN'),
    },
    {
      title: 'Thao tác',
      align: 'right',
      render: (_, r) =>
        r.status === 'pending' ? (
          <Space>
            <Button
              size="small"
              type="primary"
              icon={<QrcodeOutlined />}
              onClick={() => {
                setSelectedPayout(r);
                setModalMode('complete');
              }}
              style={{
                backgroundColor: '#a3e635',
                borderColor: '#262626',
                color: '#262626',
                fontWeight: 600,
                borderRadius: 4,
              }}
            >
              Thanh toán & Duyệt
            </Button>
            <Button
              size="small"
              danger
              icon={<CloseCircleOutlined />}
              onClick={() => {
                setSelectedPayout(r);
                setModalMode('reject');
              }}
              style={{ borderRadius: 4 }}
            >
              Từ chối
            </Button>
          </Space>
        ) : (
          <Space direction="vertical" size={0} style={{ textAlign: 'right' }}>
            {r.transactionReference && <Text code>{r.transactionReference}</Text>}
            {r.adminNote && (
              <Text type="secondary" style={{ fontSize: 12 }}>
                {r.adminNote}
              </Text>
            )}
          </Space>
        ),
    },
  ];

  return (
    <div>
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          marginBottom: 16,
          flexWrap: 'wrap',
          gap: 12,
        }}
      >
        <Select
          allowClear
          placeholder="Lọc theo trạng thái"
          style={{ width: 200 }}
          value={status}
          onChange={(val) => {
            setStatus(val);
            setPage(1);
          }}
          options={[
            { value: 'pending', label: 'Chờ xử lý' },
            { value: 'completed', label: 'Hoàn tất' },
            { value: 'rejected', label: 'Từ chối' },
            { value: 'cancelled', label: 'Đã hủy' },
          ]}
        />

        <Space>
          <Popconfirm
            title="Chạy kỳ chi trả hằng tháng ngay bây giờ?"
            description="Tất cả giảng viên có số dư khả dụng từ mức tối thiểu trở lên và có tài khoản ngân hàng hợp lệ sẽ được đưa vào danh sách chi trả."
            onConfirm={() => void handleGenerateCycle()}
            okText="Chạy kỳ chi trả"
            cancelText="Hủy"
          >
            <Button
              type="primary"
              icon={<ThunderboltOutlined />}
              loading={generatingCycle}
              style={{
                backgroundColor: '#a3e635',
                borderColor: '#262626',
                color: '#262626',
                fontWeight: 700,
                borderRadius: 4,
                boxShadow: '2px 2px 0 0 #262626',
              }}
            >
              Chạy kỳ chi trả (ngày 10)
            </Button>
          </Popconfirm>
          <Button
            icon={<ReloadOutlined />}
            onClick={() => void fetchPayouts()}
            style={{ borderRadius: 4 }}
          >
            Làm mới
          </Button>
        </Space>
      </div>

      <Table
        rowKey="id"
        columns={columns}
        dataSource={payouts}
        loading={loading}
        scroll={{ x: 920 }}
        pagination={{
          current: page,
          pageSize: 10,
          total,
          onChange: (nextPage) => setPage(nextPage),
        }}
      />

      <Modal
        open={modalMode === 'complete' && !!selectedPayout}
        onCancel={() => {
          setModalMode(null);
          setSelectedPayout(null);
        }}
        footer={null}
        width={520}
        title={
          <Space>
            <CheckCircleOutlined style={{ color: '#059669' }} />
            <span>Quét VietQR để chi trả cho giảng viên</span>
          </Space>
        }
      >
        {selectedPayout && (
          <div>
            <Alert
              type="info"
              showIcon
              message="Quét mã VietQR bên dưới bằng ứng dụng ngân hàng để chuyển đúng số tiền, sau đó nhập mã giao dịch ngân hàng để hoàn tất."
              style={{ marginBottom: 16, borderRadius: 6 }}
            />

            <div
              style={{
                textAlign: 'center',
                background: '#fcfff7',
                border: '1.5px solid #262626',
                borderRadius: 8,
                padding: 16,
                marginBottom: 16,
              }}
            >
              <img
                src={selectedPayout.vietqrUrl}
                alt="VietQR chi trả"
                style={{
                  maxWidth: 260,
                  width: '100%',
                  borderRadius: 8,
                  border: '1px solid #e5e5e5',
                  background: '#ffffff',
                }}
              />
              <Title level={4} style={{ margin: '10px 0 2px 0', color: '#059669' }}>
                {formatVnd(selectedPayout.amount)}
              </Title>
              <Text strong>
                {selectedPayout.bankName} · {selectedPayout.bankAccountNumber}
              </Text>
              <br />
              <Text type="secondary">
                {selectedPayout.bankAccountName} · Nội dung CK:{' '}
                <Text code>{selectedPayout.transferContent}</Text>
              </Text>
            </div>

            <Divider style={{ margin: '12px 0' }} />

            <Form
              form={completeForm}
              layout="vertical"
              onFinish={handleCompleteSubmit}
            >
              <Form.Item
                name="transactionReference"
                label="Mã giao dịch ngân hàng"
                rules={[
                  { required: true, message: 'Vui lòng nhập mã giao dịch ngân hàng' },
                ]}
              >
                <Input placeholder="Ví dụ: FT261123998811" style={{ borderRadius: 4 }} />
              </Form.Item>
              <Form.Item name="adminNote" label="Ghi chú đối soát (không bắt buộc)">
                <Input.TextArea rows={2} placeholder="Ví dụ: Chuyển khoản qua VCB" />
              </Form.Item>
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
                <Button
                  onClick={() => {
                    setModalMode(null);
                    setSelectedPayout(null);
                  }}
                  style={{ borderRadius: 4 }}
                >
                  Đóng
                </Button>
                <Button
                  type="primary"
                  htmlType="submit"
                  loading={submitting}
                  style={{
                    backgroundColor: '#a3e635',
                    borderColor: '#262626',
                    color: '#262626',
                    fontWeight: 700,
                    borderRadius: 4,
                  }}
                >
                  Xác nhận đã chuyển khoản
                </Button>
              </div>
            </Form>
          </div>
        )}
      </Modal>

      <Modal
        open={modalMode === 'reject' && !!selectedPayout}
        onCancel={() => {
          setModalMode(null);
          setSelectedPayout(null);
        }}
        footer={null}
        title={
          <Space>
            <CloseCircleOutlined style={{ color: '#ef4444' }} />
            <span>Từ chối yêu cầu chi trả</span>
          </Space>
        }
      >
        {selectedPayout && (
          <Form form={rejectForm} layout="vertical" onFinish={handleRejectSubmit}>
            <Alert
              type="warning"
              showIcon
              message={`${formatVnd(selectedPayout.amount)} sẽ được hoàn lại vào số dư khả dụng của ${selectedPayout.lecturer?.fullName || 'giảng viên'}.`}
              style={{ marginBottom: 16, borderRadius: 6 }}
            />
            <Form.Item
              name="adminNote"
              label="Lý do từ chối"
              rules={[
                { required: true, message: 'Vui lòng nhập lý do từ chối' },
                { min: 3, message: 'Lý do phải có ít nhất 3 ký tự' },
              ]}
            >
              <Input.TextArea
                rows={3}
                placeholder="Ví dụ: Tên chủ tài khoản ngân hàng không khớp..."
              />
            </Form.Item>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
              <Button
                onClick={() => {
                  setModalMode(null);
                  setSelectedPayout(null);
                }}
                style={{ borderRadius: 4 }}
              >
                Đóng
              </Button>
              <Button
                danger
                type="primary"
                htmlType="submit"
                loading={submitting}
                style={{ borderRadius: 4 }}
              >
                Xác nhận từ chối
              </Button>
            </div>
          </Form>
        )}
      </Modal>
    </div>
  );
};

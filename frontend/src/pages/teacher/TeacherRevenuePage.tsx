import React, { useCallback, useEffect, useState } from 'react';
import {
  Row,
  Col,
  Card,
  Typography,
  Tabs,
  Table,
  Tag,
  Button,
  Space,
  Alert,
  Skeleton,
  theme,
  App,
} from 'antd';
import type { ColumnsType } from 'antd/es/table';
import {
  DollarOutlined,
  WalletOutlined,
  BankOutlined,
  HistoryOutlined,
  ReloadOutlined,
  RiseOutlined,
  CheckCircleOutlined,
  CalendarOutlined,
} from '@ant-design/icons';
import {
  getLecturerPaidOrdersApi,
  getLecturerPayoutsApi,
  getLecturerRevenueOverviewApi,
  getLecturerTransactionsApi,
} from '../../api/revenue.api';
import type {
  BankAccountInfo,
  LecturerPaidOrderItem,
  LecturerRevenueOverview,
  PayoutRequestItem,
  PayoutStatus,
  WalletTransactionItem,
  WalletTxType,
} from '../../types/revenue.types';
import { BankAccountFormCard } from './components/BankAccountFormCard';

const { Title, Text } = Typography;

const PAYOUT_STATUS_TAG: Record<PayoutStatus, { color: string; label: string }> = {
  pending: { color: 'warning', label: 'Chờ chuyển khoản' },
  completed: { color: 'success', label: 'Đã chi trả' },
  rejected: { color: 'error', label: 'Đã từ chối' },
  cancelled: { color: 'default', label: 'Đã hủy' },
};

const TX_TYPE_TAG: Record<WalletTxType, { color: string; label: string }> = {
  course_sale: { color: 'success', label: 'Bán khóa học' },
  payout_hold: { color: 'warning', label: 'Tạm giữ quyết toán hàng tháng' },
  payout_completed: { color: 'blue', label: 'Chi trả hoàn tất' },
  payout_refund: { color: 'cyan', label: 'Hoàn lại số dư' },
  adjustment: { color: 'purple', label: 'Điều chỉnh' },
};

export const TeacherRevenuePage: React.FC = () => {
  const { token } = theme.useToken();
  const { message } = App.useApp();

  const [overview, setOverview] = useState<LecturerRevenueOverview | null>(null);
  const [orders, setOrders] = useState<LecturerPaidOrderItem[]>([]);
  const [ordersTotal, setOrdersTotal] = useState<number>(0);
  const [ordersPage, setOrdersPage] = useState<number>(1);

  const [payouts, setPayouts] = useState<PayoutRequestItem[]>([]);
  const [payoutsTotal, setPayoutsTotal] = useState<number>(0);
  const [payoutsPage, setPayoutsPage] = useState<number>(1);

  const [transactions, setTransactions] = useState<WalletTransactionItem[]>([]);
  const [txTotal, setTxTotal] = useState<number>(0);
  const [txPage, setTxPage] = useState<number>(1);

  const [loading, setLoading] = useState<boolean>(true);
  const [activeTab, setActiveTab] = useState<string>('orders');

  const loadAll = useCallback(
    async (oPage = ordersPage, pPage = payoutsPage, tPage = txPage) => {
      try {
        const [ovRes, ordRes, payRes, txRes] = await Promise.all([
          getLecturerRevenueOverviewApi(),
          getLecturerPaidOrdersApi({ page: oPage, limit: 10 }),
          getLecturerPayoutsApi({ page: pPage, limit: 10 }),
          getLecturerTransactionsApi({ page: tPage, limit: 10 }),
        ]);

        if (ovRes.success && ovRes.data) setOverview(ovRes.data);
        if (ordRes.success && ordRes.data) {
          setOrders(ordRes.data);
          setOrdersTotal(ordRes.pagination?.total || ordRes.data.length);
        }
        if (payRes.success && payRes.data) {
          setPayouts(payRes.data);
          setPayoutsTotal(payRes.pagination?.total || payRes.data.length);
        }
        if (txRes.success && txRes.data) {
          setTransactions(txRes.data);
          setTxTotal(txRes.pagination?.total || txRes.data.length);
        }
      } catch {
        message.error('Không thể tải dữ liệu doanh thu giảng viên');
      } finally {
        setLoading(false);
      }
    },
    [ordersPage, payoutsPage, txPage, message]
  );

  useEffect(() => {
    let ignore = false;
    const init = async () => {
      try {
        const [ovRes, ordRes, payRes, txRes] = await Promise.all([
          getLecturerRevenueOverviewApi(),
          getLecturerPaidOrdersApi({ page: 1, limit: 10 }),
          getLecturerPayoutsApi({ page: 1, limit: 10 }),
          getLecturerTransactionsApi({ page: 1, limit: 10 }),
        ]);
        if (ignore) return;
        if (ovRes.success && ovRes.data) setOverview(ovRes.data);
        if (ordRes.success && ordRes.data) {
          setOrders(ordRes.data);
          setOrdersTotal(ordRes.pagination?.total || ordRes.data.length);
        }
        if (payRes.success && payRes.data) {
          setPayouts(payRes.data);
          setPayoutsTotal(payRes.pagination?.total || payRes.data.length);
        }
        if (txRes.success && txRes.data) {
          setTransactions(txRes.data);
          setTxTotal(txRes.pagination?.total || txRes.data.length);
        }
      } catch {
        if (!ignore) message.error('Không thể tải dữ liệu doanh thu');
      } finally {
        if (!ignore) setLoading(false);
      }
    };
    void init();
    return () => {
      ignore = true;
    };
  }, [message]);

  const formatVnd = (val: number) => `${val.toLocaleString('vi-VN')} ₫`;

  const cardStyle: React.CSSProperties = {
    borderRadius: 8,
    border: `1.5px solid ${token.colorBorder}`,
    boxShadow: `2px 2px 0 0 ${token.colorBorder}`,
  };

  const orderColumns: ColumnsType<LecturerPaidOrderItem> = [
    {
      title: 'Mã đơn hàng',
      dataIndex: 'orderCode',
      render: (c: number) => <Text strong>#{c}</Text>,
    },
    {
      title: 'Khóa học',
      render: (_, r) => <Text strong>{r.course.title}</Text>,
    },
    {
      title: 'Học viên',
      render: (_, r) => (
        <Space direction="vertical" size={0}>
          <Text>{r.buyer.fullName}</Text>
          <Text type="secondary" style={{ fontSize: 12 }}>
            {r.buyer.email}
          </Text>
        </Space>
      ),
    },
    {
      title: 'Giá bán',
      dataIndex: 'grossAmount',
      align: 'right',
      render: (v: number) => formatVnd(v),
    },
    {
      title: 'Phí nền tảng',
      align: 'right',
      render: (_, r) => (
        <Text type="secondary">
          {r.platformFeeRate}% (-{formatVnd(r.platformFeeAmount)})
        </Text>
      ),
    },
    {
      title: 'Thu nhập ròng',
      dataIndex: 'lecturerNetAmount',
      align: 'right',
      render: (v: number) => (
        <Text strong style={{ color: '#059669' }}>
          +{formatVnd(v)}
        </Text>
      ),
    },
    {
      title: 'Thời điểm thanh toán',
      dataIndex: 'paidAt',
      render: (d: string | null) =>
        d ? new Date(d).toLocaleString('vi-VN') : '-',
    },
  ];

  const payoutColumns: ColumnsType<PayoutRequestItem> = [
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
      title: 'Ngày quyết toán',
      dataIndex: 'createdAt',
      render: (d: string) => new Date(d).toLocaleString('vi-VN'),
    },
    {
      title: 'Số tiền',
      dataIndex: 'amount',
      align: 'right',
      render: (v: number) => <Text strong>{formatVnd(v)}</Text>,
    },
    {
      title: 'Ngân hàng nhận tiền',
      render: (_, r) => (
        <Space direction="vertical" size={0}>
          <Text strong>
            {r.bankName} · {r.bankAccountNumber}
          </Text>
          <Text type="secondary" style={{ fontSize: 12 }}>
            {r.bankAccountName} ({r.transferContent})
          </Text>
        </Space>
      ),
    },
    {
      title: 'Trạng thái',
      dataIndex: 'status',
      render: (status: PayoutStatus) => {
        const cfg = PAYOUT_STATUS_TAG[status];
        return (
          <Tag color={cfg.color} style={{ borderRadius: 9999, fontWeight: 600 }}>
            {cfg.label}
          </Tag>
        );
      },
    },
    {
      title: 'Mã tham chiếu / Ghi chú',
      render: (_, r) => (
        <Space direction="vertical" size={0}>
          {r.transactionReference && <Text code>{r.transactionReference}</Text>}
          {r.adminNote && (
            <Text type="secondary" style={{ fontSize: 12 }}>
              Quản trị viên: {r.adminNote}
            </Text>
          )}
          {!r.transactionReference && !r.adminNote && <Text type="secondary">-</Text>}
        </Space>
      ),
    },
  ];

  const txColumns: ColumnsType<WalletTransactionItem> = [
    {
      title: 'Thời gian',
      dataIndex: 'createdAt',
      render: (d: string) => new Date(d).toLocaleString('vi-VN'),
    },
    {
      title: 'Loại giao dịch',
      dataIndex: 'type',
      render: (type: WalletTxType) => {
        const cfg = TX_TYPE_TAG[type];
        return (
          <Tag color={cfg.color} style={{ borderRadius: 9999, fontWeight: 600 }}>
            {cfg.label}
          </Tag>
        );
      },
    },
    {
      title: 'Biến động',
      dataIndex: 'amount',
      align: 'right',
      render: (v: number) => (
        <Text
          strong
          style={{ color: v > 0 ? '#059669' : v < 0 ? '#ef4444' : '#525252' }}
        >
          {v > 0 ? `+${formatVnd(v)}` : formatVnd(v)}
        </Text>
      ),
    },
    {
      title: 'Số dư sau giao dịch',
      dataIndex: 'balanceAfter',
      align: 'right',
      render: (v: number) => formatVnd(v),
    },
    {
      title: 'Mô tả',
      dataIndex: 'description',
    },
  ];

  if (loading) {
    return (
      <div style={{ padding: '24px 0' }}>
        <Skeleton active paragraph={{ rows: 8 }} />
      </div>
    );
  }

  const wallet = overview?.wallet;

  return (
    <div style={{ maxWidth: 1200, margin: '0 auto', paddingBottom: 40 }}>
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          marginBottom: 20,
          flexWrap: 'wrap',
          gap: 12,
        }}
      >
        <Space align="center">
          <WalletOutlined style={{ fontSize: 26 }} />
          <div>
            <Title level={3} style={{ margin: 0 }}>
              Doanh thu & Ví giảng viên
            </Title>
            <Text type="secondary">
              Theo dõi thu nhập từ bán khóa học, tỷ lệ chia sẻ doanh thu và các kỳ chi trả hàng tháng
            </Text>
          </div>
        </Space>

        <Button
          icon={<ReloadOutlined />}
          onClick={() => void loadAll()}
          style={{ borderRadius: 4 }}
        >
          Làm mới
        </Button>
      </div>

      {overview && (
        <Space direction="vertical" size="small" style={{ width: '100%', marginBottom: 20 }}>
          <Alert
            type="success"
            showIcon
            icon={<CheckCircleOutlined />}
            message={
              <Text strong>
                Tỷ lệ chia sẻ doanh thu của bạn: Giảng viên {overview.commission.lecturerShareRate}% · Phí nền tảng{' '}
                {overview.commission.platformFeeRate}% (
                {overview.commission.source === 'lecturer'
                  ? 'Tỷ lệ riêng của giảng viên'
                  : 'Tỷ lệ mặc định chung'}
                )
              </Text>
            }
            style={{ borderRadius: 8 }}
          />

          <Alert
            type="info"
            showIcon
            icon={<CalendarOutlined />}
            message={
              <Text>
                <Text strong>Chi trả tự động hàng tháng:</Text> Số dư từ{' '}
                <Text strong>{formatVnd(overview.minPayoutAmount)}</Text> trở lên sẽ được tự động quyết toán vào{' '}
                <Text strong>ngày 10 hàng tháng</Text> (Kỳ chi trả tiếp theo:{' '}
                <Text strong>{overview.payoutSchedule?.nextPayoutDate || 'ngày 10 tháng sau'}</Text>).
              </Text>
            }
            style={{ borderRadius: 8 }}
          />

          {!overview.bankAccount && (
            <Alert
              type="warning"
              showIcon
              message="Chưa cấu hình tài khoản ngân hàng"
              description="Vui lòng cấu hình tài khoản ngân hàng nhận chi trả để nền tảng có thể tự động chuyển thu nhập của bạn vào ngày 10."
              action={
                <Button
                  size="small"
                  type="primary"
                  onClick={() => setActiveTab('bank')}
                  style={{
                    backgroundColor: '#a3e635',
                    borderColor: '#262626',
                    color: '#262626',
                    fontWeight: 600,
                    borderRadius: 4,
                  }}
                >
                  Thiết lập ngân hàng
                </Button>
              }
              style={{ borderRadius: 8 }}
            />
          )}
        </Space>
      )}

      <Row gutter={[16, 16]} style={{ marginBottom: 24 }}>
        <Col xs={24} sm={12} lg={6}>
          <Card style={cardStyle}>
            <Space direction="vertical" size={4}>
              <Text type="secondary">
                <RiseOutlined /> Tổng doanh số (GMV)
              </Text>
              <Title level={3} style={{ margin: 0 }}>
                {formatVnd(wallet?.totalGrossRevenue || 0)}
              </Title>
              <Text type="secondary" style={{ fontSize: 12 }}>
                {overview?.paidOrdersCount || 0} đơn hàng đã thanh toán
              </Text>
            </Space>
          </Card>
        </Col>
        <Col xs={24} sm={12} lg={6}>
          <Card style={cardStyle}>
            <Space direction="vertical" size={4}>
              <Text type="secondary">
                <DollarOutlined /> Tổng thu nhập ròng
              </Text>
              <Title level={3} style={{ margin: 0, color: '#2563eb' }}>
                {formatVnd(wallet?.totalNetEarned || 0)}
              </Title>
              <Text type="secondary" style={{ fontSize: 12 }}>
                Phí nền tảng đã trừ:{formatVnd(wallet?.totalPlatformFee || 0)}
              </Text>
            </Space>
          </Card>
        </Col>
        <Col xs={24} sm={12} lg={6}>
          <Card style={cardStyle}>
            <Space direction="vertical" size={4}>
              <Text type="secondary">
                <WalletOutlined /> Số dư khả dụng
              </Text>
              <Title level={3} style={{ margin: 0, color: '#059669' }}>
                {formatVnd(wallet?.availableBalance || 0)}
              </Title>
              <Text type="secondary" style={{ fontSize: 12 }}>
                Đang chờ chuyển khoản:{formatVnd(wallet?.pendingPayoutBalance || 0)}
              </Text>
            </Space>
          </Card>
        </Col>
        <Col xs={24} sm={12} lg={6}>
          <Card style={cardStyle}>
            <Space direction="vertical" size={4}>
              <Text type="secondary">
                <BankOutlined /> Tổng đã chi trả
              </Text>
              <Title level={3} style={{ margin: 0 }}>
                {formatVnd(wallet?.withdrawnBalance || 0)}
              </Title>
              <Text type="secondary" style={{ fontSize: 12 }}>
                Ngưỡng tối thiểu:{formatVnd(overview?.minPayoutAmount || 100000)}
              </Text>
            </Space>
          </Card>
        </Col>
      </Row>

      <Card style={cardStyle}>
        <Tabs
          activeKey={activeTab}
          onChange={setActiveTab}
          items={[
            {
              key: 'orders',
              label: (
                <span>
                  <DollarOutlined /> Đơn hàng đã thanh toán ({ordersTotal})
                </span>
              ),
              children: (
                <Table
                  rowKey="id"
                  columns={orderColumns}
                  dataSource={orders}
                  scroll={{ x: 800 }}
                  pagination={{
                    current: ordersPage,
                    pageSize: 10,
                    total: ordersTotal,
                    onChange: (p) => {
                      setOrdersPage(p);
                      void loadAll(p, payoutsPage, txPage);
                    },
                  }}
                />
              ),
            },
            {
              key: 'payouts',
              label: (
                <span>
                  <WalletOutlined /> Lịch sử chi trả ({payoutsTotal})
                </span>
              ),
              children: (
                <Table
                  rowKey="id"
                  columns={payoutColumns}
                  dataSource={payouts}
                  scroll={{ x: 800 }}
                  pagination={{
                    current: payoutsPage,
                    pageSize: 10,
                    total: payoutsTotal,
                    onChange: (p) => {
                      setPayoutsPage(p);
                      void loadAll(ordersPage, p, txPage);
                    },
                  }}
                />
              ),
            },
            {
              key: 'ledger',
              label: (
                <span>
                  <HistoryOutlined /> Sổ biến động số dư
                </span>
              ),
              children: (
                <Table
                  rowKey="id"
                  columns={txColumns}
                  dataSource={transactions}
                  scroll={{ x: 800 }}
                  pagination={{
                    current: txPage,
                    pageSize: 10,
                    total: txTotal,
                    onChange: (p) => {
                      setTxPage(p);
                      void loadAll(ordersPage, payoutsPage, p);
                    },
                  }}
                />
              ),
            },
            {
              key: 'bank',
              label: (
                <span>
                  <BankOutlined /> Tài khoản ngân hàng
                </span>
              ),
              children: (
                <BankAccountFormCard
                  bankAccount={overview?.bankAccount || null}
                  onSuccess={(updated: BankAccountInfo) => {
                    setOverview((prev) =>
                      prev ? { ...prev, bankAccount: updated } : prev
                    );
                  }}
                />
              ),
            },
          ]}
        />
      </Card>
    </div>
  );
};

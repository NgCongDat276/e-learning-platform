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
import { Trans, useTranslation } from 'react-i18next';
import i18n, { getNumberLocale } from '../../i18n';
import type { ColumnsType } from 'antd/es/table';
import { CalendarIcon, CircleCheckIcon, DollarSignIcon, HistoryIcon, LandmarkIcon, RotateCwIcon, TrendingUpIcon, WalletIcon } from "../../components/icons";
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

const PAYOUT_STATUS_TAG: Record<PayoutStatus, { color: string; labelKey: string }> = {
  pending: { color: 'warning', labelKey: 'payoutStatus.pending' },
  completed: { color: 'success', labelKey: 'payoutStatus.completed' },
  rejected: { color: 'error', labelKey: 'payoutStatus.rejected' },
  cancelled: { color: 'default', labelKey: 'payoutStatus.cancelled' },
};

const TX_TYPE_TAG: Record<WalletTxType, { color: string; labelKey: string }> = {
  course_sale: { color: 'success', labelKey: 'txType.course_sale' },
  payout_hold: { color: 'warning', labelKey: 'txType.payout_hold' },
  payout_completed: { color: 'blue', labelKey: 'txType.payout_completed' },
  payout_refund: { color: 'cyan', labelKey: 'txType.payout_refund' },
  adjustment: { color: 'purple', labelKey: 'txType.adjustment' },
};

export const TeacherRevenuePage: React.FC = () => {
  const { t } = useTranslation('teacherRevenue');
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
        message.error(t('loadFailedLecturer'));
      } finally {
        setLoading(false);
      }
    },
    [ordersPage, payoutsPage, txPage, message, t]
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
        if (!ignore) message.error(i18n.t('teacherRevenue:loadFailed'));
      } finally {
        if (!ignore) setLoading(false);
      }
    };
    void init();
    return () => {
      ignore = true;
    };
  }, [message]);

  const formatVnd = (val: number) => `${val.toLocaleString(getNumberLocale())} ₫`;

  const cardStyle: React.CSSProperties = {
    borderRadius: 8,
    border: `1.5px solid ${token.colorBorder}`,
    boxShadow: `2px 2px 0 0 ${token.colorBorder}`,
  };

  const orderColumns: ColumnsType<LecturerPaidOrderItem> = [
    {
      title: t('orderColumns.orderId'),
      dataIndex: 'orderCode',
      render: (c: number) => <Text strong>#{c}</Text>,
    },
    {
      title: t('orderColumns.course'),
      render: (_, r) => <Text strong>{r.course.title}</Text>,
    },
    {
      title: t('orderColumns.student'),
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
      title: t('orderColumns.salePrice'),
      dataIndex: 'grossAmount',
      align: 'right',
      render: (v: number) => formatVnd(v),
    },
    {
      title: t('orderColumns.platformFee'),
      align: 'right',
      render: (_, r) => (
        <Text type="secondary">
          {r.platformFeeRate}% (-{formatVnd(r.platformFeeAmount)})
        </Text>
      ),
    },
    {
      title: t('orderColumns.netEarnings'),
      dataIndex: 'lecturerNetAmount',
      align: 'right',
      render: (v: number) => (
        <Text strong style={{ color: 'var(--c-success-text)' }}>
          +{formatVnd(v)}
        </Text>
      ),
    },
    {
      title: t('orderColumns.paidAt'),
      dataIndex: 'paidAt',
      render: (d: string | null) =>
        d ? new Date(d).toLocaleString(getNumberLocale()) : '-',
    },
  ];

  const payoutColumns: ColumnsType<PayoutRequestItem> = [
    {
      title: t('payoutColumns.cycle'),
      dataIndex: 'cycleMonth',
      render: (cycle: string | null | undefined) =>
        cycle ? (
          <Tag color="blue" style={{ borderRadius: 9999, fontWeight: 600 }}>
            {cycle}
          </Tag>
        ) : (
          <Text type="secondary">{t('payoutColumns.manual')}</Text>
        ),
    },
    {
      title: t('payoutColumns.settlementDate'),
      dataIndex: 'createdAt',
      render: (d: string) => new Date(d).toLocaleString(getNumberLocale()),
    },
    {
      title: t('payoutColumns.amount'),
      dataIndex: 'amount',
      align: 'right',
      render: (v: number) => <Text strong>{formatVnd(v)}</Text>,
    },
    {
      title: t('payoutColumns.destinationBank'),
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
      title: t('payoutColumns.status'),
      dataIndex: 'status',
      render: (status: PayoutStatus) => {
        const cfg = PAYOUT_STATUS_TAG[status];
        return (
          <Tag color={cfg.color} style={{ borderRadius: 9999, fontWeight: 600 }}>
            {t(cfg.labelKey)}
          </Tag>
        );
      },
    },
    {
      title: t('payoutColumns.referenceNote'),
      render: (_, r) => (
        <Space direction="vertical" size={0}>
          {r.transactionReference && <Text code>{r.transactionReference}</Text>}
          {r.adminNote && (
            <Text type="secondary" style={{ fontSize: 12 }}>
              {t('payoutColumns.adminNote', { note: r.adminNote })}
            </Text>
          )}
          {!r.transactionReference && !r.adminNote && <Text type="secondary">-</Text>}
        </Space>
      ),
    },
  ];

  const txColumns: ColumnsType<WalletTransactionItem> = [
    {
      title: t('txColumns.timestamp'),
      dataIndex: 'createdAt',
      render: (d: string) => new Date(d).toLocaleString(getNumberLocale()),
    },
    {
      title: t('txColumns.type'),
      dataIndex: 'type',
      render: (type: WalletTxType) => {
        const cfg = TX_TYPE_TAG[type];
        return (
          <Tag color={cfg.color} style={{ borderRadius: 9999, fontWeight: 600 }}>
            {t(cfg.labelKey)}
          </Tag>
        );
      },
    },
    {
      title: t('txColumns.change'),
      dataIndex: 'amount',
      align: 'right',
      render: (v: number) => (
        <Text
          strong
          style={{ color: v > 0 ? '#059669' : v < 0 ? '#ef4444' : 'var(--c-text-muted)' }}
        >
          {v > 0 ? `+${formatVnd(v)}` : formatVnd(v)}
        </Text>
      ),
    },
    {
      title: t('txColumns.balanceAfter'),
      dataIndex: 'balanceAfter',
      align: 'right',
      render: (v: number) => formatVnd(v),
    },
    {
      title: t('txColumns.description'),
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
          <WalletIcon style={{ fontSize: 26 }} />
          <div>
            <Title level={1} style={{ margin: 0, fontSize: 24 }}>
              {t('page.title')}
            </Title>
            <Text type="secondary">
              {t('page.subtitle')}
            </Text>
          </div>
        </Space>

        <Button
          icon={<RotateCwIcon />}
          onClick={() => void loadAll()}
          style={{ borderRadius: 4 }}
        >
          {t('common:actions.refresh')}
        </Button>
      </div>

      {overview && (
        <Space direction="vertical" size="small" style={{ width: '100%', marginBottom: 20 }}>
          <Alert
            type="success"
            showIcon
            icon={<CircleCheckIcon />}
            message={
              <Text strong>
                {t('overview.shareRate', {
                  lecturerRate: overview.commission.lecturerShareRate,
                  platformRate: overview.commission.platformFeeRate,
                  source:
                    overview.commission.source === 'lecturer'
                      ? t('overview.sourceLecturer')
                      : t('overview.sourceGlobal'),
                })}
              </Text>
            }
            style={{ borderRadius: 8 }}
          />

          <Alert
            type="info"
            showIcon
            icon={<CalendarIcon />}
            message={
              <Text>
                <Trans
                  i18nKey="overview.autoPayout"
                  ns="teacherRevenue"
                  values={{
                    amount: formatVnd(overview.minPayoutAmount),
                    nextDate: overview.payoutSchedule?.nextPayoutDate || t('overview.nextPayoutFallback'),
                  }}
                  components={{ b: <Text strong /> }}
                />
              </Text>
            }
            style={{ borderRadius: 8 }}
          />

          {!overview.bankAccount && (
            <Alert
              type="warning"
              showIcon
              message={t('overview.noBankTitle')}
              description={t('overview.noBankDesc')}
              action={
                <Button
                  size="small"
                  type="primary"
                  onClick={() => setActiveTab('bank')}
                  style={{
                    backgroundColor: '#a3e635',
                    borderColor: 'var(--c-ink-fixed)',
                    color: 'var(--c-ink-fixed)',
                    fontWeight: 600,
                    borderRadius: 4,
                  }}
                >
                  {t('overview.setupBank')}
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
                <TrendingUpIcon /> {t('stats.gmv')}
              </Text>
              <Title level={3} style={{ margin: 0 }}>
                {formatVnd(wallet?.totalGrossRevenue || 0)}
              </Title>
              <Text type="secondary" style={{ fontSize: 12 }}>
                {t('stats.paidOrders', { count: overview?.paidOrdersCount || 0 })}
              </Text>
            </Space>
          </Card>
        </Col>
        <Col xs={24} sm={12} lg={6}>
          <Card style={cardStyle}>
            <Space direction="vertical" size={4}>
              <Text type="secondary">
                <DollarSignIcon /> {t('stats.totalNet')}
              </Text>
              <Title level={3} style={{ margin: 0, color: 'var(--c-info-text)' }}>
                {formatVnd(wallet?.totalNetEarned || 0)}
              </Title>
              <Text type="secondary" style={{ fontSize: 12 }}>
                {t('stats.platformFeeDeducted', { amount: formatVnd(wallet?.totalPlatformFee || 0) })}
              </Text>
            </Space>
          </Card>
        </Col>
        <Col xs={24} sm={12} lg={6}>
          <Card style={cardStyle}>
            <Space direction="vertical" size={4}>
              <Text type="secondary">
                <WalletIcon /> {t('stats.available')}
              </Text>
              <Title level={3} style={{ margin: 0, color: 'var(--c-success-text)' }}>
                {formatVnd(wallet?.availableBalance || 0)}
              </Title>
              <Text type="secondary" style={{ fontSize: 12 }}>
                {t('stats.pendingTransfer', { amount: formatVnd(wallet?.pendingPayoutBalance || 0) })}
              </Text>
            </Space>
          </Card>
        </Col>
        <Col xs={24} sm={12} lg={6}>
          <Card style={cardStyle}>
            <Space direction="vertical" size={4}>
              <Text type="secondary">
                <LandmarkIcon /> {t('stats.totalPaidOut')}
              </Text>
              <Title level={3} style={{ margin: 0 }}>
                {formatVnd(wallet?.withdrawnBalance || 0)}
              </Title>
              <Text type="secondary" style={{ fontSize: 12 }}>
                {t('stats.minThreshold', { amount: formatVnd(overview?.minPayoutAmount || 100000) })}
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
                  <DollarSignIcon /> {t('tabs.orders', { total: ordersTotal })}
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
                  <WalletIcon /> {t('tabs.payouts', { total: payoutsTotal })}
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
                  <HistoryIcon /> {t('tabs.ledger')}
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
                  <LandmarkIcon /> {t('tabs.bank')}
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

import React, { useCallback, useEffect, useState } from 'react';
import { Table, Tag, Typography, Space, Input, Select, Button, App } from 'antd';
import type { ColumnsType } from 'antd/es/table';
import { RefreshCwIcon, RotateCwIcon, SearchIcon } from "../../../../components/icons";
import { isAxiosError } from 'axios';
import { useTranslation } from 'react-i18next';
import { getNumberLocale } from '../../../../i18n';
import { getAdminOrdersApi } from '../../../../api/revenue.api';
import { syncOrderWithPayOSApi } from '../../../../api/payment.api';
import type { OrderStatus } from '../../../../types/payment.types';
import type { AdminOrderItem } from '../../../../types/revenue.types';

const { Text } = Typography;

const ORDER_STATUS_TAG: Record<OrderStatus, { color: string; labelKey: string }> = {
  pending: { color: 'warning', labelKey: 'orders.status.pending' },
  paid: { color: 'success', labelKey: 'orders.status.paid' },
  cancelled: { color: 'default', labelKey: 'orders.status.cancelled' },
  expired: { color: 'error', labelKey: 'orders.status.expired' },
  refunded: { color: 'purple', labelKey: 'orders.status.refunded' },
};

const SOURCE_LABEL_KEY: Record<string, string> = {
  global: 'orders.source.global',
  lecturer: 'orders.source.lecturer',
  course: 'orders.source.course',
};

interface AdminOrdersTabProps {
  onOrderSynced?: () => void;
}

export const AdminOrdersTab: React.FC<AdminOrdersTabProps> = ({
  onOrderSynced,
}) => {
  const { t } = useTranslation('adminFinance');
  const { message } = App.useApp();
  const [orders, setOrders] = useState<AdminOrderItem[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [syncingCode, setSyncingCode] = useState<number | null>(null);
  const [page, setPage] = useState<number>(1);
  const [total, setTotal] = useState<number>(0);
  const [status, setStatus] = useState<OrderStatus | undefined>(undefined);
  const [search, setSearch] = useState<string>('');

  const fetchOrders = useCallback(
    async (nextPage = page, nextStatus = status, nextSearch = search) => {
      setLoading(true);
      try {
        const res = await getAdminOrdersApi({
          page: nextPage,
          limit: 10,
          status: nextStatus,
          search: nextSearch.trim() || undefined,
        });
        if (res.success && res.data) {
          setOrders(res.data);
          setTotal(res.pagination?.total || res.data.length);
        }
      } catch {
        message.error(t('orders.loadError'));
      } finally {
        setLoading(false);
      }
    },
    [page, status, search, message, t]
  );

  useEffect(() => {
    let ignore = false;
    const load = async () => {
      try {
        const res = await getAdminOrdersApi({
          page,
          limit: 10,
          status,
          search: search.trim() || undefined,
        });
        if (!ignore && res.success && res.data) {
          setOrders(res.data);
          setTotal(res.pagination?.total || res.data.length);
        }
      } catch {
        if (!ignore) message.error(t('orders.loadError'));
      } finally {
        if (!ignore) setLoading(false);
      }
    };
    void load();
    return () => {
      ignore = true;
    };
  }, [page, status, search, message, t]);

  const handleSync = async (orderCode: number) => {
    setSyncingCode(orderCode);
    try {
      const res = await syncOrderWithPayOSApi(orderCode);
      if (res.success && res.data) {
        message.success(
          t('orders.syncSuccess', {
            orderCode,
            status: t(ORDER_STATUS_TAG[res.data.status].labelKey),
          })
        );
        await fetchOrders();
        if (res.data.status === 'paid' && onOrderSynced) {
          onOrderSynced();
        }
      }
    } catch (error: unknown) {
      if (isAxiosError(error) && error.response?.data?.message) {
        message.error(error.response.data.message);
      } else {
        message.error(t('orders.syncError'));
      }
    } finally {
      setSyncingCode(null);
    }
  };

  const formatVnd = (v: number) => `${v.toLocaleString(getNumberLocale())} ₫`;

  const columns: ColumnsType<AdminOrderItem> = [
    {
      title: t('orders.columns.orderId'),
      dataIndex: 'orderCode',
      render: (c: number) => <Text strong>#{c}</Text>,
    },
    {
      title: t('orders.columns.courseAndLecturer'),
      render: (_, r) => (
        <Space direction="vertical" size={0}>
          <Text strong>{r.course.title}</Text>
          <Text type="secondary" style={{ fontSize: 12 }}>
            {t('orders.lecturer')}: {r.lecturer.fullName}
          </Text>
        </Space>
      ),
    },
    {
      title: t('orders.columns.student'),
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
      title: t('orders.columns.amount'),
      dataIndex: 'grossAmount',
      align: 'right',
      render: (v: number) => <Text strong>{formatVnd(v)}</Text>,
    },
    {
      title: t('orders.columns.revenueSplit'),
      render: (_, r) => (
        <Space direction="vertical" size={0}>
          <Text style={{ fontSize: 12 }}>
            {t('orders.admin', { rate: r.platformFeeRate })}:{' '}
            <Text strong style={{ color: 'var(--c-info-text)' }}>
              {formatVnd(r.platformFeeAmount)}
            </Text>
          </Text>
          <Text style={{ fontSize: 12 }}>
            {t('orders.lecturer')}: <Text strong style={{ color: 'var(--c-success-text)' }}>{formatVnd(r.lecturerNetAmount)}</Text>{' '}
            <Tag style={{ borderRadius: 9999, fontSize: 12 }}>
              {SOURCE_LABEL_KEY[r.commissionSource]
                ? t(SOURCE_LABEL_KEY[r.commissionSource])
                : r.commissionSource}
            </Tag>
          </Text>
        </Space>
      ),
    },
    {
      title: t('orders.columns.status'),
      dataIndex: 'status',
      render: (st: OrderStatus) => {
        const cfg = ORDER_STATUS_TAG[st];
        return (
          <Tag color={cfg.color} style={{ borderRadius: 9999, fontWeight: 600 }}>
            {t(cfg.labelKey)}
          </Tag>
        );
      },
    },
    {
      title: t('orders.columns.timestamp'),
      render: (_, r) =>
        new Date(r.paidAt || r.createdAt).toLocaleString(getNumberLocale()),
    },
    {
      title: t('orders.columns.reconciliation'),
      align: 'right',
      render: (_, r) =>
        r.status === 'pending' || r.status === 'expired' ? (
          <Button
            size="small"
            icon={<RefreshCwIcon spin={syncingCode === r.orderCode} />}
            loading={syncingCode === r.orderCode}
            onClick={() => void handleSync(r.orderCode)}
            style={{ borderRadius: 4 }}
          >
            {t('orders.syncPayos')}
          </Button>
        ) : (
          <Text type="secondary" style={{ fontSize: 12 }}>
            {r.payosReference || '-'}
          </Text>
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
        <Space wrap>
          <Input.Search
            enterButton={<Button aria-label={t('common:actions.search')} icon={<SearchIcon />} />}
            aria-label={t('orders.searchPlaceholder')}
            allowClear
            placeholder={t('orders.searchPlaceholder')}
            style={{ width: 280 }}
            onSearch={(val) => {
              setSearch(val);
              setPage(1);
            }}
          />
          <Select
            aria-label={t('orders.statusFilterPlaceholder')}
            allowClear
            placeholder={t('orders.statusFilterPlaceholder')}
            style={{ width: 170 }}
            value={status}
            onChange={(val) => {
              setStatus(val);
              setPage(1);
            }}
            options={[
              { value: 'paid', label: t('orders.status.paid') },
              { value: 'pending', label: t('orders.status.pending') },
              { value: 'expired', label: t('orders.status.expired') },
              { value: 'cancelled', label: t('orders.status.cancelled') },
            ]}
          />
        </Space>
        <Button
          icon={<RotateCwIcon />}
          onClick={() => void fetchOrders()}
          style={{ borderRadius: 4 }}
        >
          {t('common:actions.refresh')}
        </Button>
      </div>

      <Table
        rowKey="id"
        columns={columns}
        dataSource={orders}
        loading={loading}
        scroll={{ x: 960 }}
        pagination={{
          current: page,
          pageSize: 10,
          total,
          onChange: (nextPage) => setPage(nextPage),
        }}
      />
    </div>
  );
};

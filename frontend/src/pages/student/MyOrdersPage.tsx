import React, { useCallback, useEffect, useState } from 'react';
import {
  Card,
  Table,
  Tag,
  Typography,
  Button,
  Space,
  Select,
  theme,
  App,
} from 'antd';
import type { ColumnsType } from 'antd/es/table';
import { CirclePlayIcon, CreditCardIcon, QrCodeIcon, RotateCwIcon } from "../../components/icons";
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { getNumberLocale } from '../../i18n';
import { getMyOrdersApi } from '../../api/payment.api';
import type { OrderItem, OrderStatus } from '../../types/payment.types';

const { Title, Text } = Typography;

const STATUS_TAG_CONFIG: Record<
  OrderStatus,
  { color: string; labelKey: string }
> = {
  pending: { color: 'warning', labelKey: 'myOrders.status.pending' },
  paid: { color: 'success', labelKey: 'myOrders.status.paid' },
  cancelled: { color: 'default', labelKey: 'myOrders.status.cancelled' },
  expired: { color: 'error', labelKey: 'myOrders.status.expired' },
  refunded: { color: 'purple', labelKey: 'myOrders.status.refunded' },
};

export const MyOrdersPage: React.FC = () => {
  const { t } = useTranslation('student');
  const { token } = theme.useToken();
  const { message } = App.useApp();
  const navigate = useNavigate();

  const [orders, setOrders] = useState<OrderItem[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [statusFilter, setStatusFilter] = useState<OrderStatus | undefined>(
    undefined
  );
  const [page, setPage] = useState<number>(1);
  const [total, setTotal] = useState<number>(0);

  const fetchOrders = useCallback(async () => {
    setLoading(true);
    try {
      const res = await getMyOrdersApi({
        page,
        limit: 10,
        status: statusFilter,
      });
      if (res.success && res.data) {
        setOrders(res.data);
        setTotal(res.pagination?.total || res.data.length);
      }
    } catch {
      message.error(t('myOrders.loadError'));
    } finally {
      setLoading(false);
    }
  }, [page, statusFilter, message, t]);

  useEffect(() => {
    let ignore = false;
    const load = async () => {
      try {
        const res = await getMyOrdersApi({
          page,
          limit: 10,
          status: statusFilter,
        });
        if (!ignore && res.success && res.data) {
          setOrders(res.data);
          setTotal(res.pagination?.total || res.data.length);
        }
      } catch {
        if (!ignore) {
          message.error(t('myOrders.loadError'));
        }
      } finally {
        if (!ignore) {
          setLoading(false);
        }
      }
    };
    void load();
    return () => {
      ignore = true;
    };
  }, [page, statusFilter, message, t]);

  const columns: ColumnsType<OrderItem> = [
    {
      title: t('myOrders.columns.orderCode'),
      dataIndex: 'orderCode',
      key: 'orderCode',
      render: (code: number) => <Text strong>#{code}</Text>,
    },
    {
      title: t('myOrders.columns.course'),
      key: 'course',
      render: (_, record) => (
        <Space direction="vertical" size={0}>
          <Text strong>{record.course?.title || t('myOrders.courseFallback')}</Text>
          {record.course?.instructor && (
            <Text type="secondary" style={{ fontSize: 12 }}>
              {t('myOrders.instructor', { name: record.course.instructor.fullName })}
            </Text>
          )}
        </Space>
      ),
    },
    {
      title: t('myOrders.columns.amount'),
      dataIndex: 'grossAmount',
      key: 'grossAmount',
      align: 'right',
      render: (amount: number) => (
        <Text strong>{amount.toLocaleString(getNumberLocale())} ₫</Text>
      ),
    },
    {
      title: t('myOrders.columns.status'),
      dataIndex: 'status',
      key: 'status',
      render: (status: OrderStatus) => {
        const cfg = STATUS_TAG_CONFIG[status];
        return (
          <Tag color={cfg?.color ?? 'default'} style={{ borderRadius: 9999, fontWeight: 600 }}>
            {cfg ? t(cfg.labelKey) : status}
          </Tag>
        );
      },
    },
    {
      title: t('myOrders.columns.createdAt'),
      dataIndex: 'createdAt',
      key: 'createdAt',
      render: (date: string) => new Date(date).toLocaleString(getNumberLocale()),
    },
    {
      title: t('myOrders.columns.actions'),
      key: 'actions',
      align: 'right',
      render: (_, record) => {
        if (record.status === 'pending') {
          return (
            <Button
              type="primary"
              size="small"
              icon={<QrCodeIcon />}
              onClick={() => navigate(`/checkout/${record.orderCode}`)}
              style={{
                backgroundColor: '#a3e635',
                borderColor: 'var(--c-text)',
                color: 'var(--c-ink-fixed)',
                fontWeight: 600,
                borderRadius: 4,
              }}
            >
              {t('myOrders.payNow')}
            </Button>
          );
        }
        if (record.status === 'paid' && record.course?.slug) {
          return (
            <Button
              size="small"
              icon={<CirclePlayIcon />}
              onClick={() => navigate(`/courses/${record.course!.slug}/learn`)}
              style={{ borderRadius: 4 }}
            >
              {t('myOrders.goToCourse')}
            </Button>
          );
        }
        return (
          <Button
            size="small"
            onClick={() => navigate(`/checkout/${record.orderCode}`)}
            style={{ borderRadius: 4 }}
          >
            {t('myOrders.details')}
          </Button>
        );
      },
    },
  ];

  return (
    <div style={{ maxWidth: 1120, margin: '0 auto', paddingBottom: 40 }}>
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
          <CreditCardIcon style={{ fontSize: 24 }} />
          <div>
            <Title level={1} style={{ margin: 0, fontSize: 24 }}>
              {t('myOrders.title')}
            </Title>
            <Text type="secondary">
              {t('myOrders.subtitle')}
            </Text>
          </div>
        </Space>

        <Space>
          <Select
            aria-label={t('myOrders.filterPlaceholder')}
            allowClear
            placeholder={t('myOrders.filterPlaceholder')}
            style={{ width: 170 }}
            value={statusFilter}
            onChange={(val) => {
              setStatusFilter(val);
              setPage(1);
            }}
            options={[
              { value: 'pending', label: t('myOrders.status.pending') },
              { value: 'paid', label: t('myOrders.status.paid') },
              { value: 'expired', label: t('myOrders.status.expired') },
              { value: 'cancelled', label: t('myOrders.status.cancelled') },
            ]}
          />
          <Button
            icon={<RotateCwIcon />}
            onClick={() => void fetchOrders()}
            style={{ borderRadius: 4 }}
          >
            {t('common:actions.refresh')}
          </Button>
        </Space>
      </div>

      <Card
        style={{
          borderRadius: 8,
          border: `1.5px solid ${token.colorBorder}`,
          boxShadow: `2px 2px 0 0 ${token.colorBorder}`,
        }}
      >
        <Table
          rowKey="id"
          columns={columns}
          dataSource={orders}
          loading={loading}
          scroll={{ x: 760 }}
          pagination={{
            current: page,
            pageSize: 10,
            total,
            onChange: (nextPage) => setPage(nextPage),
          }}
        />
      </Card>
    </div>
  );
};

import React, { useCallback, useEffect, useState } from 'react';
import {
  Row,
  Col,
  Card,
  Typography,
  Tabs,
  Space,
  Badge,
  Button,
  Skeleton,
  theme,
  App,
} from 'antd';
import { useTranslation } from 'react-i18next';
import { DollarSignIcon, LandmarkIcon, PercentIcon, RotateCwIcon, ShoppingCartIcon, TrendingUpIcon, WalletIcon } from "../../components/icons";
import { getNumberLocale } from '../../i18n';
import { getAdminFinanceSummaryApi } from '../../api/revenue.api';
import type { AdminFinanceSummary } from '../../types/revenue.types';
import { AdminOrdersTab } from './components/finance/AdminOrdersTab';
import { CommissionSettingsTab } from './components/finance/CommissionSettingsTab';
import { AdminPayoutsTab } from './components/finance/AdminPayoutsTab';

const { Title, Text } = Typography;

export const AdminFinancePage: React.FC = () => {
  const { t } = useTranslation('adminFinance');
  const { token } = theme.useToken();
  const { message } = App.useApp();

  const [summary, setSummary] = useState<AdminFinanceSummary | null>(null);
  const [loading, setLoading] = useState<boolean>(true);

  const fetchSummary = useCallback(async () => {
    try {
      const res = await getAdminFinanceSummaryApi();
      if (res.success && res.data) {
        setSummary(res.data);
      }
    } catch {
      message.error(t('page.loadError'));
    } finally {
      setLoading(false);
    }
  }, [message, t]);

  useEffect(() => {
    let ignore = false;
    const load = async () => {
      try {
        const res = await getAdminFinanceSummaryApi();
        if (!ignore && res.success && res.data) {
          setSummary(res.data);
        }
      } catch {
        if (!ignore) message.error(t('page.loadError'));
      } finally {
        if (!ignore) setLoading(false);
      }
    };
    void load();
    return () => {
      ignore = true;
    };
  }, [message, t]);

  const formatVnd = (v: number) => `${v.toLocaleString(getNumberLocale())} ₫`;

  const cardStyle: React.CSSProperties = {
    borderRadius: 8,
    border: `1.5px solid ${token.colorBorder}`,
    boxShadow: `2px 2px 0 0 ${token.colorBorder}`,
  };

  if (loading) {
    return (
      <div style={{ padding: '24px 0' }}>
        <Skeleton active paragraph={{ rows: 8 }} />
      </div>
    );
  }

  return (
    <div style={{ maxWidth: 1240, margin: '0 auto', paddingBottom: 40 }}>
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
          <DollarSignIcon style={{ fontSize: 26 }} />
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
          onClick={() => void fetchSummary()}
          style={{ borderRadius: 4 }}
        >
          {t('page.refresh')}
        </Button>
      </div>

      <Row gutter={[16, 16]} style={{ marginBottom: 24 }}>
        <Col xs={24} sm={12} lg={6}>
          <Card style={cardStyle}>
            <Space direction="vertical" size={4}>
              <Text type="secondary">
                <TrendingUpIcon /> {t('cards.gmv')}
              </Text>
              <Title level={3} style={{ margin: 0 }}>
                {formatVnd(summary?.allTime.grossRevenue || 0)}
              </Title>
              <Text type="secondary" style={{ fontSize: 12 }}>
                {t('cards.gmvPeriod', {
                  amount: formatVnd(summary?.period.grossRevenue || 0),
                  count: summary?.period.paidOrdersCount || 0,
                })}
              </Text>
            </Space>
          </Card>
        </Col>

        <Col xs={24} sm={12} lg={6}>
          <Card style={cardStyle}>
            <Space direction="vertical" size={4}>
              <Text type="secondary">
                <DollarSignIcon /> {t('cards.adminProfit')}
              </Text>
              <Title level={3} style={{ margin: 0, color: 'var(--c-info-text)' }}>
                {formatVnd(summary?.allTime.adminProfit || 0)}
              </Title>
              <Text type="secondary" style={{ fontSize: 12 }}>
                {t('cards.last30Days', { amount: formatVnd(summary?.period.adminProfit || 0) })}
              </Text>
            </Space>
          </Card>
        </Col>

        <Col xs={24} sm={12} lg={6}>
          <Card style={cardStyle}>
            <Space direction="vertical" size={4}>
              <Text type="secondary">
                <WalletIcon /> {t('cards.lecturerEarnings')}
              </Text>
              <Title level={3} style={{ margin: 0, color: 'var(--c-success-text)' }}>
                {formatVnd(summary?.allTime.lecturerNet || 0)}
              </Title>
              <Text type="secondary" style={{ fontSize: 12 }}>
                {t('cards.last30Days', { amount: formatVnd(summary?.period.lecturerNet || 0) })}
              </Text>
            </Space>
          </Card>
        </Col>

        <Col xs={24} sm={12} lg={6}>
          <Card style={cardStyle}>
            <Space direction="vertical" size={4}>
              <Text type="secondary">
                <LandmarkIcon /> {t('cards.pendingPayouts')}
              </Text>
              <Title level={3} style={{ margin: 0, color: 'var(--c-warning-text)' }}>
                {formatVnd(summary?.pendingPayouts.totalAmount || 0)}
              </Title>
              <Text type="secondary" style={{ fontSize: 12 }}>
                {t('cards.pendingPayoutsCount', { count: summary?.pendingPayouts.count || 0 })}
              </Text>
            </Space>
          </Card>
        </Col>
      </Row>

      <Card style={cardStyle}>
        <Tabs
          defaultActiveKey="orders"
          items={[
            {
              key: 'orders',
              label: (
                <span>
                  <ShoppingCartIcon /> {t('tabs.orders')}
                </span>
              ),
              children: <AdminOrdersTab onOrderSynced={() => void fetchSummary()} />,
            },
            {
              key: 'payouts',
              label: (
                <Space size={6}>
                  <LandmarkIcon />
                  <span>{t('tabs.payouts')}</span>
                  {(summary?.pendingPayouts.count || 0) > 0 && (
                    <Badge count={summary?.pendingPayouts.count} />
                  )}
                </Space>
              ),
              children: <AdminPayoutsTab onPayoutUpdated={() => void fetchSummary()} />,
            },
            {
              key: 'commission',
              label: (
                <span>
                  <PercentIcon /> {t('tabs.commission')}
                </span>
              ),
              children: <CommissionSettingsTab />,
            },
          ]}
        />
      </Card>
    </div>
  );
};

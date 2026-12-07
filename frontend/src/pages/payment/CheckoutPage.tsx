import React, { useEffect, useState, useCallback } from 'react';
import {
  Row,
  Col,
  Card,
  Typography,
  Button,
  Tag,
  Space,
  Divider,
  Skeleton,
  Steps,
  Alert,
  Popconfirm,
  theme,
  App,
} from 'antd';
import { ArrowLeftIcon, CircleCheckIcon, CirclePlayIcon, CircleXIcon, ClockIcon, CopyIcon, CreditCardIcon, ExternalLinkIcon, QrCodeIcon, RefreshCwIcon, RotateCwIcon, ShieldCheckIcon } from "../../components/icons";
import { QRCodeSVG } from 'qrcode.react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { Trans, useTranslation } from 'react-i18next';
import { isAxiosError } from 'axios';
import {
  cancelPaymentOrderApi,
  createPaymentOrderApi,
  getOrderDetailApi,
  getOrderStatusApi,
  syncOrderWithPayOSApi,
} from '../../api/payment.api';
import { findBankByBin } from '../../constants/vietnam-banks';
import { useSocket } from '../../context/useSocket';
import { getNumberLocale } from '../../i18n';
import type { OrderItem } from '../../types/payment.types';

const { Title, Text, Paragraph } = Typography;

const cardStyle = (borderColor: string): React.CSSProperties => ({
  borderRadius: 8,
  border: `1.5px solid ${borderColor}`,
  boxShadow: `2px 2px 0 0 ${borderColor}`,
});

const LEVEL_LABEL_KEYS: Record<string, string> = {
  beginner: 'common:level.beginner',
  intermediate: 'common:level.intermediate',
  advanced: 'common:level.advanced',
};

const ORDER_STATUS_LABEL_KEYS: Record<string, string> = {
  pending: 'orderStatus.pending',
  paid: 'orderStatus.paid',
  cancelled: 'orderStatus.cancelled',
  expired: 'orderStatus.expired',
  refunded: 'orderStatus.refunded',
};

export const CheckoutPage: React.FC = () => {
  const { t } = useTranslation('payment');
  const { token } = theme.useToken();
  const { message } = App.useApp();
  const { socket, isConnected } = useSocket();
  const { orderCode } = useParams<{ orderCode: string }>();
  const navigate = useNavigate();

  const [order, setOrder] = useState<OrderItem | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [syncing, setSyncing] = useState<boolean>(false);
  const [cancelling, setCancelling] = useState<boolean>(false);
  const [recreating, setRecreating] = useState<boolean>(false);
  const [nowMs, setNowMs] = useState<number>(() => Date.now());

  const fetchOrder = useCallback(async (showSpinner = false) => {
    if (!orderCode) return;
    if (showSpinner) {
      setLoading(true);
    }
    try {
      const res = await getOrderDetailApi(orderCode);
      if (res.success && res.data) {
        setOrder(res.data);
      }
    } catch (error: unknown) {
      if (isAxiosError(error) && error.response?.data?.message) {
        message.error(error.response.data.message);
      } else {
        message.error(t('checkout.loadError'));
      }
    } finally {
      setLoading(false);
    }
  }, [orderCode, message, t]);

  useEffect(() => {
    let ignore = false;
    const load = async () => {
      if (!orderCode) return;
      try {
        const res = await getOrderDetailApi(orderCode);
        if (!ignore && res.success && res.data) {
          setOrder(res.data);
        }
      } catch (error: unknown) {
        if (!ignore) {
          if (isAxiosError(error) && error.response?.data?.message) {
            message.error(error.response.data.message);
          } else {
            message.error(t('checkout.loadError'));
          }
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
  }, [orderCode, message, t]);

  const secondsLeft =
    order && order.status === 'pending'
      ? Math.max(
          0,
          Math.floor((new Date(order.expiredAt).getTime() - nowMs) / 1000)
        )
      : 0;

  useEffect(() => {
    if (!order || order.status !== 'pending') {
      return;
    }

    const timer = window.setInterval(() => {
      const current = Date.now();
      setNowMs(current);
      if (new Date(order.expiredAt).getTime() <= current) {
        window.clearInterval(timer);
        void fetchOrder();
      }
    }, 1000);

    return () => window.clearInterval(timer);
  }, [order, fetchOrder]);

  // Listen for real-time order status updates via WebSocket
  useEffect(() => {
    if (!socket || !orderCode || !order || order.status !== 'pending') return;

    const handleOrderStatusUpdated = (payload: {
      orderCode: number;
      status: OrderItem['status'];
    }) => {
      if (Number(payload.orderCode) !== Number(orderCode)) return;

      if (payload.status === 'paid') {
        message.success(t('checkout.paymentSuccess'));
      } else if (payload.status === 'cancelled') {
        message.info(t('checkout.orderCancelledNotice'));
      } else if (payload.status === 'expired') {
        message.warning(t('checkout.orderExpiredNotice'));
      }
      void fetchOrder();
    };

    socket.on('order:status_updated', handleOrderStatusUpdated);
    return () => {
      socket.off('order:status_updated', handleOrderStatusUpdated);
    };
  }, [socket, orderCode, order, fetchOrder, message, t]);

  // Fallback polling (30s when WebSocket is connected, 3s when disconnected)
  useEffect(() => {
    if (!order || order.status !== 'pending' || !orderCode) return;

    const pollIntervalMs = isConnected ? 30000 : 3000;
    const poller = window.setInterval(async () => {
      try {
        const res = await getOrderStatusApi(orderCode);
        if (res.success && res.data) {
          if (res.data.status !== 'pending') {
            window.clearInterval(poller);
            if (res.data.status === 'paid') {
              message.success(t('checkout.paymentSuccess'));
            }
            await fetchOrder();
          }
        }
      } catch {
        // Ignore transient network errors while polling
      }
    }, pollIntervalMs);

    return () => window.clearInterval(poller);
  }, [order, orderCode, isConnected, fetchOrder, message, t]);

  const handleCopy = async (value: string | null | undefined, label: string) => {
    if (!value) return;
    try {
      await navigator.clipboard.writeText(value);
      message.success(t('checkout.copied', { label }));
    } catch {
      message.error(t('checkout.copyError'));
    }
  };

  const handleSyncPayment = async () => {
    if (!orderCode) return;
    setSyncing(true);
    try {
      const res = await syncOrderWithPayOSApi(orderCode);
      if (res.success && res.data) {
        setOrder(res.data);
        if (res.data.status === 'paid') {
          message.success(t('checkout.paymentVerified'));
        } else if (res.data.status === 'pending') {
          message.info(t('checkout.transactionNotDetected'));
        } else {
          const statusKey = ORDER_STATUS_LABEL_KEYS[res.data.status];
          message.warning(t('checkout.currentStatus', { status: statusKey ? t(statusKey) : res.data.status }));
        }
      }
    } catch (error: unknown) {
      if (isAxiosError(error) && error.response?.data?.message) {
        message.error(error.response.data.message);
      } else {
        message.error(t('checkout.verifyError'));
      }
    } finally {
      setSyncing(false);
    }
  };

  const handleCancelOrder = async () => {
    if (!orderCode) return;
    setCancelling(true);
    try {
      const res = await cancelPaymentOrderApi(orderCode);
      if (res.success && res.data) {
        setOrder(res.data);
        message.success(t('checkout.orderCancelled'));
      }
    } catch (error: unknown) {
      if (isAxiosError(error) && error.response?.data?.message) {
        message.error(error.response.data.message);
      } else {
        message.error(t('checkout.cancelError'));
      }
    } finally {
      setCancelling(false);
    }
  };

  const handleRecreateOrder = async () => {
    if (!order?.course?.slug && !order?.courseId) return;
    setRecreating(true);
    try {
      const res = await createPaymentOrderApi(
        order.course?.slug || order.courseId
      );
      if (res.success && res.data) {
        navigate(`/checkout/${res.data.orderCode}`, { replace: true });
      }
    } catch (error: unknown) {
      if (isAxiosError(error) && error.response?.data?.message) {
        message.error(error.response.data.message);
      } else {
        message.error(t('checkout.recreateError'));
      }
    } finally {
      setRecreating(false);
    }
  };

  const formatVnd = (amount: number) => `${amount.toLocaleString(getNumberLocale())} ₫`;

  const formatCountdown = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  if (loading) {
    return (
      <div style={{ padding: '24px 0' }}>
        <Skeleton active paragraph={{ rows: 2 }} />
        <Row gutter={[24, 24]} style={{ marginTop: 24 }}>
          <Col xs={24} lg={13}>
            <Skeleton active paragraph={{ rows: 8 }} />
          </Col>
          <Col xs={24} lg={11}>
            <Skeleton active paragraph={{ rows: 10 }} />
          </Col>
        </Row>
      </div>
    );
  }

  if (!order) {
    return (
      <Card style={cardStyle(token.colorBorder)}>
        <Space direction="vertical" size="middle">
          <Title level={4} style={{ margin: 0 }}>
            {t('checkout.orderNotFound')}
          </Title>
          <Button
            icon={<ArrowLeftIcon />}
            onClick={() => navigate('/courses')}
            style={{ borderRadius: 4 }}
          >
            {t('checkout.backToCourses')}
          </Button>
        </Space>
      </Card>
    );
  }

  const bankInfo = findBankByBin(order.payos.bin);
  const learnUrl = order.course?.slug
    ? order.firstLessonId
      ? `/courses/${order.course.slug}/learn/${order.firstLessonId}`
      : `/courses/${order.course.slug}/learn`
    : '/my-courses';

  return (
    <div style={{ maxWidth: 1120, margin: '0 auto', paddingBottom: 40 }}>
      <div style={{ marginBottom: 20 }}>
        <Space size="middle" align="center" wrap>
          <Button
            icon={<ArrowLeftIcon />}
            onClick={() =>
              navigate(
                order.course?.slug ? `/courses/${order.course.slug}` : '/courses'
              )
            }
            style={{ borderRadius: 4 }}
          >
            {t('checkout.backToCourse')}
          </Button>
          <div>
            <Title level={3} style={{ margin: 0 }}>
              {t('checkout.title')}
            </Title>
            <Text type="secondary">
              {t('checkout.orderId')}: <Text strong>#{order.orderCode}</Text>
            </Text>
          </div>
        </Space>
      </div>

      <Row gutter={[24, 24]} align="top">
        <Col xs={24} lg={12}>
          <Space direction="vertical" size="large" style={{ width: '100%' }}>
            <Card style={cardStyle(token.colorBorder)}>
              <Space align="start" size="middle" style={{ width: '100%' }}>
                {order.course?.thumbnailUrl ? (
                  <img
                    src={order.course.thumbnailUrl}
                    alt={order.course.title}
                    style={{
                      width: 112,
                      height: 76,
                      objectFit: 'cover',
                      borderRadius: 6,
                      border: `1px solid ${token.colorBorder}`,
                    }}
                  />
                ) : (
                  <div
                    style={{
                      width: 112,
                      height: 76,
                      borderRadius: 6,
                      background: 'var(--c-surface-sunken)',
                      border: `1px solid ${token.colorBorder}`,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    <CreditCardIcon style={{ fontSize: 28, color: 'var(--c-text-muted)' }} />
                  </div>
                )}
                <div style={{ flex: 1 }}>
                  <Tag
                    style={{
                      borderRadius: 9999,
                      marginBottom: 6,
                      border: `1px solid ${token.colorBorder}`,
                      background: 'var(--c-surface-sunken)',
                      textTransform: 'uppercase',
                      fontSize: 11,
                      fontWeight: 600,
                    }}
                  >
                    {order.course?.level
                      ? LEVEL_LABEL_KEYS[order.course.level]
                        ? t(LEVEL_LABEL_KEYS[order.course.level])
                        : order.course.level
                      : t('checkout.courseTag')}
                  </Tag>
                  <Title level={4} style={{ margin: '0 0 4px 0' }}>
                    {order.course?.title || t('checkout.onlineCourse')}
                  </Title>
                  {order.course?.instructor && (
                    <Text type="secondary">
                      {t('checkout.instructor', { name: order.course.instructor.fullName })}
                    </Text>
                  )}
                </div>
              </Space>

              <Divider style={{ margin: '16px 0' }} />

              <Space direction="vertical" size="small" style={{ width: '100%' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <Text type="secondary">{t('checkout.paymentMethod')}</Text>
                  <Text strong>{t('checkout.paymentMethodValue')}</Text>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <Text type="secondary">{t('checkout.coursePrice')}</Text>
                  <Text>{formatVnd(order.grossAmount)}</Text>
                </div>
                <Divider style={{ margin: '8px 0' }} />
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <Text strong style={{ fontSize: 16 }}>
                    {t('checkout.totalAmount')}
                  </Text>
                  <Title level={3} style={{ margin: 0, color: 'var(--c-success-text)' }}>
                    {formatVnd(order.grossAmount)}
                  </Title>
                </div>
              </Space>
            </Card>

            <Card
              title={
                <Space>
                  <QrCodeIcon />
                  <span>{t('checkout.quickInstructions')}</span>
                </Space>
              }
              style={cardStyle(token.colorBorder)}
            >
              <Steps
                direction="vertical"
                size="small"
                current={order.status === 'paid' ? 3 : 0}
                items={[
                  {
                    title: t('checkout.step1Title'),
                    description: t('checkout.step1Description'),
                  },
                  {
                    title: t('checkout.step2Title'),
                    description: t('checkout.step2Description'),
                  },
                  {
                    title: t('checkout.step3Title'),
                    description: t('checkout.step3Description'),
                  },
                ]}
              />
            </Card>
          </Space>
        </Col>

        <Col xs={24} lg={12}>
          {order.status === 'paid' && (
            <Card style={cardStyle('#059669')}>
              <div style={{ textAlign: 'center', padding: '16px 8px' }}>
                <CircleCheckIcon
                  style={{ fontSize: 56, color: 'var(--c-success-text)', marginBottom: 12 }}
                />
                <Title level={3} style={{ margin: '0 0 8px 0' }}>
                  {t('checkout.paidTitle')}
                </Title>
                <Paragraph type="secondary">
                  <Trans
                    i18nKey="checkout.courseUnlocked"
                    ns="payment"
                    values={{ title: order.course?.title ?? '' }}
                    components={{ bold: <Text strong /> }}
                  />
                </Paragraph>

                <div
                  style={{
                    background: 'var(--c-surface-alt)',
                    border: `1px solid ${token.colorBorder}`,
                    borderRadius: 8,
                    padding: 16,
                    textAlign: 'left',
                    marginBottom: 20,
                  }}
                >
                  <Space direction="vertical" size="small" style={{ width: '100%' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                      <Text type="secondary">{t('checkout.orderId')}</Text>
                      <Text strong>#{order.orderCode}</Text>
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                      <Text type="secondary">{t('checkout.amountPaid')}</Text>
                      <Text strong>{formatVnd(order.grossAmount)}</Text>
                    </div>
                    {order.payos.reference && (
                      <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                        <Text type="secondary">{t('checkout.bankReference')}</Text>
                        <Text code>{order.payos.reference}</Text>
                      </div>
                    )}
                    {order.paidAt && (
                      <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                        <Text type="secondary">{t('checkout.paidAt')}</Text>
                        <Text>{new Date(order.paidAt).toLocaleString(getNumberLocale())}</Text>
                      </div>
                    )}
                  </Space>
                </div>

                <Space direction="vertical" size="middle" style={{ width: '100%' }}>
                  <Button
                    type="primary"
                    size="large"
                    block
                    icon={<CirclePlayIcon />}
                    onClick={() => navigate(learnUrl)}
                    style={{
                      backgroundColor: '#a3e635',
                      borderColor: 'var(--c-text)',
                      color: 'var(--c-ink-fixed)',
                      fontWeight: 700,
                      borderRadius: 4,
                      boxShadow: '2px 2px 0 0 var(--c-shadow)',
                    }}
                  >
                    {t('checkout.startLearning')}
                  </Button>
                  <Link to="/my-orders" style={{ display: 'block' }}>
                    <Button block style={{ borderRadius: 4 }}>
                      {t('checkout.viewOrderHistory')}
                    </Button>
                  </Link>
                </Space>
              </div>
            </Card>
          )}

          {(order.status === 'expired' || order.status === 'cancelled') && (
            <Card style={cardStyle('#ef4444')}>
              <div style={{ textAlign: 'center', padding: '20px 8px' }}>
                <CircleXIcon
                  style={{ fontSize: 52, color: 'var(--c-danger-text)', marginBottom: 12 }}
                />
                <Title level={3} style={{ margin: '0 0 8px 0' }}>
                  {order.status === 'expired'
                    ? t('checkout.expiredTitle')
                    : t('checkout.cancelledTitle')}
                </Title>
                <Paragraph type="secondary">
                  {t('checkout.qrInvalid', { code: order.orderCode })}
                </Paragraph>

                <Space direction="vertical" size="middle" style={{ width: '100%', marginTop: 12 }}>
                  <Button
                    type="primary"
                    size="large"
                    block
                    icon={<RotateCwIcon />}
                    loading={recreating}
                    onClick={handleRecreateOrder}
                    style={{
                      backgroundColor: '#a3e635',
                      borderColor: 'var(--c-text)',
                      color: 'var(--c-ink-fixed)',
                      fontWeight: 700,
                      borderRadius: 4,
                      boxShadow: '2px 2px 0 0 var(--c-shadow)',
                    }}
                  >
                    {t('checkout.createNewOrder')}
                  </Button>
                  <Button
                    block
                    style={{ borderRadius: 4 }}
                    onClick={() => navigate('/my-orders')}
                  >
                    {t('checkout.viewOrderHistory')}
                  </Button>
                </Space>
              </div>
            </Card>
          )}

          {order.status === 'pending' && (
            <Card style={cardStyle('var(--c-text)')}>
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  marginBottom: 16,
                  flexWrap: 'wrap',
                  gap: 8,
                }}
              >
                <Tag
                  color="warning"
                  icon={<ClockIcon />}
                  style={{ borderRadius: 9999, padding: '2px 10px', fontWeight: 600 }}
                >
                  {t('checkout.awaitingPayment')}
                </Tag>
                <Text strong style={{ color: secondsLeft <= 60 ? '#ef4444' : 'var(--c-text)' }}>
                  {t('checkout.expiresIn', { time: formatCountdown(secondsLeft) })}
                </Text>
              </div>

              <div
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  padding: 20,
                  background: 'var(--c-layout)',
                  border: '1.5px solid var(--c-text)',
                  borderRadius: 8,
                  marginBottom: 16,
                }}
              >
                {order.payos.qrCode ? (
                  <div
                    style={{
                      background: '#ffffff',
                      padding: 14,
                      borderRadius: 8,
                      border: '1.5px solid var(--c-text)',
                      boxShadow: '2px 2px 0 0 var(--c-shadow)',
                    }}
                  >
                    <QRCodeSVG
                      value={order.payos.qrCode}
                      size={220}
                      level="M"
                      includeMargin={false}
                    />
                  </div>
                ) : (
                  <Alert
                    type="warning"
                    showIcon
                    message={t('checkout.qrUnavailable')}
                  />
                )}
                <Space style={{ marginTop: 12 }}>
                  <ShieldCheckIcon style={{ color: 'var(--c-success-text)' }} />
                  <Text strong>VietQR · Napas 24/7</Text>
                </Space>
              </div>

              <div
                style={{
                  border: `1px solid ${token.colorBorder}`,
                  borderRadius: 8,
                  padding: 14,
                  marginBottom: 16,
                  background: 'var(--c-surface)',
                }}
              >
                <Space direction="vertical" size="small" style={{ width: '100%' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <Text type="secondary">{t('checkout.bank')}</Text>
                    <Text strong>
                      {bankInfo ? `${bankInfo.shortName}` : `BIN ${order.payos.bin || t('checkout.binNotAvailable')}`}
                    </Text>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <Text type="secondary">{t('checkout.accountName')}</Text>
                    <Text strong>{order.payos.accountName || '-'}</Text>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <Text type="secondary">{t('checkout.accountNumber')}</Text>
                    <Space size="small">
                      <Text strong copyable={false}>
                        {order.payos.accountNumber || '-'}
                      </Text>
                      <Button
                        size="small"
                        aria-label={`${t('common:actions.copy')} ${t('checkout.copyAccountNumber')}`}
                        icon={<CopyIcon />}
                        onClick={() => handleCopy(order.payos.accountNumber, t('checkout.copyAccountNumber'))}
                        style={{ borderRadius: 4 }}
                      />
                    </Space>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <Text type="secondary">{t('checkout.amount')}</Text>
                    <Space size="small">
                      <Text strong style={{ color: 'var(--c-success-text)' }}>
                        {formatVnd(order.grossAmount)}
                      </Text>
                      <Button
                        size="small"
                        aria-label={`${t('common:actions.copy')} ${t('checkout.copyAmount')}`}
                        icon={<CopyIcon />}
                        onClick={() => handleCopy(String(order.grossAmount), t('checkout.copyAmount'))}
                        style={{ borderRadius: 4 }}
                      />
                    </Space>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <Text type="secondary">{t('checkout.transferContent')}</Text>
                    <Space size="small">
                      <Text code strong>
                        {order.payos.description || `KH ${order.orderCode}`}
                      </Text>
                      <Button
                        size="small"
                        aria-label={`${t('common:actions.copy')} ${t('checkout.copyTransferContent')}`}
                        icon={<CopyIcon />}
                        onClick={() =>
                          handleCopy(
                            order.payos.description || `KH ${order.orderCode}`,
                            t('checkout.copyTransferContent')
                          )
                        }
                        style={{ borderRadius: 4 }}
                      />
                    </Space>
                  </div>
                </Space>
              </div>

              <Alert
                type="info"
                showIcon
                icon={<RefreshCwIcon spin />}
                message={t('checkout.waitingTitle')}
                description={t('checkout.waitingDescription')}
                style={{ marginBottom: 16, borderRadius: 6 }}
              />

              <Space direction="vertical" size="small" style={{ width: '100%' }}>
                <Button
                  type="primary"
                  size="large"
                  block
                  icon={<RefreshCwIcon />}
                  loading={syncing}
                  onClick={handleSyncPayment}
                  style={{
                    backgroundColor: '#a3e635',
                    borderColor: 'var(--c-text)',
                    color: 'var(--c-ink-fixed)',
                    fontWeight: 700,
                    borderRadius: 4,
                    boxShadow: '2px 2px 0 0 var(--c-shadow)',
                  }}
                >
                  {t('checkout.verifyNow')}
                </Button>

                <Row gutter={12}>
                  {order.payos.checkoutUrl && (
                    <Col span={12}>
                      <Button
                        block
                        icon={<ExternalLinkIcon />}
                        href={order.payos.checkoutUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        style={{ borderRadius: 4 }}
                      >
                        {t('checkout.openPayos')}
                      </Button>
                    </Col>
                  )}
                  <Col span={order.payos.checkoutUrl ? 12 : 24}>
                    <Popconfirm
                      title={t('checkout.cancelConfirmTitle')}
                      description={t('checkout.cancelConfirmDescription')}
                      onConfirm={handleCancelOrder}
                      okText={t('checkout.cancelOrder')}
                      cancelText={t('checkout.keepOrder')}
                    >
                      <Button
                        danger
                        block
                        loading={cancelling}
                        style={{ borderRadius: 4 }}
                      >
                        {t('checkout.cancelOrder')}
                      </Button>
                    </Popconfirm>
                  </Col>
                </Row>
              </Space>
            </Card>
          )}
        </Col>
      </Row>
    </div>
  );
};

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
import { useTranslation } from 'react-i18next';
import { getNumberLocale } from '../../../../i18n';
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

const PAYOUT_STATUS_TAG: Record<PayoutStatus, { color: string; labelKey: string }> = {
  pending: { color: 'warning', labelKey: 'payouts.status.pending' },
  completed: { color: 'success', labelKey: 'payouts.status.completed' },
  rejected: { color: 'error', labelKey: 'payouts.status.rejected' },
  cancelled: { color: 'default', labelKey: 'payouts.status.cancelled' },
};

interface AdminPayoutsTabProps {
  onPayoutUpdated?: () => void;
}

export const AdminPayoutsTab: React.FC<AdminPayoutsTabProps> = ({
  onPayoutUpdated,
}) => {
  const { t } = useTranslation('adminFinance');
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
      message.error(t('payouts.loadError'));
    } finally {
      setLoading(false);
    }
  }, [page, status, message, t]);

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
        if (!ignore) message.error(t('payouts.loadError'));
      } finally {
        if (!ignore) setLoading(false);
      }
    };
    void load();
    return () => {
      ignore = true;
    };
  }, [page, status, message, t]);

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
        message.success(t('payouts.completeSuccess'));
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
        message.error(t('payouts.completeError'));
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
        message.success(t('payouts.rejectSuccess'));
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
        message.error(t('payouts.rejectError'));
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
            t('payouts.generateSuccess', {
              count: d.createdCount,
              cycleMonth: d.cycleMonth,
              amount: `${d.totalAmount.toLocaleString(getNumberLocale())} ₫`,
            })
          );
        } else {
          message.info(
            t('payouts.generateNone', {
              cycleMonth: d.cycleMonth,
              missingBank:
                d.skippedMissingBankCount > 0
                  ? t('payouts.generateMissingBank', { count: d.skippedMissingBankCount })
                  : '',
            })
          );
        }
        await fetchPayouts();
        if (onPayoutUpdated) onPayoutUpdated();
      }
    } catch (error: unknown) {
      if (isAxiosError(error) && error.response?.data?.message) {
        message.error(error.response.data.message);
      } else {
        message.error(t('payouts.generateError'));
      }
    } finally {
      setGeneratingCycle(false);
    }
  };

  const formatVnd = (v: number) => `${v.toLocaleString(getNumberLocale())} ₫`;

  const columns: ColumnsType<PayoutRequestItem> = [
    {
      title: t('payouts.columns.cycle'),
      dataIndex: 'cycleMonth',
      render: (cycle: string | null | undefined) =>
        cycle ? (
          <Tag color="blue" style={{ borderRadius: 9999, fontWeight: 600 }}>
            {cycle}
          </Tag>
        ) : (
          <Text type="secondary">{t('payouts.manual')}</Text>
        ),
    },
    {
      title: t('payouts.columns.lecturer'),
      render: (_, r) => (
        <Space direction="vertical" size={0}>
          <Text strong>{r.lecturer?.fullName || t('payouts.columns.lecturer')}</Text>
          <Text type="secondary" style={{ fontSize: 12 }}>
            {r.lecturer?.email}
          </Text>
        </Space>
      ),
    },
    {
      title: t('payouts.columns.amount'),
      dataIndex: 'amount',
      align: 'right',
      render: (v: number) => (
        <Text strong style={{ color: '#059669' }}>
          {formatVnd(v)}
        </Text>
      ),
    },
    {
      title: t('payouts.columns.destinationBank'),
      render: (_, r) => (
        <Space direction="vertical" size={0}>
          <Text strong>
            {r.bankName} · {r.bankAccountNumber}
          </Text>
          <Text type="secondary" style={{ fontSize: 12 }}>
            {r.bankAccountName} · {t('payouts.memo')}: <Text code>{r.transferContent}</Text>
          </Text>
        </Space>
      ),
    },
    {
      title: t('payouts.columns.status'),
      dataIndex: 'status',
      render: (st: PayoutStatus) => {
        const cfg = PAYOUT_STATUS_TAG[st];
        return (
          <Tag color={cfg.color} style={{ borderRadius: 9999, fontWeight: 600 }}>
            {t(cfg.labelKey)}
          </Tag>
        );
      },
    },
    {
      title: t('payouts.columns.createdAt'),
      dataIndex: 'createdAt',
      render: (d: string) => new Date(d).toLocaleString(getNumberLocale()),
    },
    {
      title: t('payouts.columns.actions'),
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
                borderColor: 'var(--c-text)',
                color: 'var(--c-ink-fixed)',
                fontWeight: 600,
                borderRadius: 4,
              }}
            >
              {t('payouts.payAndApprove')}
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
              {t('payouts.reject')}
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
          placeholder={t('payouts.statusFilterPlaceholder')}
          style={{ width: 200 }}
          value={status}
          onChange={(val) => {
            setStatus(val);
            setPage(1);
          }}
          options={[
            { value: 'pending', label: t('payouts.status.pending') },
            { value: 'completed', label: t('payouts.status.completed') },
            { value: 'rejected', label: t('payouts.status.rejected') },
            { value: 'cancelled', label: t('payouts.status.cancelled') },
          ]}
        />

        <Space>
          <Popconfirm
            title={t('payouts.runCycle.confirmTitle')}
            description={t('payouts.runCycle.confirmDescription')}
            onConfirm={() => void handleGenerateCycle()}
            okText={t('payouts.runCycle.ok')}
            cancelText={t('common:actions.cancel')}
          >
            <Button
              type="primary"
              icon={<ThunderboltOutlined />}
              loading={generatingCycle}
              style={{
                backgroundColor: '#a3e635',
                borderColor: 'var(--c-text)',
                color: 'var(--c-ink-fixed)',
                fontWeight: 700,
                borderRadius: 4,
                boxShadow: '2px 2px 0 0 var(--c-shadow)',
              }}
            >
              {t('payouts.runCycle.button')}
            </Button>
          </Popconfirm>
          <Button
            icon={<ReloadOutlined />}
            onClick={() => void fetchPayouts()}
            style={{ borderRadius: 4 }}
          >
            {t('common:actions.refresh')}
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
            <span>{t('payouts.completeModal.title')}</span>
          </Space>
        }
      >
        {selectedPayout && (
          <div>
            <Alert
              type="info"
              showIcon
              message={t('payouts.completeModal.instructions')}
              style={{ marginBottom: 16, borderRadius: 6 }}
            />

            <div
              style={{
                textAlign: 'center',
                background: 'var(--c-layout)',
                border: '1.5px solid var(--c-text)',
                borderRadius: 8,
                padding: 16,
                marginBottom: 16,
              }}
            >
              <img
                src={selectedPayout.vietqrUrl}
                alt={t('payouts.completeModal.qrAlt')}
                style={{
                  maxWidth: 260,
                  width: '100%',
                  borderRadius: 8,
                  border: '1px solid var(--c-border)',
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
                {selectedPayout.bankAccountName} · {t('payouts.memo')}:{' '}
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
                label={t('payouts.completeModal.transactionReference')}
                rules={[
                  { required: true, message: t('payouts.completeModal.transactionReferenceRequired') },
                ]}
              >
                <Input placeholder={t('payouts.completeModal.transactionReferencePlaceholder')} style={{ borderRadius: 4 }} />
              </Form.Item>
              <Form.Item name="adminNote" label={t('payouts.completeModal.note')}>
                <Input.TextArea rows={2} placeholder={t('payouts.completeModal.notePlaceholder')} />
              </Form.Item>
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
                <Button
                  onClick={() => {
                    setModalMode(null);
                    setSelectedPayout(null);
                  }}
                  style={{ borderRadius: 4 }}
                >
                  {t('common:actions.close')}
                </Button>
                <Button
                  type="primary"
                  htmlType="submit"
                  loading={submitting}
                  style={{
                    backgroundColor: '#a3e635',
                    borderColor: 'var(--c-text)',
                    color: 'var(--c-ink-fixed)',
                    fontWeight: 700,
                    borderRadius: 4,
                  }}
                >
                  {t('payouts.completeModal.confirm')}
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
            <span>{t('payouts.rejectModal.title')}</span>
          </Space>
        }
      >
        {selectedPayout && (
          <Form form={rejectForm} layout="vertical" onFinish={handleRejectSubmit}>
            <Alert
              type="warning"
              showIcon
              message={t('payouts.rejectModal.refundNotice', {
                amount: formatVnd(selectedPayout.amount),
                name: selectedPayout.lecturer?.fullName || t('payouts.rejectModal.lecturerFallback'),
              })}
              style={{ marginBottom: 16, borderRadius: 6 }}
            />
            <Form.Item
              name="adminNote"
              label={t('payouts.rejectModal.reason')}
              rules={[
                { required: true, message: t('payouts.rejectModal.reasonRequired') },
                { min: 3, message: t('payouts.rejectModal.reasonMin') },
              ]}
            >
              <Input.TextArea
                rows={3}
                placeholder={t('payouts.rejectModal.reasonPlaceholder')}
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
                {t('common:actions.close')}
              </Button>
              <Button
                danger
                type="primary"
                htmlType="submit"
                loading={submitting}
                style={{ borderRadius: 4 }}
              >
                {t('payouts.rejectModal.confirm')}
              </Button>
            </div>
          </Form>
        )}
      </Modal>
    </div>
  );
};

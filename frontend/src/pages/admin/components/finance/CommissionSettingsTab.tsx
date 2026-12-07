import React, { useEffect, useState } from 'react';
import {
  Row,
  Col,
  Card,
  Typography,
  Slider,
  InputNumber,
  Button,
  Table,
  Tag,
  Space,
  Divider,
  Alert,
  Skeleton,
  App,
} from 'antd';
import type { ColumnsType } from 'antd/es/table';
import {
  PercentageOutlined,
  SaveOutlined,
  UndoOutlined,
} from '@ant-design/icons';
import { isAxiosError } from 'axios';
import { useTranslation } from 'react-i18next';
import { getNumberLocale } from '../../../../i18n';
import {
  getAdminCommissionSettingsApi,
  updateAdminPlatformSettingsApi,
  updateCourseCommissionApi,
  updateLecturerCommissionApi,
} from '../../../../api/revenue.api';
import type { AdminCommissionSettingsResponse } from '../../../../types/revenue.types';

const { Title, Text } = Typography;

export const CommissionSettingsTab: React.FC = () => {
  const { t } = useTranslation('adminFinance');
  const { message } = App.useApp();

  const [data, setData] = useState<AdminCommissionSettingsResponse | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [savingGlobal, setSavingGlobal] = useState<boolean>(false);

  const [defaultRate, setDefaultRate] = useState<number>(30);
  const [minPayout, setMinPayout] = useState<number>(100000);
  const [expiryMinutes, setExpiryMinutes] = useState<number>(15);

  const [lecturerDrafts, setLecturerDrafts] = useState<Record<string, number | null>>({});
  const [courseDrafts, setCourseDrafts] = useState<Record<string, number | null>>({});
  const [savingRowId, setSavingRowId] = useState<string | null>(null);

  useEffect(() => {
    let ignore = false;
    const load = async () => {
      try {
        const res = await getAdminCommissionSettingsApi();
        if (!ignore && res.success && res.data) {
          setData(res.data);
          setDefaultRate(res.data.settings.defaultPlatformFeeRate);
          setMinPayout(res.data.settings.minPayoutAmount);
          setExpiryMinutes(res.data.settings.orderExpiryMinutes);

          const lMap: Record<string, number | null> = {};
          res.data.lecturers.forEach((l) => {
            lMap[l.id] = l.platformFeeRate;
          });
          setLecturerDrafts(lMap);

          const cMap: Record<string, number | null> = {};
          res.data.courses.forEach((c) => {
            cMap[c.id] = c.platformFeeRate;
          });
          setCourseDrafts(cMap);
        }
      } catch {
        if (!ignore) message.error(t('commission.loadError'));
      } finally {
        if (!ignore) setLoading(false);
      }
    };
    void load();
    return () => {
      ignore = true;
    };
  }, [message, t]);

  const handleSaveGlobal = async () => {
    setSavingGlobal(true);
    try {
      const res = await updateAdminPlatformSettingsApi({
        defaultPlatformFeeRate: defaultRate,
        minPayoutAmount: minPayout,
        orderExpiryMinutes: expiryMinutes,
      });
      if (res.success && res.data) {
        message.success(t('commission.global.saveSuccess'));
        setData((prev) => (prev ? { ...prev, settings: res.data! } : prev));
      }
    } catch (error: unknown) {
      if (isAxiosError(error) && error.response?.data?.message) {
        message.error(error.response.data.message);
      } else {
        message.error(t('commission.global.saveError'));
      }
    } finally {
      setSavingGlobal(false);
    }
  };

  const handleSaveLecturerRate = async (
    lecturerId: string,
    rate: number | null
  ) => {
    setSavingRowId(lecturerId);
    try {
      const res = await updateLecturerCommissionApi(lecturerId, rate);
      if (res.success) {
        message.success(
          rate === null
            ? t('commission.lecturer.resetSuccess')
            : t('commission.lecturer.setSuccess', { rate })
        );
        setLecturerDrafts((prev) => ({ ...prev, [lecturerId]: rate }));
        setData((prev) =>
          prev
            ? {
                ...prev,
                lecturers: prev.lecturers.map((l) =>
                  l.id === lecturerId ? { ...l, platformFeeRate: rate } : l
                ),
              }
            : prev
        );
      }
    } catch {
      message.error(t('commission.lecturer.updateError'));
    } finally {
      setSavingRowId(null);
    }
  };

  const handleSaveCourseRate = async (
    courseId: string,
    rate: number | null
  ) => {
    setSavingRowId(courseId);
    try {
      const res = await updateCourseCommissionApi(courseId, rate);
      if (res.success) {
        message.success(
          rate === null
            ? t('commission.course.resetSuccess')
            : t('commission.course.setSuccess', { rate })
        );
        setCourseDrafts((prev) => ({ ...prev, [courseId]: rate }));
        setData((prev) =>
          prev
            ? {
                ...prev,
                courses: prev.courses.map((c) =>
                  c.id === courseId ? { ...c, platformFeeRate: rate } : c
                ),
              }
            : prev
        );
      }
    } catch {
      message.error(t('commission.course.updateError'));
    } finally {
      setSavingRowId(null);
    }
  };

  if (loading) {
    return <Skeleton active paragraph={{ rows: 8 }} />;
  }

  const simPrice = 1_000_000;
  const simAdmin = Math.round((simPrice * defaultRate) / 100);
  const simLecturer = simPrice - simAdmin;
  const groupSeparator = getNumberLocale() === 'en-US' ? ',' : '.';

  const lecturerColumns: ColumnsType<AdminCommissionSettingsResponse['lecturers'][0]> = [
    {
      title: t('commission.lecturer.column'),
      render: (_, r) => (
        <Space direction="vertical" size={0}>
          <Text strong>{r.fullName}</Text>
          <Text type="secondary" style={{ fontSize: 12 }}>
            {r.email}
          </Text>
        </Space>
      ),
    },
    {
      title: t('commission.appliedRule'),
      render: (_, r) =>
        r.platformFeeRate !== null ? (
          <Tag color="blue" style={{ borderRadius: 9999 }}>
            {t('commission.lecturer.customRule', {
              admin: r.platformFeeRate,
              lecturer: 100 - r.platformFeeRate,
            })}
          </Tag>
        ) : (
          <Tag style={{ borderRadius: 9999 }}>
            {t('commission.lecturer.inheritsGlobal', {
              rate: data?.settings.defaultPlatformFeeRate,
            })}
          </Tag>
        ),
    },
    {
      title: t('commission.customAdminFee'),
      render: (_, r) => (
        <InputNumber
          min={0}
          max={100}
          value={lecturerDrafts[r.id] ?? undefined}
          placeholder={t('commission.lecturer.defaultPlaceholder', {
            rate: data?.settings.defaultPlatformFeeRate,
          })}
          onChange={(val) =>
            setLecturerDrafts((prev) => ({
              ...prev,
              [r.id]: val === null ? null : Number(val),
            }))
          }
          addonAfter="%"
          style={{ width: 170 }}
        />
      ),
    },
    {
      title: t('commission.actions'),
      align: 'right',
      render: (_, r) => (
        <Space>
          <Button
            size="small"
            type="primary"
            icon={<SaveOutlined />}
            loading={savingRowId === r.id}
            onClick={() =>
              void handleSaveLecturerRate(r.id, lecturerDrafts[r.id] ?? null)
            }
            style={{
              backgroundColor: '#a3e635',
              borderColor: 'var(--c-text)',
              color: 'var(--c-ink-fixed)',
              fontWeight: 600,
              borderRadius: 4,
            }}
          >
            {t('common:actions.save')}
          </Button>
          {r.platformFeeRate !== null && (
            <Button
              size="small"
              icon={<UndoOutlined />}
              loading={savingRowId === r.id}
              onClick={() => void handleSaveLecturerRate(r.id, null)}
              style={{ borderRadius: 4 }}
            >
              {t('commission.reset')}
            </Button>
          )}
        </Space>
      ),
    },
  ];

  const courseColumns: ColumnsType<AdminCommissionSettingsResponse['courses'][0]> = [
    {
      title: t('commission.course.column'),
      render: (_, r) => (
        <Space direction="vertical" size={0}>
          <Text strong>{r.title}</Text>
          <Text type="secondary" style={{ fontSize: 12 }}>
            {t('commission.course.lecturerAndPrice', {
              lecturer: r.lecturer.fullName,
              price: r.price.toLocaleString(getNumberLocale()),
            })}
          </Text>
        </Space>
      ),
    },
    {
      title: t('commission.appliedRule'),
      render: (_, r) =>
        r.platformFeeRate !== null ? (
          <Tag color="purple" style={{ borderRadius: 9999 }}>
            {t('commission.course.overrideRule', {
              admin: r.platformFeeRate,
              lecturer: 100 - r.platformFeeRate,
            })}
          </Tag>
        ) : (
          <Tag style={{ borderRadius: 9999 }}>{t('commission.course.inheritsLecturerGlobal')}</Tag>
        ),
    },
    {
      title: t('commission.customAdminFee'),
      render: (_, r) => (
        <InputNumber
          min={0}
          max={100}
          value={courseDrafts[r.id] ?? undefined}
          placeholder={t('commission.course.inheritPlaceholder')}
          onChange={(val) =>
            setCourseDrafts((prev) => ({
              ...prev,
              [r.id]: val === null ? null : Number(val),
            }))
          }
          addonAfter="%"
          style={{ width: 160 }}
        />
      ),
    },
    {
      title: t('commission.actions'),
      align: 'right',
      render: (_, r) => (
        <Space>
          <Button
            size="small"
            type="primary"
            icon={<SaveOutlined />}
            loading={savingRowId === r.id}
            onClick={() =>
              void handleSaveCourseRate(r.id, courseDrafts[r.id] ?? null)
            }
            style={{
              backgroundColor: '#a3e635',
              borderColor: 'var(--c-text)',
              color: 'var(--c-ink-fixed)',
              fontWeight: 600,
              borderRadius: 4,
            }}
          >
            {t('common:actions.save')}
          </Button>
          {r.platformFeeRate !== null && (
            <Button
              size="small"
              icon={<UndoOutlined />}
              loading={savingRowId === r.id}
              onClick={() => void handleSaveCourseRate(r.id, null)}
              style={{ borderRadius: 4 }}
            >
              {t('commission.reset')}
            </Button>
          )}
        </Space>
      ),
    },
  ];

  return (
    <Space direction="vertical" size="large" style={{ width: '100%' }}>
      <Alert
        type="info"
        showIcon
        message={t('commission.priorityNotice')}
        style={{ borderRadius: 6 }}
      />

      <Card
        title={
          <Space>
            <PercentageOutlined />
            <span>{t('commission.global.title')}</span>
          </Space>
        }
        style={{ borderRadius: 8, border: '1.5px solid var(--c-text)' }}
      >
        <Row gutter={[24, 24]} align="middle">
          <Col xs={24} lg={14}>
            <Space direction="vertical" size="middle" style={{ width: '100%' }}>
              <div>
                <Text strong>
                  {t('commission.global.defaultFee', {
                    admin: defaultRate,
                    lecturer: 100 - defaultRate,
                  })}
                </Text>
                <Row gutter={16} align="middle" style={{ marginTop: 8 }}>
                  <Col flex="auto">
                    <Slider
                      min={0}
                      max={100}
                      value={defaultRate}
                      onChange={(val) => setDefaultRate(val)}
                    />
                  </Col>
                  <Col>
                    <InputNumber
                      min={0}
                      max={100}
                      value={defaultRate}
                      onChange={(val) => setDefaultRate(Number(val ?? 0))}
                      addonAfter="%"
                    />
                  </Col>
                </Row>
              </div>

              <Row gutter={16}>
                <Col xs={24} sm={12}>
                  <Text strong style={{ display: 'block', marginBottom: 6 }}>
                    {t('commission.global.minPayout')}
                  </Text>
                  <InputNumber
                    style={{ width: '100%' }}
                    min={0}
                    step={50000}
                    value={minPayout}
                    onChange={(val) => setMinPayout(Number(val ?? 0))}
                    formatter={(value) =>
                      `${value}`.replace(/\B(?=(\d{3})+(?!\d))/g, groupSeparator)
                    }
                    parser={(value) => Number((value || '').split(groupSeparator).join(''))}
                    addonAfter="₫"
                  />
                </Col>
                <Col xs={24} sm={12}>
                  <Text strong style={{ display: 'block', marginBottom: 6 }}>
                    {t('commission.global.orderExpiry')}
                  </Text>
                  <InputNumber
                    style={{ width: '100%' }}
                    min={1}
                    max={1440}
                    value={expiryMinutes}
                    onChange={(val) => setExpiryMinutes(Number(val ?? 15))}
                    addonAfter={t('commission.global.minutesUnit')}
                  />
                </Col>
              </Row>

              <Button
                type="primary"
                icon={<SaveOutlined />}
                loading={savingGlobal}
                onClick={() => void handleSaveGlobal()}
                style={{
                  backgroundColor: '#a3e635',
                  borderColor: 'var(--c-text)',
                  color: 'var(--c-ink-fixed)',
                  fontWeight: 700,
                  borderRadius: 4,
                  boxShadow: '2px 2px 0 0 var(--c-shadow)',
                }}
              >
                {t('commission.global.save')}
              </Button>
            </Space>
          </Col>

          <Col xs={24} lg={10}>
            <div
              style={{
                background: 'var(--c-layout)',
                border: '1.5px solid var(--c-text)',
                borderRadius: 8,
                padding: 16,
              }}
            >
              <Title level={5} style={{ marginTop: 0 }}>
                {t('commission.simulator.title', {
                  price: simPrice.toLocaleString(getNumberLocale()),
                })}
              </Title>
              <Space direction="vertical" size="small" style={{ width: '100%' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <Text type="secondary">{t('commission.simulator.studentPays')}</Text>
                  <Text strong>{simPrice.toLocaleString(getNumberLocale())} ₫</Text>
                </div>
                <Divider style={{ margin: '6px 0' }} />
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <Text>{t('commission.simulator.adminProfit', { rate: defaultRate })}</Text>
                  <Text strong style={{ color: '#2563eb' }}>
                    {simAdmin.toLocaleString(getNumberLocale())} ₫
                  </Text>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <Text>{t('commission.simulator.lecturerEarnings', { rate: 100 - defaultRate })}</Text>
                  <Text strong style={{ color: '#059669' }}>
                    {simLecturer.toLocaleString(getNumberLocale())} ₫
                  </Text>
                </div>
              </Space>
            </div>
          </Col>
        </Row>
      </Card>

      <Card
        title={t('commission.lecturer.cardTitle')}
        style={{ borderRadius: 8 }}
      >
        <Table
          rowKey="id"
          columns={lecturerColumns}
          dataSource={data?.lecturers || []}
          pagination={{ pageSize: 5 }}
          scroll={{ x: 700 }}
        />
      </Card>

      <Card
        title={t('commission.course.cardTitle')}
        style={{ borderRadius: 8 }}
      >
        <Table
          rowKey="id"
          columns={courseColumns}
          dataSource={data?.courses || []}
          pagination={{ pageSize: 5 }}
          scroll={{ x: 700 }}
        />
      </Card>
    </Space>
  );
};

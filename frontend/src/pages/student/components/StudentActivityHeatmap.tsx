import React, { useMemo } from 'react';
import { Card, Typography, Tooltip, Skeleton, Space, theme } from 'antd';
import { CalendarOutlined, InfoCircleOutlined, FireOutlined } from '@ant-design/icons';
import { useTranslation } from 'react-i18next';
import { getNumberLocale } from '../../../i18n';
import type { StudentHeatmapData, HeatmapDayItem } from '../../../types/enrollment.types';

const { Text, Title } = Typography;

interface StudentActivityHeatmapProps {
  heatmap?: StudentHeatmapData;
  loading?: boolean;
}

const LEVEL_COLORS: Record<number, string> = {
  0: 'var(--c-surface-sunken)', // No activity
  1: '#9be9a8', // Low
  2: '#40c463', // Medium
  3: '#30a14e', // High
  4: '#216e39', // Very high
};

const MONTH_KEYS = [
  'jan',
  'feb',
  'mar',
  'apr',
  'may',
  'jun',
  'jul',
  'aug',
  'sep',
  'oct',
  'nov',
  'dec',
];

export const StudentActivityHeatmap: React.FC<StudentActivityHeatmapProps> = ({
  heatmap,
  loading = false,
}) => {
  const { t } = useTranslation('student');
  const { token } = theme.useToken();

  // Nhóm các ngày thành các tuần (mỗi tuần 7 ngày: Sun -> Sat)
  const { weeks, monthLabels } = useMemo(() => {
    if (!heatmap?.days || heatmap.days.length === 0) {
      return { weeks: [], monthLabels: [] };
    }

    const weeksList: HeatmapDayItem[][] = [];
    let currentWeek: HeatmapDayItem[] = [];

    heatmap.days.forEach((dayItem) => {
      currentWeek.push(dayItem);
      if (currentWeek.length === 7) {
        weeksList.push(currentWeek);
        currentWeek = [];
      }
    });

    if (currentWeek.length > 0) {
      weeksList.push(currentWeek);
    }

    // Xác định vị trí hiển thị nhãn tháng trên đầu các tuần
    const labels: Array<{ weekIndex: number; monthName: string }> = [];
    let lastMonth = -1;

    weeksList.forEach((week, wIndex) => {
      // Lấy ngày đầu tuần
      const firstDayInWeek = week[0];
      if (firstDayInWeek) {
        const d = new Date(firstDayInWeek.date);
        const m = d.getMonth();
        // Chỉ đặt nhãn nếu tháng thay đổi và cách nhãn trước ít nhất 2 tuần
        if (m !== lastMonth && (labels.length === 0 || wIndex - labels[labels.length - 1].weekIndex >= 3)) {
          labels.push({
            weekIndex: wIndex,
            monthName: t(`heatmap.months.${MONTH_KEYS[m]}`),
          });
          lastMonth = m;
        }
      }
    });

    return { weeks: weeksList, monthLabels: labels };
  }, [heatmap, t]);

  const formatDateTooltip = (item: HeatmapDayItem) => {
    const d = new Date(item.date);
    const dateFormatted = d.toLocaleDateString(getNumberLocale(), {
      weekday: 'short',
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });

    if (item.count === 0) {
      return `${dateFormatted}: ${t('heatmap.noActivity')}`;
    }

    const parts: string[] = [];
    if (item.lessonCount > 0) {
      parts.push(t('heatmap.lessonCount', { count: item.lessonCount }));
    }
    if (item.quizCount > 0) {
      parts.push(t('heatmap.quizCount', { count: item.quizCount }));
    }

    return `${dateFormatted}: ${t('heatmap.activityCount', { count: item.count })} (${parts.join(', ')})`;
  };

  if (loading || !heatmap) {
    return (
      <Card
        bordered
        style={{
          borderRadius: 8,
          borderColor: token.colorBorder,
          boxShadow: '1px 1px 0px 0px var(--c-shadow)',
          marginBottom: 20,
        }}
        styles={{ body: { padding: '20px 24px' } }}
      >
        <Skeleton active paragraph={{ rows: 3 }} />
      </Card>
    );
  }

  return (
    <Card
      bordered
      style={{
        borderRadius: 8,
        borderColor: token.colorBorder,
        boxShadow: '1px 1px 0px 0px var(--c-shadow)',
        backgroundColor: token.colorBgContainer,
        marginBottom: 20,
        width: '100%',
      }}
      styles={{ body: { padding: '20px 24px' } }}
    >
      {/* 1. Header Card Heatmap */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: 12,
          marginBottom: 16,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <CalendarOutlined style={{ fontSize: 18, color: 'var(--c-success-text)' }} />
          <div>
            <Title level={5} style={{ margin: 0, fontSize: 16, fontWeight: 700 }}>
              {t('heatmap.title')}
            </Title>
            <Text type="secondary" style={{ fontSize: 12 }}>
              {t('heatmap.subtitle')}
            </Text>
          </div>
        </div>

        <Space size={14}>
          <div
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 6,
              backgroundColor: 'var(--c-success-bg)',
              border: '1px solid var(--c-success-border)',
              padding: '4px 12px',
              borderRadius: 9999,
            }}
          >
            <FireOutlined style={{ color: '#16a34a' }} />
            <Text style={{ fontSize: 12, fontWeight: 600, color: 'var(--c-success-text)' }}>
              {t('heatmap.activeDays', { count: heatmap.totalActiveDays })}
            </Text>
          </div>
          <div
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 6,
              backgroundColor: 'var(--c-surface-alt)',
              border: '1px solid var(--c-border)',
              padding: '4px 12px',
              borderRadius: 9999,
            }}
          >
            <Text style={{ fontSize: 12, fontWeight: 600, color: 'var(--c-text-muted)' }}>
              {t('heatmap.activityCount', { count: heatmap.totalActivities })}
            </Text>
          </div>
        </Space>
      </div>

      {/* 2. Lưới Heatmap kiểu GitHub 100% width */}
      <div
        style={{
          width: '100%',
          position: 'relative',
          overflowX: 'auto',
          paddingBottom: 4,
        }}
      >
        <div style={{ minWidth: 780, width: '100%' }}>
          {/* Hàng nhãn Tháng */}
          <div
            style={{
              display: 'flex',
              marginLeft: 34, // Bù trừ chiều rộng cột nhãn thứ Mon/Wed/Fri
              marginBottom: 6,
              position: 'relative',
              height: 18,
            }}
          >
            {monthLabels.map((lbl, idx) => {
              // Tính % vị trí theo số tuần
              const leftPercent = (lbl.weekIndex / weeks.length) * 100;
              return (
                <div
                  key={idx}
                  style={{
                    position: 'absolute',
                    left: `${leftPercent}%`,
                    fontSize: 11,
                    fontWeight: 600,
                    color: token.colorTextSecondary,
                  }}
                >
                  {lbl.monthName}
                </div>
              );
            })}
          </div>

          {/* Lưới các ô theo tuần và thứ */}
          <div style={{ display: 'flex', gap: 10 }}>
            {/* Cột nhãn các Thứ (Mon, Wed, Fri) */}
            <div
              style={{
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
                width: 24,
                height: 105,
                fontSize: 10,
                fontWeight: 600,
                color: token.colorTextQuaternary || 'var(--c-text-subtle)',
                userSelect: 'none',
                textAlign: 'right',
                paddingRight: 4,
              }}
            >
              <span style={{ height: 13, lineHeight: '13px' }}></span>
              <span style={{ height: 13, lineHeight: '13px' }}>{t('heatmap.weekdayMon')}</span>
              <span style={{ height: 13, lineHeight: '13px' }}></span>
              <span style={{ height: 13, lineHeight: '13px' }}>{t('heatmap.weekdayWed')}</span>
              <span style={{ height: 13, lineHeight: '13px' }}></span>
              <span style={{ height: 13, lineHeight: '13px' }}>{t('heatmap.weekdayFri')}</span>
              <span style={{ height: 13, lineHeight: '13px' }}></span>
            </div>

            {/* Các cột tuần trải đều 100% chiều rộng */}
            <div
              style={{
                flex: 1,
                display: 'flex',
                gap: 4,
                justifyContent: 'space-between',
              }}
            >
              {weeks.map((week, wIdx) => (
                <div
                  key={wIdx}
                  style={{
                    flex: 1,
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 4,
                  }}
                >
                  {week.map((dayItem, dIdx) => {
                    const bgColor = LEVEL_COLORS[dayItem.level] || LEVEL_COLORS[0];
                    return (
                      <Tooltip
                        key={dIdx}
                        title={formatDateTooltip(dayItem)}
                        placement="top"
                        arrow
                      >
                        <div
                          style={{
                            width: '100%',
                            aspectRatio: '1',
                            maxHeight: 14,
                            borderRadius: 2,
                            backgroundColor: bgColor,
                            border:
                              dayItem.level === 0
                                ? '1px solid rgba(0, 0, 0, 0.05)'
                                : '1px solid rgba(0, 0, 0, 0.1)',
                            cursor: 'pointer',
                            transition: 'all 0.15s ease',
                          }}
                          onMouseEnter={(e) => {
                            e.currentTarget.style.transform = 'scale(1.25)';
                            e.currentTarget.style.zIndex = '2';
                          }}
                          onMouseLeave={(e) => {
                            e.currentTarget.style.transform = 'scale(1)';
                            e.currentTarget.style.zIndex = '1';
                          }}
                        />
                      </Tooltip>
                    );
                  })}
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* 3. Footer Heatmap: Chú thích Less -> More */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          marginTop: 14,
          paddingTop: 10,
          borderTop: `1px solid ${token.colorBorderSecondary}`,
          fontSize: 11,
          color: token.colorTextSecondary,
        }}
      >
        <Space size={6}>
          <InfoCircleOutlined style={{ fontSize: 12 }} />
          <span>
            {t('heatmap.footnote')}
          </span>
        </Space>

        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <span>{t('heatmap.less')}</span>
          {[0, 1, 2, 3, 4].map((lvl) => (
            <div
              key={lvl}
              style={{
                width: 11,
                height: 11,
                borderRadius: 2,
                backgroundColor: LEVEL_COLORS[lvl],
                border: '1px solid rgba(0, 0, 0, 0.08)',
              }}
            />
          ))}
          <span>{t('heatmap.more')}</span>
        </div>
      </div>
    </Card>
  );
};


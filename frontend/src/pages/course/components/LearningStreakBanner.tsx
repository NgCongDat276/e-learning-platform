import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Typography, theme } from 'antd';
import { useTranslation } from 'react-i18next';
import { ArrowRightIcon, FlameFilledIcon } from '../../../components/icons';
import { IconTile } from '../../../components/IconTile';
import { useAuth } from '../../../context/useAuth';
import { getMyLearningStatsApi } from '../../../api/enrollment.api';

const { Text } = Typography;

/** Study streak shown at the top of the courses page, for signed-in students. */
export const LearningStreakBanner: React.FC = () => {
  const { token } = theme.useToken();
  const { t } = useTranslation('student');
  const { user } = useAuth();
  const isStudent = user?.role === 'student';
  const [streakDays, setStreakDays] = useState<number | null>(null);

  useEffect(() => {
    if (!isStudent) return;
    let ignore = false;
    getMyLearningStatsApi()
      .then((res) => {
        if (!ignore && res.success && res.data) setStreakDays(res.data.metrics.streakDays || 0);
      })
      .catch(() => {
        // The streak is a bonus; the page works without it
      });
    return () => {
      ignore = true;
    };
  }, [isStudent]);

  if (!isStudent || streakDays === null) return null;

  return (
    <div
      style={{
        display: 'flex',
        alignItems: 'center',
        gap: 14,
        flexWrap: 'wrap',
        marginBottom: 20,
        padding: '14px 20px',
        backgroundColor: token.colorBgContainer,
        border: `1px solid ${token.colorBorder}`,
        borderRadius: 8,
        boxShadow: '1px 1px 0px 0px var(--c-shadow)',
      }}
    >
      <IconTile tone="warning" icon={<FlameFilledIcon />} size={44} />
      <div style={{ flex: 1, minWidth: 0 }}>
        <Text type="secondary" style={{ display: 'block', fontSize: 12, fontWeight: 600, textTransform: 'uppercase', letterSpacing: 0.5 }}>
          {t('metricCards.streak')}
        </Text>
        <Text strong style={{ fontSize: 20 }}>
          {streakDays} <span style={{ fontSize: 13, fontWeight: 500 }}>{t('metricCards.streakUnit', { count: streakDays })}</span>
        </Text>
        <Text type="secondary" style={{ display: 'block', fontSize: 13 }}>
          {streakDays > 0 ? t('metricCards.streakKeepGoing') : t('metricCards.streakStartToday')}
        </Text>
      </div>
      <Link to="/my-courses" style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontWeight: 600, color: token.colorText }}>
        {t('streakBanner.continue')} <ArrowRightIcon />
      </Link>
    </div>
  );
};

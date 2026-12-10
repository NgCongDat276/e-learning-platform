import React from 'react';
import { useTranslation } from 'react-i18next';
import { CountUp } from '../../../components/CountUp';
import type { PublicMetrics } from '../../../types/course.types';
import { HOME_ART } from '../homeArt';

interface MetricsRibbonProps {
  metrics?: PublicMetrics | null;
}

export const MetricsRibbon: React.FC<MetricsRibbonProps> = ({ metrics }) => {
  const { t } = useTranslation('home');

  const items: { value: number | undefined; label: string; art: string }[] = [
    { value: metrics?.publishedCourses, label: t('metrics.publishedCourses'), art: HOME_ART.metrics.courses },
    { value: metrics?.totalLessons, label: t('metrics.lessons'), art: HOME_ART.metrics.lessons },
    { value: metrics?.totalUsers, label: t('metrics.registeredUsers'), art: HOME_ART.metrics.users },
    { value: metrics?.approvedLecturers, label: t('metrics.approvedInstructors'), art: HOME_ART.metrics.lecturers },
  ];

  return (
    <section style={{ maxWidth: 1200, margin: '0 auto 64px', padding: '0 24px' }}>
      <div className="metrics-strip">
        <h2 className="metrics-strip-title">{t('metrics.title')}</h2>
        {items.map((item) => (
          <div key={item.label} className="metrics-strip-item">
            <img src={item.art} alt="" width={64} height={64} />
            <div>
              <div className="metrics-strip-value">{item.value === undefined ? '–' : <CountUp value={item.value} />}</div>
              <div className="metrics-strip-label">{item.label}</div>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
};

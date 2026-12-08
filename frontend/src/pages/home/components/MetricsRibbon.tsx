import React from 'react';
import { useTranslation } from 'react-i18next';
import { CountUp } from '../../../components/CountUp';
import { IconTile } from '../../../components/IconTile';
import type { IconTileTone } from '../../../components/IconTile';
import { BookOpenIcon, CirclePlayIcon, GraduationCapIcon, UsersIcon } from '../../../components/icons';
import type { PublicMetrics } from '../../../types/course.types';
import { HOME_ART } from '../homeArt';

interface MetricsRibbonProps {
  metrics?: PublicMetrics | null;
}

export const MetricsRibbon: React.FC<MetricsRibbonProps> = ({ metrics }) => {
  const { t } = useTranslation('home');

  const items: { value: number | undefined; label: string; art: string | null; icon: React.ReactNode; tone: IconTileTone }[] = [
    { value: metrics?.publishedCourses, label: t('metrics.publishedCourses'), art: HOME_ART.metrics.courses, icon: <BookOpenIcon />, tone: 'lime' },
    { value: metrics?.totalLessons, label: t('metrics.lessons'), art: HOME_ART.metrics.lessons, icon: <CirclePlayIcon />, tone: 'info' },
    { value: metrics?.totalUsers, label: t('metrics.registeredUsers'), art: HOME_ART.metrics.users, icon: <UsersIcon />, tone: 'purple' },
    { value: metrics?.approvedLecturers, label: t('metrics.approvedInstructors'), art: HOME_ART.metrics.lecturers, icon: <GraduationCapIcon />, tone: 'warning' },
  ];

  return (
    <section style={{ maxWidth: 1200, margin: '0 auto 64px', padding: '0 24px' }}>
      <div className="metrics-strip">
        <h2 className="metrics-strip-title">{t('metrics.title')}</h2>
        {items.map((item) => (
          <div key={item.label} className="metrics-strip-item">
            {item.art ? (
              <img src={item.art} alt="" width={64} height={64} />
            ) : (
              <IconTile tone={item.tone} icon={item.icon} size={52} />
            )}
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

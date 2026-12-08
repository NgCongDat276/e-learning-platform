import React from 'react';
import { Sk } from './Sk';

/** Placeholder with the same layout as a course card: cover, title, text, instructor, price and button. */
export const CourseCardSkeleton: React.FC = () => (
  <div className="sk-card">
    <Sk height={160} radius={0} style={{ borderBottom: '1px solid var(--c-border)' }} />
    <div className="sk-card-body">
      <Sk width="78%" height={20} />
      <div className="sk-stack" style={{ marginTop: 12 }}>
        <Sk height={12} />
        <Sk width="64%" height={12} />
      </div>
      <div className="sk-row" style={{ marginTop: 18 }}>
        <Sk width={28} height={28} radius="50%" />
        <div className="sk-stack" style={{ flex: 1 }}>
          <Sk width="42%" height={11} />
          <Sk width="30%" height={10} />
        </div>
      </div>
      <div className="sk-card-footer">
        <div className="sk-stack" style={{ flex: 1 }}>
          <Sk width={92} height={18} />
          <Sk width={120} height={10} />
        </div>
        <Sk width={104} height={32} radius={8} />
      </div>
    </div>
  </div>
);

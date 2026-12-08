import React from 'react';
import { Sk } from './Sk';

/** Placeholder for the full-screen classroom: top bar, lesson area and the chapter list. */
export const LearningPageSkeleton: React.FC = () => (
  <div style={{ minHeight: '100vh', backgroundColor: 'var(--c-layout)', display: 'flex', flexDirection: 'column' }}>
    <div
      className="sk-row"
      style={{
        height: 64,
        padding: '0 24px',
        gap: 16,
        backgroundColor: 'var(--c-surface)',
        borderBottom: '1px solid var(--c-border)',
      }}
    >
      <Sk width={40} height={40} radius={10} />
      <div className="sk-stack" style={{ flex: 1 }}>
        <Sk width={120} height={10} />
        <Sk width={260} height={15} />
      </div>
      <div className="sk-stack" style={{ alignItems: 'flex-end', width: 180 }}>
        <Sk width={110} height={12} />
        <Sk width={160} height={6} radius={9999} />
      </div>
    </div>

    <div className="sk-learning-body">
      <div className="sk-learning-main">
        <div className="sk-row" style={{ gap: 12, marginBottom: 14 }}>
          <Sk width={92} height={24} radius={9999} />
          <Sk width={180} height={12} />
        </div>
        <Sk width="54%" height={32} />
        <Sk height={1} radius={0} style={{ margin: '22px 0' }} />
        <div className="sk-panel" style={{ minHeight: 360 }}>
          <Sk width={160} height={20} style={{ marginBottom: 22 }} />
          <div className="sk-stack" style={{ gap: 12 }}>
            {[100, 96, 100, 88, 100, 72].map((w, i) => (
              <Sk key={i} width={`${w}%`} height={13} />
            ))}
          </div>
        </div>
      </div>

      <aside className="sk-learning-side">
        <Sk width={140} height={20} />
        <Sk width={110} height={11} style={{ marginTop: 8 }} />
        <div className="sk-stack" style={{ marginTop: 24, gap: 18 }}>
          {[0, 1, 2].map((c) => (
            <div key={c} className="sk-stack" style={{ gap: 10 }}>
              <Sk width="70%" height={15} />
              {[0, 1, 2, 3].map((l) => (
                <div key={l} className="sk-lesson" style={{ border: 0, padding: '6px 0' }}>
                  <Sk width={16} height={16} radius="50%" />
                  <Sk width={`${72 - l * 8}%`} height={12} />
                </div>
              ))}
            </div>
          ))}
        </div>
      </aside>
    </div>
  </div>
);

import React from 'react';
import { Col, Row } from 'antd';
import { Sk } from './Sk';

/** Placeholder with the layout of the course detail page: breadcrumb, header, syllabus and the price card. */
export const CourseDetailSkeleton: React.FC = () => (
  <div style={{ paddingBottom: 48 }}>
    <div className="sk-row" style={{ margin: '4px 0 20px' }}>
      <Sk width={64} height={12} />
      <Sk width={56} height={12} />
      <Sk width={120} height={12} />
    </div>

    <div className="sk-panel" style={{ marginBottom: 32 }}>
      <div className="sk-stack" style={{ gap: 14 }}>
        <Sk width={72} height={22} radius={9999} />
        <Sk width="46%" height={34} />
        <Sk width="62%" height={14} />
        <div className="sk-row" style={{ marginTop: 6, flexWrap: 'wrap', gap: 20 }}>
          <div className="sk-row">
            <Sk width={40} height={40} radius="50%" />
            <div className="sk-stack">
              <Sk width={120} height={12} />
              <Sk width={84} height={10} />
            </div>
          </div>
          {[88, 96, 110, 90].map((w) => (
            <Sk key={w} width={w} height={14} />
          ))}
        </div>
      </div>
    </div>

    <Row gutter={[32, 32]}>
      <Col xs={24} lg={16}>
        <div className="sk-panel">
          <div className="sk-row" style={{ justifyContent: 'space-between', marginBottom: 20 }}>
            <Sk width={180} height={22} />
            <Sk width={110} height={12} />
          </div>
          <div className="sk-stack" style={{ gap: 14 }}>
            {[0, 1, 2].map((chapter) => (
              <div key={chapter} className="sk-chapter">
                <div className="sk-row" style={{ justifyContent: 'space-between' }}>
                  <Sk width="52%" height={16} />
                  <Sk width={64} height={12} />
                </div>
                {chapter === 0 && (
                  <div className="sk-stack" style={{ marginTop: 14, gap: 10 }}>
                    {[0, 1, 2, 3].map((l) => (
                      <div key={l} className="sk-lesson">
                        <Sk width={16} height={16} radius="50%" />
                        <Sk width={`${58 - l * 6}%`} height={13} />
                        <Sk width={44} height={11} style={{ marginLeft: 'auto' }} />
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      </Col>
      <Col xs={24} lg={8}>
        <div className="sk-card">
          <Sk height={180} radius={0} style={{ borderBottom: '1px solid var(--c-border)' }} />
          <div className="sk-card-body" style={{ padding: 24 }}>
            <Sk width={120} height={30} />
            <Sk width="60%" height={11} style={{ marginTop: 10 }} />
            <Sk height={46} radius={10} style={{ marginTop: 22 }} />
            <div className="sk-stack" style={{ marginTop: 24, gap: 12 }}>
              {[0, 1, 2, 3].map((i) => (
                <div key={i} className="sk-row">
                  <Sk width={16} height={16} radius="50%" />
                  <Sk width={`${70 - i * 8}%`} height={12} />
                </div>
              ))}
            </div>
          </div>
        </div>
      </Col>
    </Row>
  </div>
);

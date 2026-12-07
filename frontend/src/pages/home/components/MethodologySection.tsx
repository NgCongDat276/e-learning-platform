import React from 'react';
import { Row, Col, Typography, Tag, theme } from 'antd';
import { useTranslation } from 'react-i18next';
import { IconTile } from '../../../components/IconTile';
import { BadgeCheckIcon, ClipboardCheckIcon, LayersIcon } from '../../../components/icons';

const { Title, Paragraph, Text } = Typography;

export const MethodologySection: React.FC = () => {
  const { token } = theme.useToken();
  const { t } = useTranslation('home');

  return (
    <section
      id="methodology"
      style={{
        backgroundColor: token.colorBgContainer,
        borderTop: `1px solid ${token.colorBorder}`,
        borderBottom: `1px solid ${token.colorBorder}`,
        padding: '80px 24px',
      }}
    >
      <div style={{ maxWidth: 1200, margin: '0 auto' }}>
        <div style={{ textAlign: 'center', maxWidth: 720, margin: '0 auto 56px' }}>
          <Tag
            style={{
              borderRadius: 9999,
              fontWeight: 600,
              fontSize: 11,
              textTransform: 'uppercase',
              backgroundColor: 'var(--c-success-bg)',
              borderColor: 'var(--c-success-border)',
              color: 'var(--c-text)',
              marginBottom: 8,
            }}
          >
            {t('methodology.kicker')}
          </Tag>
          <Title level={2} style={{ fontSize: 36, letterSpacing: -1, margin: '6px 0 12px 0' }}>
            {t('methodology.title')}
          </Title>
          <Text type="secondary" style={{ fontSize: 16 }}>
            {t('methodology.subtitle')}
          </Text>
        </div>

        <Row gutter={[32, 32]}>
          <Col xs={24} md={8}>
            <div
              style={{
                padding: '32px 28px',
                backgroundColor: token.colorBgLayout,
                border: `1px solid ${token.colorBorder}`,
                borderRadius: token.borderRadiusLG,
                height: '100%',
                position: 'relative',
              }}
            >
              <div
                style={{
                  fontSize: 48,
                  fontWeight: 800,
                  color: token.colorTextSecondary,
                  lineHeight: 1,
                  marginBottom: 16,
                  fontFamily: 'var(--font-fraunces)',
                  fontStyle: 'italic',
                }}
              >
                01
              </div>
              <div style={{ position: 'absolute', top: 28, right: 28 }}>
                <IconTile tone="neutral" icon={<LayersIcon />} />
              </div>
              <Title level={4} style={{ fontSize: 20, marginBottom: 12, letterSpacing: -0.4 }}>
                {t('methodology.items.verticalSlice.title')}
              </Title>
              <Paragraph type="secondary" style={{ fontSize: 14, lineHeight: 1.6, margin: 0 }}>
                {t('methodology.items.verticalSlice.description')}
              </Paragraph>
            </div>
          </Col>

          <Col xs={24} md={8}>
            <div
              style={{
                padding: '32px 28px',
                backgroundColor: token.colorBgLayout,
                border: `1px solid ${token.colorBorder}`,
                borderRadius: token.borderRadiusLG,
                height: '100%',
                position: 'relative',
              }}
            >
              <div
                style={{
                  fontSize: 48,
                  fontWeight: 800,
                  color: token.colorPrimary,
                  lineHeight: 1,
                  marginBottom: 16,
                  fontFamily: 'var(--font-fraunces)',
                  fontStyle: 'italic',
                }}
              >
                02
              </div>
              <div style={{ position: 'absolute', top: 28, right: 28 }}>
                <IconTile tone="lime" icon={<ClipboardCheckIcon />} />
              </div>
              <Title level={4} style={{ fontSize: 20, marginBottom: 12, letterSpacing: -0.4 }}>
                {t('methodology.items.diagnosticQuizzes.title')}
              </Title>
              <Paragraph type="secondary" style={{ fontSize: 14, lineHeight: 1.6, margin: 0 }}>
                {t('methodology.items.diagnosticQuizzes.description')}
              </Paragraph>
            </div>
          </Col>

          <Col xs={24} md={8}>
            <div
              style={{
                padding: '32px 28px',
                backgroundColor: token.colorBgLayout,
                border: `1px solid ${token.colorBorder}`,
                borderRadius: token.borderRadiusLG,
                height: '100%',
                position: 'relative',
              }}
            >
              <div
                style={{
                  fontSize: 48,
                  fontWeight: 800,
                  color: token.colorTextSecondary,
                  lineHeight: 1,
                  marginBottom: 16,
                  fontFamily: 'var(--font-fraunces)',
                  fontStyle: 'italic',
                }}
              >
                03
              </div>
              <div style={{ position: 'absolute', top: 28, right: 28 }}>
                <IconTile tone="info" icon={<BadgeCheckIcon />} />
              </div>
              <Title level={4} style={{ fontSize: 20, marginBottom: 12, letterSpacing: -0.4 }}>
                {t('methodology.items.vettedEducators.title')}
              </Title>
              <Paragraph type="secondary" style={{ fontSize: 14, lineHeight: 1.6, margin: 0 }}>
                {t('methodology.items.vettedEducators.description')}
              </Paragraph>
            </div>
          </Col>
        </Row>
      </div>
    </section>
  );
};

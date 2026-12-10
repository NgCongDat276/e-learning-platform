import React from 'react';
import { Link } from 'react-router-dom';
import { Row, Col, Typography, Tag, Button, theme } from 'antd';
import { ClipboardListIcon } from "../../../components/icons";
import { useTranslation } from 'react-i18next';
import { useAuth } from '../../../context/useAuth';

const { Title, Paragraph, Text } = Typography;

export const TeachWithUsSection: React.FC = () => {
  const { token } = theme.useToken();
  const { t } = useTranslation('home');
  const { isAuthenticated } = useAuth();

  return (
    <section id="teach-with-us" style={{ maxWidth: 1200, margin: '0 auto 80px', padding: '0 24px' }}>
      <div
        style={{
          backgroundColor: 'var(--c-ink-fixed)',
          color: '#fcfff7',
          borderRadius: token.borderRadiusLG,
          padding: '56px 48px',
          border: '2px solid var(--c-ink-fixed)',
          boxShadow: '4px 4px 0 0 #a3e635',
        }}
      >
        <Row gutter={[48, 36]} align="middle">
          <Col xs={24} lg={14}>
            <Tag
              style={{
                borderRadius: 9999,
                fontWeight: 700,
                fontSize: 12,
                backgroundColor: token.colorPrimary,
                color: 'var(--c-ink-fixed)',
                border: 'none',
                marginBottom: 16,
                textTransform: 'uppercase',
              }}
            >
              {t('teach.kicker')}
            </Tag>
            <Title
              level={2}
              style={{
                color: '#fcfff7',
                fontSize: 'clamp(28px, 4vw, 40px)',
                letterSpacing: -1,
                margin: '0 0 16px 0',
              }}
            >
              {t('teach.title')}{' '}
              <span className="font-editorial" style={{ fontStyle: 'italic', color: token.colorPrimary }}>
                {t('teach.titleAccent')}
              </span>
            </Title>
            <Paragraph style={{ color: '#d4d4d4', fontSize: 16, lineHeight: 1.6, marginBottom: 28 }}>
              {t('teach.description')}
            </Paragraph>

            <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap' }}>
              <Link
                to={isAuthenticated ? '/profile' : '/register'}
                style={{ display: 'inline-block', maxWidth: '100%' }}
              >
                <Button
                  type="primary"
                  size="large"
                  icon={<ClipboardListIcon />}
                  style={{
                    height: 'auto',
                    minHeight: 46,
                    maxWidth: '100%',
                    whiteSpace: 'normal',
                    padding: '8px 28px',
                    fontWeight: 600,
                    backgroundColor: token.colorPrimary,
                    borderColor: token.colorPrimary,
                    color: 'var(--c-ink-fixed)',
                    boxShadow: '2px 2px 0 0 #ffffff',
                  }}
                >
                  {t('teach.apply')}
                </Button>
              </Link>
              <a href="#faq">
                <Button
                  size="large"
                  style={{
                    height: 46,
                    padding: '0 24px',
                    backgroundColor: 'transparent',
                    borderColor: '#737373',
                    color: '#ffffff',
                    fontWeight: 500,
                  }}
                >
                  {t('teach.guidelines')}
                </Button>
              </a>
            </div>
          </Col>

          <Col xs={24} lg={10}>
            <div
              style={{
                backgroundColor: '#303030',
                borderRadius: token.borderRadiusLG,
                padding: '28px',
                border: '1px solid #404040',
              }}
            >
              <Title level={4} style={{ color: '#ffffff', fontSize: 16, marginBottom: 20 }}>
                {t('teach.steps.heading')}
              </Title>

              <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
                <div style={{ display: 'flex', gap: 14 }}>
                  <div
                    style={{
                      width: 28,
                      height: 28,
                      borderRadius: '50%',
                      backgroundColor: token.colorPrimary,
                      color: 'var(--c-ink-fixed)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      fontWeight: 700,
                      fontSize: 13,
                      flexShrink: 0,
                    }}
                  >
                    1
                  </div>
                  <div>
                    <Text strong style={{ color: '#ffffff', fontSize: 14, display: 'block' }}>
                      {t('teach.steps.1.title')}
                    </Text>
                    <Text style={{ color: '#a3a3a3', fontSize: 13 }}>
                      {t('teach.steps.1.description')}
                    </Text>
                  </div>
                </div>

                <div style={{ display: 'flex', gap: 14 }}>
                  <div
                    style={{
                      width: 28,
                      height: 28,
                      borderRadius: '50%',
                      backgroundColor: token.colorPrimary,
                      color: 'var(--c-ink-fixed)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      fontWeight: 700,
                      fontSize: 13,
                      flexShrink: 0,
                    }}
                  >
                    2
                  </div>
                  <div>
                    <Text strong style={{ color: '#ffffff', fontSize: 14, display: 'block' }}>
                      {t('teach.steps.2.title')}
                    </Text>
                    <Text style={{ color: '#a3a3a3', fontSize: 13 }}>
                      {t('teach.steps.2.description')}
                    </Text>
                  </div>
                </div>

                <div style={{ display: 'flex', gap: 14 }}>
                  <div
                    style={{
                      width: 28,
                      height: 28,
                      borderRadius: '50%',
                      backgroundColor: token.colorPrimary,
                      color: 'var(--c-ink-fixed)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      fontWeight: 700,
                      fontSize: 13,
                      flexShrink: 0,
                    }}
                  >
                    3
                  </div>
                  <div>
                    <Text strong style={{ color: '#ffffff', fontSize: 14, display: 'block' }}>
                      {t('teach.steps.3.title')}
                    </Text>
                    <Text style={{ color: '#a3a3a3', fontSize: 13 }}>
                      {t('teach.steps.3.description')}
                    </Text>
                  </div>
                </div>
              </div>
            </div>
          </Col>
        </Row>
      </div>
    </section>
  );
};

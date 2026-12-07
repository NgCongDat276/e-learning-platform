import React from 'react';
import { Link } from 'react-router-dom';
import { Row, Col, Typography, Space, theme } from 'antd';
import { BookIcon } from "../../../components/icons";
import { useTranslation } from 'react-i18next';

const { Text, Paragraph } = Typography;

export const HomeFooter: React.FC = () => {
  const { token } = theme.useToken();
  const { t } = useTranslation('home');

  return (
    <footer
      style={{
        borderTop: `1px solid ${token.colorBorder}`,
        backgroundColor: token.colorBgContainer,
        padding: '64px 24px 36px 24px',
      }}
    >
      <div style={{ maxWidth: 1200, margin: '0 auto' }}>
        <Row gutter={[48, 36]}>
          <Col xs={24} md={8}>
            <div style={{ display: 'inline-flex', alignItems: 'center', gap: 8, marginBottom: 16 }}>
              <div
                style={{
                  width: 28,
                  height: 28,
                  backgroundColor: 'var(--c-ink-fixed)',
                  borderRadius: token.borderRadius,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <BookIcon style={{ color: token.colorPrimary, fontSize: 15 }} />
              </div>
              <Text strong style={{ fontSize: 18, letterSpacing: -0.5 }}>
                EDUTECH LMS
              </Text>
            </div>
            <Paragraph type="secondary" style={{ fontSize: 13, lineHeight: 1.6, maxWidth: 320 }}>
              {t('footer.tagline')}
            </Paragraph>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <span
                style={{
                  width: 8,
                  height: 8,
                  borderRadius: '50%',
                  backgroundColor: token.colorSuccess,
                  display: 'inline-block',
                }}
              />
              <Text type="secondary" style={{ fontSize: 12 }}>
                {t('footer.status')}
              </Text>
            </div>
          </Col>

          <Col xs={12} sm={8} md={5}>
            <Text
              strong
              style={{
                display: 'block',
                fontSize: 14,
                marginBottom: 14,
                textTransform: 'uppercase',
                letterSpacing: 0.5,
              }}
            >
              {t('footer.curricula.heading')}
            </Text>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8, fontSize: 13 }}>
              <a href="#curricula" style={{ color: token.colorTextSecondary, textDecoration: 'none', display: 'inline-block', padding: '2px 0' }}>
                {t('footer.curricula.webArchitecture')}
              </a>
              <a href="#curricula" style={{ color: token.colorTextSecondary, textDecoration: 'none', display: 'inline-block', padding: '2px 0' }}>
                {t('footer.curricula.cloud')}
              </a>
              <a href="#curricula" style={{ color: token.colorTextSecondary, textDecoration: 'none', display: 'inline-block', padding: '2px 0' }}>
                {t('footer.curricula.algorithms')}
              </a>
              <a href="#curricula" style={{ color: token.colorTextSecondary, textDecoration: 'none', display: 'inline-block', padding: '2px 0' }}>
                {t('footer.curricula.security')}
              </a>
            </div>
          </Col>

          <Col xs={12} sm={8} md={5}>
            <Text
              strong
              style={{
                display: 'block',
                fontSize: 14,
                marginBottom: 14,
                textTransform: 'uppercase',
                letterSpacing: 0.5,
              }}
            >
              {t('footer.platform.heading')}
            </Text>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8, fontSize: 13 }}>
              <a href="#methodology" style={{ color: token.colorTextSecondary, textDecoration: 'none', display: 'inline-block', padding: '2px 0' }}>
                {t('footer.platform.methodology')}
              </a>
              <a href="#interactive-demo" style={{ color: token.colorTextSecondary, textDecoration: 'none', display: 'inline-block', padding: '2px 0' }}>
                {t('footer.platform.simulator')}
              </a>
              <a href="#faq" style={{ color: token.colorTextSecondary, textDecoration: 'none', display: 'inline-block', padding: '2px 0' }}>
                {t('footer.platform.faq')}
              </a>
              <Link to="/profile" style={{ color: token.colorTextSecondary, textDecoration: 'none', display: 'inline-block', padding: '2px 0' }}>
                {t('footer.platform.accountSettings')}
              </Link>
            </div>
          </Col>

          <Col xs={24} sm={8} md={6}>
            <Text
              strong
              style={{
                display: 'block',
                fontSize: 14,
                marginBottom: 14,
                textTransform: 'uppercase',
                letterSpacing: 0.5,
              }}
            >
              {t('footer.instructors.heading')}
            </Text>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8, fontSize: 13 }}>
              <a href="#teach-with-us" style={{ color: token.colorTextSecondary, textDecoration: 'none', display: 'inline-block', padding: '2px 0' }}>
                {t('footer.instructors.apply')}
              </a>
              <a href="#teach-with-us" style={{ color: token.colorTextSecondary, textDecoration: 'none', display: 'inline-block', padding: '2px 0' }}>
                {t('footer.instructors.standards')}
              </a>
              <Link to="/teacher/courses" style={{ color: token.colorTextSecondary, textDecoration: 'none', display: 'inline-block', padding: '2px 0' }}>
                {t('footer.instructors.studio')}
              </Link>
              <Link to="/admin/users" style={{ color: token.colorTextSecondary, textDecoration: 'none', display: 'inline-block', padding: '2px 0' }}>
                {t('footer.instructors.governance')}
              </Link>
            </div>
          </Col>
        </Row>

        <div
          style={{
            marginTop: 48,
            paddingTop: 24,
            borderTop: `1px solid ${token.colorBorder}`,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: 12,
          }}
        >
          <Text type="secondary" style={{ fontSize: 13 }}>
            {t('footer.copyright')}
          </Text>
          <Space size="middle" style={{ fontSize: 12 }}>
            <span style={{ color: token.colorTextSecondary }}>{t('footer.language')}</span>
            <span style={{ color: token.colorTextSecondary }}>{t('footer.privacy')}</span>
            <span style={{ color: token.colorTextSecondary }}>{t('footer.terms')}</span>
          </Space>
        </div>
      </div>
    </footer>
  );
};

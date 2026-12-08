import React from 'react';
import { Link } from 'react-router-dom';
import { Row, Col, Typography, theme } from 'antd';
import { BookIcon } from "../../../components/icons";
import { useTranslation } from 'react-i18next';

const { Text, Paragraph } = Typography;

const LEVELS = ['beginner', 'intermediate', 'advanced'] as const;

export const HomeFooter: React.FC = () => {
  const { token } = theme.useToken();
  const { t } = useTranslation('home');

  const heading: React.CSSProperties = {
    display: 'block',
    fontSize: 14,
    marginBottom: 14,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  };

  return (
    <footer
      style={{
        borderTop: `1px solid ${token.colorBorder}`,
        backgroundColor: token.colorBgContainer,
        padding: '56px 24px 32px 24px',
      }}
    >
      <div style={{ maxWidth: 1200, margin: '0 auto' }}>
        <Row gutter={[48, 36]}>
          <Col xs={24} md={9}>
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
            <Paragraph type="secondary" style={{ fontSize: 13, lineHeight: 1.6, maxWidth: 320, margin: 0 }}>
              {t('footer.tagline')}
            </Paragraph>
          </Col>

          <Col xs={12} md={5}>
            <Text strong style={heading}>
              {t('footer.courses.heading')}
            </Text>
            <nav className="footer-links">
              {LEVELS.map((level) => (
                <Link key={level} to={`/courses?level=${level}`}>
                  {t(`common:level.${level}`)}
                </Link>
              ))}
              <Link to="/courses">{t('footer.courses.all')}</Link>
            </nav>
          </Col>

          <Col xs={12} md={5}>
            <Text strong style={heading}>
              {t('footer.support.heading')}
            </Text>
            <nav className="footer-links">
              <Link to="/faq">{t('footer.support.faq')}</Link>
              <Link to="/login">{t('footer.support.signIn')}</Link>
              <Link to="/register">{t('footer.support.signUp')}</Link>
            </nav>
          </Col>

          <Col xs={24} md={5}>
            <Text strong style={heading}>
              {t('footer.instructors.heading')}
            </Text>
            <nav className="footer-links">
              <a href="#teach-with-us">{t('footer.instructors.apply')}</a>
            </nav>
          </Col>
        </Row>

        <div
          style={{
            marginTop: 40,
            paddingTop: 20,
            borderTop: `1px solid ${token.colorBorder}`,
          }}
        >
          <Text type="secondary" style={{ fontSize: 13, display: 'block' }}>
            {t('footer.thesis')}
          </Text>
          <Text type="secondary" style={{ fontSize: 13, display: 'block', marginTop: 4 }}>
            {t('footer.copyright')}
          </Text>
        </div>
      </div>
    </footer>
  );
};

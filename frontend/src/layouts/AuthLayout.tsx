import React from 'react';
import { Link, Outlet } from 'react-router-dom';
import { SkipLink } from '../components/SkipLink';
import { Typography, Space, theme, Row, Col } from 'antd';
import { ArrowLeftIcon, BookIcon } from "../components/icons";
import { LanguageSwitcher } from '../components/LanguageSwitcher';
import { ThemeToggle } from '../components/ThemeToggle';
import { useTranslation } from 'react-i18next';

const { Text } = Typography;

export const AuthLayout: React.FC = () => {
  const { token } = theme.useToken();
  const { t } = useTranslation('layout');

  return (
    <div
      className="paper-bg"
      style={{
        minHeight: '100vh',
        backgroundColor: token.colorBgLayout, // #fcfff7 Cream
        display: 'flex',
        flexDirection: 'column',
      }}
    >
      <SkipLink />
      {/* Top Header Bar */}
      <header
        style={{
          borderBottom: `1px solid ${token.colorBorder}`,
          backgroundColor: token.colorBgContainer, // #ffffff
          padding: '16px 32px',
          gap: 12,
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          position: 'sticky',
          top: 0,
          zIndex: 10,
        }}
      >
        <Link to="/" style={{ textDecoration: 'none', display: 'flex', alignItems: 'center' }}>
          <Space size="small" align="center">
            <BookIcon style={{ fontSize: 22, color: token.colorText }} />
            <Text strong style={{ fontSize: 17, letterSpacing: -0.5, color: token.colorText, whiteSpace: 'nowrap' }}>
              EDUTECH{' '}
              <span
                style={{
                  color: token.colorPrimary,
                  background: 'var(--c-ink-fixed)',
                  padding: '2px 6px',
                  borderRadius: 4,
                  fontSize: 13,
                  fontWeight: 700,
                }}
              >
                LMS
              </span>
            </Text>
          </Space>
        </Link>

        <Space size="middle" align="center">
          <LanguageSwitcher />
          <ThemeToggle />
          <Link
            to="/"
            aria-label={t('authLayout.backToHome')}
            style={{
              color: token.colorTextSecondary,
              fontSize: 14,
              display: 'inline-flex',
              alignItems: 'center',
              gap: 6,
              textDecoration: 'none',
              whiteSpace: 'nowrap',
            }}
          >
            <ArrowLeftIcon /> <span className="hide-on-narrow">{t('authLayout.backToHome')}</span>
          </Link>
        </Space>
      </header>

      {/* Main Body: Editorial Split-Screen Layout */}
      <div
        style={{
          flex: 1,
          maxWidth: 1280,
          width: '100%',
          margin: '0 auto',
          padding: '32px 24px',
          display: 'flex',
          alignItems: 'center',
        }}
      >
        <Row gutter={[48, 32]} align="middle" style={{ width: '100%' }} justify={'center'}>
          {/* Left Column: Editorial Showcase (Visible on Large Screens) */}
        

          {/* Right Column: Dynamic Auth Form Container */}
          <Col xs={24} lg={13} xl={14}>
            <main
              id="main-content"
              style={{
                display: 'flex',
                justifyContent: 'center',
                padding: '12px 0',
              }}
            >
              <Outlet />
            </main>
          </Col>
        </Row>
      </div>

      {/* Footer */}
      <footer
        style={{
          borderTop: `1px solid ${token.colorBorder}`,
          padding: '20px 24px',
          textAlign: 'center',
          backgroundColor: token.colorBgContainer,
        }}
      >
        <Text style={{ fontSize: 13, color: token.colorTextSecondary, display: 'block' }}>
          {t('footer.thesis')}
        </Text>
        <Text style={{ fontSize: 13, color: token.colorTextSecondary, display: 'block', marginTop: 4 }}>
          {t('footer.copyright')}
        </Text>
      </footer>
    </div>
  );
};

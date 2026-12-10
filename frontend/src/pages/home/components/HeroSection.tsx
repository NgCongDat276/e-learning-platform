import React from 'react';
import { Button, Typography } from 'antd';
import { Link } from 'react-router-dom';
import { Trans, useTranslation } from 'react-i18next';
import { ArrowRightIcon, CheckIcon, ClipboardCheckIcon, ShieldCheckIcon } from '../../../components/icons';
import { useAuth } from '../../../context/useAuth';
import { HeroQuizCard, HERO_QUIZ_ID } from './HeroQuizCard';

const { Title, Paragraph } = Typography;

const highlight = { hl: <mark className="hl" /> };

interface HeroSectionProps {
  onlineUsers: number;
}

export const HeroSection: React.FC<HeroSectionProps> = ({ onlineUsers }) => {
  const { t } = useTranslation('home');
  const { isAuthenticated } = useAuth();

  const handleTryNow = () => {
    const card = document.getElementById(HERO_QUIZ_ID);
    card?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    card?.focus({ preventScroll: true });
  };

  return (
    <section className="hero-grid">
      <div>
        <span className="hero-pill">
          <CheckIcon style={{ color: 'var(--c-success-text)' }} />
          <span>
            <Trans i18nKey="hero.kicker" ns="home" components={highlight} />
          </span>
        </span>

        <Title level={1} className="hero-title">
          {t('hero.titleLine1')}
          <br />
          <span className="hl-block">{t('hero.titleLine2')}</span>
        </Title>

        <Paragraph className="hero-subtitle">
          <Trans i18nKey="hero.subtitle" ns="home" components={highlight} />
        </Paragraph>

        <div className="hero-actions">
          <Link to={isAuthenticated ? '/my-courses' : '/register'}>
            <Button type="primary" size="large" className="hero-btn">
              {isAuthenticated ? t('hero.continueLearning') : t('hero.startFree')} <ArrowRightIcon />
            </Button>
          </Link>
          <Button size="large" className="hero-btn hero-btn-outline" icon={<ClipboardCheckIcon />} onClick={handleTryNow}>
            {t('hero.tryNow')}
          </Button>
        </div>

        <p className="hero-vetted">
          <ShieldCheckIcon style={{ color: 'var(--c-info-text)' }} />
          <span>
            <Trans i18nKey="hero.vetted" ns="home" components={{ strong: <strong /> }} />
          </span>
          <span aria-hidden>·</span>
          <a href="#teach-with-us">{t('hero.teach')}</a>
        </p>
      </div>

      <HeroQuizCard onlineUsers={onlineUsers} />
    </section>
  );
};

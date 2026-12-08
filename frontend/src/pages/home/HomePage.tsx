import React, { useState, useEffect } from 'react';
import { HomeHeader } from './components/HomeHeader';
import { HeroSection } from './components/HeroSection';
import { MetricsRibbon } from './components/MetricsRibbon';
import { FeaturedCurricula } from './components/FeaturedCurricula';
import { MethodologySection } from './components/MethodologySection';
import { InteractiveDemoSection } from './components/InteractiveDemoSection';
import { TeachWithUsSection } from './components/TeachWithUsSection';
import { FaqSection } from './components/FaqSection';
import { HomeFooter } from './components/HomeFooter';
import { getCoursesListApi, getPublicMetricsApi } from '../../api/course.api';
import type { Course, PublicMetrics } from '../../types/course.types';
import { SkipLink } from '../../components/SkipLink';
import { Reveal } from '../../components/Reveal';

export const HomePage: React.FC = () => {
  const [backendCourses, setBackendCourses] = useState<Course[]>([]);
  const [loadingCourses, setLoadingCourses] = useState<boolean>(true);
  const [metrics, setMetrics] = useState<PublicMetrics | null>(null);

  useEffect(() => {
    let isMounted = true;
    getCoursesListApi({ limit: 50, status: 'published' })
      .then((res) => {
        if (isMounted && res.success && res.data) {
          const list = Array.isArray(res.data) ? res.data : [];
          setBackendCourses(list);
        }
      })
      .catch(() => {
        // Keep the empty list; FeaturedCurricula shows its empty state
      })
      .finally(() => {
        if (isMounted) setLoadingCourses(false);
      });

    getPublicMetricsApi()
      .then((res) => {
        if (isMounted && res.success && res.data) {
          setMetrics(res.data);
        }
      })
      .catch(() => {
        // Keep placeholders in MetricsRibbon
      });

    return () => {
      isMounted = false;
    };
  }, []);

  return (
    <div
      className="paper-bg"
      style={{
        backgroundColor: 'var(--c-layout)',
        color: 'var(--c-text)',
        minHeight: '100vh',
        width: '100%',
      }}
    >
      <SkipLink />
      <HomeHeader />
      <main id="main-content">
      <div className="page-enter">
        <HeroSection />
      </div>
      <Reveal><MetricsRibbon metrics={metrics} /></Reveal>
      <Reveal><FeaturedCurricula backendCourses={backendCourses} loading={loadingCourses} /></Reveal>
      <Reveal><MethodologySection /></Reveal>
      <Reveal><InteractiveDemoSection /></Reveal>
      <Reveal><TeachWithUsSection /></Reveal>
      <Reveal><FaqSection /></Reveal>
      </main>
      <HomeFooter />
    </div>
  );
};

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
      style={{
        backgroundColor: 'var(--color-cream)',
        color: 'var(--color-ink)',
        minHeight: '100vh',
        width: '100%',
      }}
    >
      <HomeHeader />
      <HeroSection />
      <MetricsRibbon metrics={metrics} />
      <FeaturedCurricula backendCourses={backendCourses} loading={loadingCourses} />
      <MethodologySection />
      <InteractiveDemoSection />
      <TeachWithUsSection />
      <FaqSection />
      <HomeFooter />
    </div>
  );
};

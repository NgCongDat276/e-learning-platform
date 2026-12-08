import React, { useState, useEffect } from 'react';
import { Navigate } from 'react-router-dom';
import { Spin } from 'antd';
import { HomeBackdrop } from './components/HomeBackdrop';
import { HomeHeader } from './components/HomeHeader';
import { HeroSection } from './components/HeroSection';
import { MetricsRibbon } from './components/MetricsRibbon';
import { FeaturedCurricula } from './components/FeaturedCurricula';
import { TeachWithUsSection } from './components/TeachWithUsSection';
import { HomeFooter } from './components/HomeFooter';
import { getCoursesListApi, getPublicMetricsApi } from '../../api/course.api';
import type { Course, PublicMetrics } from '../../types/course.types';
import { SkipLink } from '../../components/SkipLink';
import { Reveal } from '../../components/Reveal';
import { useAuth } from '../../context/useAuth';

export const HomePage: React.FC = () => {
  const { isAuthenticated, isLoading } = useAuth();
  const [backendCourses, setBackendCourses] = useState<Course[]>([]);
  const [loadingCourses, setLoadingCourses] = useState<boolean>(true);
  const [metrics, setMetrics] = useState<PublicMetrics | null>(null);

  useEffect(() => {
    // Signed-in users are redirected below, no need to load the public data
    if (isLoading || isAuthenticated) return;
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

    const loadMetrics = () =>
      getPublicMetricsApi()
        .then((res) => {
          if (isMounted && res.success && res.data) {
            setMetrics(res.data);
          }
        })
        .catch(() => {
          // Keep placeholders in MetricsRibbon
        });
    void loadMetrics();
    // The "learning now" badge is live, so refresh the numbers while the page is open
    const refresh = window.setInterval(() => void loadMetrics(), 30_000);

    return () => {
      isMounted = false;
      window.clearInterval(refresh);
    };
  }, [isLoading, isAuthenticated]);

  if (isLoading) {
    return (
      <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <Spin size="large" />
      </div>
    );
  }

  // The landing page is for guests; signed-in users go straight to the courses
  if (isAuthenticated) return <Navigate to="/courses" replace />;

  return (
    <div
      className="paper-bg"
      style={{
        backgroundColor: 'var(--c-layout)',
        color: 'var(--c-text)',
        minHeight: '100vh',
        width: '100%',
        position: 'relative',
      }}
    >
      <SkipLink />
      <HomeBackdrop />
      <HomeHeader />
      <main id="main-content" className="home-layer">
      <div className="page-enter">
        <HeroSection onlineUsers={metrics?.onlineUsers ?? 0} />
      </div>
      <Reveal><MetricsRibbon metrics={metrics} /></Reveal>
      <Reveal><FeaturedCurricula backendCourses={backendCourses} loading={loadingCourses} /></Reveal>
      <Reveal><TeachWithUsSection /></Reveal>
      </main>
      <div className="home-layer">
        <HomeFooter />
      </div>
    </div>
  );
};

import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Card, Typography, Tag, Button, Row, Col, Avatar, Select, theme } from 'antd';
import { BookIcon, BookOpenIcon, CirclePlayIcon, SearchXIcon, UserIcon } from "../../../components/icons";
import { staggerStyle } from "../../../components/Reveal";
import { useTranslation } from 'react-i18next';
import type { Course } from '../../../types/course.types';
import { getDegreeLabel } from '../../../constants/degree-labels';
import { getNumberLocale } from '../../../i18n';
import { EmptyState } from "../../../components/EmptyState";
import { CourseCardSkeleton } from '../../../components/skeleton/CourseCardSkeleton';
import { SkeletonRegion } from '../../../components/skeleton/SkeletonRegion';

const { Title, Paragraph, Text } = Typography;

// The home page only shows the most popular courses; the rest live in the catalog.
const FEATURED_COUNT = 6;

interface FeaturedCurriculaProps {
  backendCourses?: Course[];
  loading?: boolean;
}

export const FeaturedCurricula: React.FC<FeaturedCurriculaProps> = ({
  backendCourses = [],
  loading = false,
}) => {
  const { token } = theme.useToken();
  const { t } = useTranslation('home');
  const [selectedLevel, setSelectedLevel] = useState<string>('All');
  const [sortBy, setSortBy] = useState<'default' | 'priceAsc' | 'priceDesc'>('default');

  const levels = ['All', 'Beginner', 'Intermediate', 'Advanced'];

  // Prioritize real database courses if available
  const hasRealCourses = backendCourses && backendCourses.length > 0;

  // Most enrolled courses of the chosen level, then ordered by price when asked
  const filteredRealCourses = backendCourses
    .filter((course) => selectedLevel === 'All' || course.level?.toLowerCase() === selectedLevel.toLowerCase())
    .sort((a, b) => (b._count?.enrollments ?? 0) - (a._count?.enrollments ?? 0))
    .slice(0, FEATURED_COUNT)
    .sort((a, b) => {
      if (sortBy === 'default') return 0;
      const diff = (Number(a.price) || 0) - (Number(b.price) || 0);
      return sortBy === 'priceAsc' ? diff : -diff;
    });

  const getLevelLabel = (level: string) =>
    t(`common:level.${level}`, { defaultValue: level });

  const formatPrice = (price: number | string | undefined) => {
    if (price === undefined || price === null || price === 0 || price === '0') {
      return t('featured.free');
    }
    const num = Number(price);
    if (isNaN(num)) return String(price);
    return `${num.toLocaleString(getNumberLocale())} ₫`;
  };

  const getFallbackThumbnail = (index: number) => {
    const fallbacks = [
      'https://images.unsplash.com/photo-1555066931-4365d14bab8c?auto=format&fit=crop&w=800&q=80',
      'https://images.unsplash.com/photo-1516116211227-bbc13c74a367?auto=format&fit=crop&w=800&q=80',
      'https://images.unsplash.com/photo-1451187580459-43490279c0fa?auto=format&fit=crop&w=800&q=80',
      'https://images.unsplash.com/photo-1558494949-ef010cbdcc31?auto=format&fit=crop&w=800&q=80',
      'https://images.unsplash.com/photo-1563986768609-322da13575f3?auto=format&fit=crop&w=800&q=80',
      'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?auto=format&fit=crop&w=800&q=80',
    ];
    return fallbacks[index % fallbacks.length];
  };

  return (
    <section id="curricula" style={{ maxWidth: 1200, margin: '0 auto 80px', padding: '0 24px' }}>
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'flex-end',
          flexWrap: 'wrap',
          gap: 16,
          marginBottom: 28,
        }}
      >
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}>
            <Tag
              style={{
                borderRadius: 9999,
                fontWeight: 600,
                fontSize: 12,
                textTransform: 'uppercase',
                backgroundColor: token.colorBgLayout,
                borderColor: token.colorBorder,
              }}
            >
              {t('featured.kicker')}
            </Tag>
            {hasRealCourses && (
              <Tag
                style={{
                  borderRadius: 9999,
                  fontWeight: 600,
                  fontSize: 12,
                  backgroundColor: 'var(--c-success-bg)',
                  color: 'var(--c-success-text)',
                  borderColor: 'var(--c-success-border)',
                }}
              >
                {t('featured.liveData', { count: backendCourses.length })}
              </Tag>
            )}
          </div>
          <Title level={2} style={{ margin: 0, fontSize: 32, letterSpacing: -0.8 }}>
            {t('featured.title')}
          </Title>
          <Text type="secondary" style={{ fontSize: 15, marginTop: 4, display: 'block' }}>
            {t('featured.subtitle')}
          </Text>
        </div>

        {/* Level Filter Pills */}
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          {levels.map((lvl) => {
            const active = selectedLevel === lvl;
            return (
              <button
                key={lvl}
                onClick={() => setSelectedLevel(lvl)}
                style={{
                  padding: '6px 14px',
                  borderRadius: 9999,
                  border: active ? `1px solid ${token.colorText}` : `1px solid ${token.colorBorder}`,
                  backgroundColor: active ? token.colorPrimary : token.colorBgContainer,
                  color: active ? 'var(--c-ink-fixed)' : token.colorText,
                  fontWeight: active ? 700 : 500,
                  fontSize: 13,
                  cursor: 'pointer',
                  boxShadow: active ? 'var(--shadow-hard)' : 'none',
                  transition: 'all 0.15s ease',
                }}
              >
                {lvl === 'All' ? t('featured.allLevels') : getLevelLabel(lvl.toLowerCase())}
              </button>
            );
          })}
          <Select
            value={sortBy}
            onChange={setSortBy}
            aria-label={t('featured.sort.label')}
            size="middle"
            style={{ minWidth: 168 }}
            options={[
              { value: 'default', label: t('featured.sort.default') },
              { value: 'priceAsc', label: t('featured.sort.priceAsc') },
              { value: 'priceDesc', label: t('featured.sort.priceDesc') },
            ]}
          />
        </div>
      </div>

      {/* Loading Skeleton */}
      {loading ? (
        <SkeletonRegion>
          <Row gutter={[24, 24]}>
            {[1, 2, 3, 4, 5, 6].map((k) => (
              <Col xs={24} md={12} lg={8} key={k}>
                <CourseCardSkeleton />
              </Col>
            ))}
          </Row>
        </SkeletonRegion>
      ) : hasRealCourses ? (
        /* Real Courses from PostgreSQL Database */
        filteredRealCourses.length === 0 ? (
          <EmptyState icon={<SearchXIcon />} description={t('featured.noCoursesForLevel', { level: getLevelLabel(selectedLevel.toLowerCase()) })} style={{ padding: '48px 0' }} />
        ) : (
          <Row gutter={[24, 24]}>
            {filteredRealCourses.map((course, idx) => {
              const levelStr = getLevelLabel(course.level ?? 'beginner').toUpperCase();
              const isAdvanced = course.level === 'advanced';
              const isIntermediate = course.level === 'intermediate';
              const instructorName = course.users?.full_name || t('featured.defaultInstructor');
              const chaptersCount = course._count?.chapters ?? 0;
              const enrollmentsCount = course._count?.enrollments ?? 0;
              const thumbnailSrc = course.thumbnail_url || getFallbackThumbnail(idx);

              return (
                <Col xs={24} md={12} lg={8} key={course.id} className="stagger-item" style={staggerStyle(idx)}>
                  <Card
                    className="course-card"
                    style={{
                      backgroundColor: token.colorBgContainer,
                      borderColor: token.colorBorder,
                      borderRadius: token.borderRadiusLG,
                      height: '100%',
                      display: 'flex',
                      flexDirection: 'column',
                      overflow: 'hidden',
                    }}
                    styles={{
                      body: {
                        padding: '20px 22px',
                        flex: 1,
                        display: 'flex',
                        flexDirection: 'column',
                        justifyContent: 'space-between',
                      },
                    }}
                  >
                    <div>
                      {/* Thumbnail Container */}
                      <div
                        style={{
                          height: 160,
                          width: 'calc(100% + 44px)',
                          margin: '-20px -22px 16px -22px',
                          overflow: 'hidden',
                          position: 'relative',
                          backgroundColor: '#303030',
                        }}
                      >
                        <img
                          src={thumbnailSrc}
                          alt={course.title}
                          style={{
                            width: '100%',
                            height: '100%',
                            objectFit: 'cover',
                            filter: 'brightness(1)',
                            transition: 'transform 0.3s ease',
                          }}
                        />
                        <div
                          style={{
                            position: 'absolute',
                            top: 12,
                            left: 12,
                            display: 'flex',
                            gap: 6,
                          }}
                        >
                          <Tag
                            style={{
                              borderRadius: 9999,
                              fontWeight: 700,
                              fontSize: 12,
                              backgroundColor:
                                isAdvanced ? 'var(--c-danger-bg)' : isIntermediate ? 'var(--c-warning-bg)' : 'var(--c-success-bg)',
                              color:
                                isAdvanced ? 'var(--c-danger-text)' : isIntermediate ? 'var(--c-warning-text)' : 'var(--c-success-text)',
                              border: '1px solid rgba(0,0,0,0.1)',
                            }}
                          >
                            {levelStr}
                          </Tag>
                          {course.status && (
                            <Tag
                              style={{
                                borderRadius: 9999,
                                fontWeight: 600,
                                fontSize: 12,
                                backgroundColor: 'var(--c-surface)',
                                color: 'var(--c-text)',
                                border: '1px solid var(--c-text)',
                              }}
                            >
                              {t(`common:courseStatus.${course.status}`, { defaultValue: course.status }).toUpperCase()}
                            </Tag>
                          )}
                        </div>
                      </div>

                      {/* Course Title & Excerpt */}
                      <Title
                        level={4}
                        style={{ fontSize: 18, lineHeight: 1.35, margin: '0 0 8px 0', letterSpacing: -0.4 }}
                      >
                        <Link to={`/courses/${course.slug}`} className="card-link" style={{ color: 'inherit' }}>
                          {course.title}
                        </Link>
                      </Title>
                      <Paragraph
                        type="secondary"
                        ellipsis={{ rows: 2 }}
                        style={{ fontSize: 13, lineHeight: 1.55, marginBottom: 14 }}
                      >
                        {course.description || t('featured.defaultDescription')}
                      </Paragraph>

                      {/* Instructor Info */}
                      <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 14 }}>
                        <Avatar
                          size={28}
                          src={course.users?.avatar_url || undefined}
                          icon={<UserIcon />}
                          style={{
                            backgroundColor: token.colorPrimary,
                            color: 'var(--c-ink-fixed)',
                            fontWeight: 700,
                          }}
                        >
                          {instructorName.charAt(0)}
                        </Avatar>
                        <div>
                          <Text strong style={{ fontSize: 13, display: 'block', lineHeight: 1.2 }}>
                            {instructorName}
                          </Text>
                          <Text type="secondary" style={{ fontSize: 12 }}>
                            {(course.users?.teacher_profile?.degree &&
                              getDegreeLabel(course.users.teacher_profile.degree)) ||
                              t('featured.verifiedInstructor')}
                          </Text>
                        </div>
                      </div>
                    </div>

                    {/* Footer Strip */}
                    <div
                      style={{
                        borderTop: `1px solid ${token.colorBorder}`,
                        paddingTop: 14,
                        marginTop: 10,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                      }}
                    >
                      <div>
                        <Text strong style={{ fontSize: 18, color: token.colorText, display: 'block' }}>
                          {formatPrice(course.price)}
                        </Text>
                        <Text type="secondary" style={{ fontSize: 12 }}>
                          <BookIcon style={{ marginRight: 4 }} />
                          {t('featured.chapters', { count: chaptersCount })} {enrollmentsCount > 0 ? `· ${t('featured.enrolled', { count: enrollmentsCount })}` : ''}
                        </Text>
                      </div>

                      <Link to={`/courses/${course.slug}`} className="card-link-above">
                        <Button
                          type="primary"
                          size="small"
                          icon={<CirclePlayIcon />}
                          style={{
                            fontWeight: 600,
                            borderRadius: token.borderRadius,
                            boxShadow: 'var(--shadow-hard)',
                          }}
                        >
                          {t('featured.viewSyllabus')}
                        </Button>
                      </Link>
                    </div>
                  </Card>
                </Col>
              );
            })}
          </Row>
        )
      ) : (
        <EmptyState icon={<BookOpenIcon />} description={t('featured.empty')} style={{ padding: '48px 0' }} />
      )}

      {/* Bottom CTA to Full Catalog */}
      <div style={{ marginTop: 40, textAlign: 'center' }}>
        <Link to="/courses" style={{ display: 'inline-block', maxWidth: '100%' }}>
          <Button
            size="large"
            icon={<BookIcon />}
            style={{
              height: 'auto',
              minHeight: 48,
              maxWidth: '100%',
              whiteSpace: 'normal',
              padding: '8px 32px',
              fontWeight: 600,
              fontSize: 15,
              borderRadius: token.borderRadius,
              boxShadow: '1px 1px 0px 0px var(--c-shadow)',
            }}
          >
            {t('featured.browseAll')}
          </Button>
        </Link>
      </div>
    </section>
  );
};

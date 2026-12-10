import React, { useState, useEffect, useCallback } from 'react';
import {
  Table,
  Button,
  Space,
  Typography,
  Card,
  Row,
  Col,
  Input,
  Select,
  Tag,
  Popconfirm,
  Tooltip,
  Image,
  App,
  theme,
} from 'antd';
import type { ColumnsType, TablePaginationConfig } from 'antd/es/table';
import { BanIcon, BookIcon, CircleCheckIcon, ClockIcon, EyeIcon, GlobeIcon, ListIcon, PencilIcon, PlusIcon, RotateCwIcon, SearchIcon, Trash2Icon, UsersIcon } from "../../components/icons";
import { Link } from 'react-router-dom';
import { isAxiosError } from 'axios';
import { Trans, useTranslation } from 'react-i18next';
import { getNumberLocale } from '../../i18n';
import {
  getMyTeachingCoursesApi,
  updateCourseStatusApi,
  deleteCourseApi,
} from '../../api/course.api';
import type {
  Course,
  CourseLevel,
  CourseStatus,
  CoursesListQuery,
} from '../../types/course.types';
import { CourseFormModal } from './components/CourseFormModal';

const { Title, Text, Paragraph } = Typography;
const { Option } = Select;

export const TeacherCoursesPage: React.FC = () => {
  const { t } = useTranslation('teacherCourses');
  const { token } = theme.useToken();
  const { message } = App.useApp();

  // State danh sách khóa học & phân trang
  const [courses, setCourses] = useState<Course[]>([]);
  const [loading, setLoading] = useState<boolean>(false);
  const [pagination, setPagination] = useState<{
    page: number;
    limit: number;
    total: number;
  }>({
    page: 1,
    limit: 10,
    total: 0,
  });

  // State bộ lọc tìm kiếm
  const [searchKeyword, setSearchKeyword] = useState<string>('');
  const [levelFilter, setLevelFilter] = useState<CourseLevel | 'all'>('all');
  const [statusFilter, setStatusFilter] = useState<CourseStatus | 'all'>('all');

  // State điều khiển Modal Tạo/Sửa
  const [modalOpen, setModalOpen] = useState<boolean>(false);
  const [courseToEdit, setCourseToEdit] = useState<Course | null>(null);

  // State xử lý hành động nhanh
  const [actionLoadingId, setActionLoadingId] = useState<string | null>(null);

  // Fetch danh sách khóa học của giảng viên
  const fetchCourses = useCallback(
    async (
      page = pagination.page,
      limit = pagination.limit,
      search = searchKeyword,
      level = levelFilter,
      status = statusFilter
    ) => {
      setLoading(true);
      try {
        const queryParams: CoursesListQuery = {
          page,
          limit,
        };

        if (search.trim()) {
          queryParams.search = search.trim();
        }

        if (level !== 'all') {
          queryParams.level = level;
        }

        if (status !== 'all') {
          queryParams.status = status;
        }

        const res = await getMyTeachingCoursesApi(queryParams);
        if (res.success && res.data) {
          setCourses(res.data);
          if (res.pagination) {
            setPagination({
              page: res.pagination.page,
              limit: res.pagination.limit,
              total: res.pagination.total,
            });
          }
        }
      } catch (error) {
        if (isAxiosError(error) && error.response?.data?.message) {
          message.error(error.response.data.message);
        } else {
          message.error(t('list.fetchFailed'));
        }
      } finally {
        setLoading(false);
      }
    },
    [pagination.page, pagination.limit, searchKeyword, levelFilter, statusFilter, message, t]
  );

  useEffect(() => {
    let ignore = false;
    const load = async () => {
      await Promise.resolve();
      if (!ignore) {
        fetchCourses(1, pagination.limit, searchKeyword, levelFilter, statusFilter);
      }
    };
    void load();
    return () => {
      ignore = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [levelFilter, statusFilter]);

  const handleSearch = () => {
    fetchCourses(1, pagination.limit, searchKeyword, levelFilter, statusFilter);
  };

  const handleResetFilters = () => {
    setSearchKeyword('');
    setLevelFilter('all');
    setStatusFilter('all');
    fetchCourses(1, pagination.limit, '', 'all', 'all');
  };

  const handleTableChange = (newPagination: TablePaginationConfig) => {
    const newPage = newPagination.current || 1;
    const newLimit = newPagination.pageSize || 10;
    fetchCourses(newPage, newLimit, searchKeyword, levelFilter, statusFilter);
  };

  // Mở modal tạo mới
  const handleOpenCreateModal = () => {
    setCourseToEdit(null);
    setModalOpen(true);
  };

  // Mở modal chỉnh sửa
  const handleOpenEditModal = (course: Course) => {
    setCourseToEdit(course);
    setModalOpen(true);
  };

  // Callback sau khi tạo hoặc sửa thành công
  const handleModalSuccess = (savedCourse: Course) => {
    if (courseToEdit) {
      setCourses((prev) =>
        prev.map((c) => (c.id === savedCourse.id ? { ...c, ...savedCourse } : c))
      );
    } else {
      fetchCourses(1, pagination.limit, searchKeyword, levelFilter, statusFilter);
    }
  };

  // Bật/tắt trạng thái xuất bản (Published <-> Draft)
  const handleToggleStatus = async (course: Course) => {
    const nextStatus: CourseStatus =
      course.status === 'published' ? 'draft' : 'published';
    setActionLoadingId(course.id);

    try {
      const res = await updateCourseStatusApi(course.id, { status: nextStatus });
      if (res.success) {
        message.success(
          nextStatus === 'published'
            ? t('list.publishedMsg', { title: course.title })
            : t('list.draftedMsg', { title: course.title })
        );
        setCourses((prev) =>
          prev.map((c) => (c.id === course.id ? { ...c, status: nextStatus } : c))
        );
      }
    } catch (error) {
      if (isAxiosError(error) && error.response?.data?.message) {
        message.error(error.response.data.message);
      } else {
        message.error(t('list.statusFailed'));
      }
    } finally {
      setActionLoadingId(null);
    }
  };

  // Xóa khóa học
  const handleDeleteCourse = async (course: Course) => {
    setActionLoadingId(course.id);
    try {
      const res = await deleteCourseApi(course.id);
      if (res.success) {
        message.success(t('list.deletedMsg', { title: course.title }));
        setCourses((prev) => prev.filter((c) => c.id !== course.id));
        setPagination((prev) => ({ ...prev, total: Math.max(0, prev.total - 1) }));
      }
    } catch (error) {
      if (isAxiosError(error) && error.response?.data?.message) {
        message.error(error.response.data.message);
      } else {
        message.error(t('list.deleteFailed'));
      }
    } finally {
      setActionLoadingId(null);
    }
  };

  // Thống kê nhanh
  const stats = {
    total: pagination.total,
    published: courses.filter((c) => c.status === 'published').length,
    drafts: courses.filter((c) => c.status === 'draft').length,
    students: courses.reduce((sum, c) => sum + (c._count?.enrollments || 0), 0),
  };

  const renderStatusTag = (status: CourseStatus) => {
    switch (status) {
      case 'published':
        return (
          <Tag
            icon={<CircleCheckIcon />}
            style={{
              backgroundColor: 'var(--c-success-bg)',
              color: 'var(--c-success-text)',
              border: '1px solid var(--c-success-border)',
              borderRadius: 9999,
              fontWeight: 600,
              padding: '2px 8px',
            }}
          >
            {t('common:courseStatus.published')}
          </Tag>
        );
      case 'hidden':
        return (
          <Tag
            icon={<BanIcon />}
            style={{
              backgroundColor: 'var(--c-surface-sunken)',
              color: token.colorTextSecondary,
              border: `1px solid ${token.colorBorder}`,
              borderRadius: 9999,
              fontWeight: 500,
              padding: '2px 8px',
            }}
          >
            {t('common:courseStatus.hidden')}
          </Tag>
        );
      case 'draft':
      default:
        return (
          <Tag
            icon={<ClockIcon />}
            style={{
              backgroundColor: 'var(--c-warning-bg)',
              color: 'var(--c-warning-text)',
              border: '1px solid var(--c-warning-border)',
              borderRadius: 9999,
              fontWeight: 600,
              padding: '2px 8px',
            }}
          >
            {t('common:courseStatus.draft')}
          </Tag>
        );
    }
  };

  const renderLevelTag = (level: CourseLevel) => {
    switch (level) {
      case 'advanced':
        return <Tag color="purple">{t('common:level.advanced')}</Tag>;
      case 'intermediate':
        return <Tag color="blue">{t('common:level.intermediate')}</Tag>;
      case 'beginner':
      default:
        return <Tag color="green">{t('common:level.beginner')}</Tag>;
    }
  };

  const columns: ColumnsType<Course> = [
    {
      title: t('list.colCourse'),
      key: 'course',
      render: (_, record) => (
        <Space size="middle" align="start">
          {record.thumbnail_url ? (
            <Image
              src={record.thumbnail_url}
              alt={record.title}
              width={100}
              height={60}
              style={{
                objectFit: 'cover',
                borderRadius: 4,
                border: `1px solid ${token.colorBorder}`,
              }}
              fallback={`data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='100' height='60' viewBox='0 0 100 60'%3E%3Crect width='100' height='60' fill='%23f5f5f5'/%3E%3Ctext x='50%25' y='50%25' font-family='sans-serif' font-size='10' fill='%23999' dominant-baseline='middle' text-anchor='middle'%3E${t('list.noCover')}%3C/text%3E%3C/svg%3E`}
              preview={false}
            />
          ) : (
            <div
              style={{
                width: 100,
                height: 60,
                borderRadius: 4,
                backgroundColor: 'var(--c-surface-sunken)',
                border: `1px solid ${token.colorBorder}`,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0,
              }}
            >
              <BookIcon style={{ fontSize: 24, color: token.colorTextSecondary }} />
            </div>
          )}
          <div>
            <Text strong style={{ fontSize: 15, color: token.colorText, display: 'block' }}>
              {record.title}
            </Text>
            <Space size="small" style={{ marginTop: 4 }}>
              {renderLevelTag(record.level)}
              <Text type="secondary" style={{ fontSize: 12 }}>
                slug: <Text code>{record.slug}</Text>
              </Text>
            </Space>
          </div>
        </Space>
      ),
    },
    {
      title: t('list.colPrice'),
      dataIndex: 'price',
      key: 'price',
      width: 140,
      render: (price: number | string) => {
        const numPrice = Number(price);
        if (numPrice === 0) {
          return (
            <Tag color="cyan" style={{ borderRadius: 9999, fontWeight: 600 }}>
              {t('list.free')}
            </Tag>
          );
        }
        return (
          <Text strong style={{ fontSize: 14 }}>
            {new Intl.NumberFormat(getNumberLocale(), {
              style: 'currency',
              currency: 'VND',
            }).format(numPrice)}
          </Text>
        );
      },
    },
    {
      title: t('list.colStats'),
      key: 'stats',
      width: 180,
      render: (_, record) => (
        <Space direction="vertical" size={2}>
          <Space size="small">
            <BookIcon style={{ color: token.colorTextSecondary }} />
            <Text style={{ fontSize: 13 }}>
              <Trans
                i18nKey="list.chapters"
                ns="teacherCourses"
                count={record._count?.chapters || 0}
                components={{ b: <Text strong /> }}
              />
            </Text>
          </Space>
          <Space size="small">
            <Tooltip title={t('list.viewRosterTooltip')}>
              <Link
                to={`/teacher/courses/${record.id}/students`}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 6,
                  color: token.colorText,
                }}
              >
                <UsersIcon style={{ color: token.colorTextSecondary }} />
                <Text style={{ fontSize: 13, textDecoration: 'underline' }}>
                  <Trans
                    i18nKey="list.students"
                    ns="teacherCourses"
                    count={record._count?.enrollments || 0}
                    components={{ b: <Text strong /> }}
                  />
                </Text>
              </Link>
            </Tooltip>
          </Space>
        </Space>
      ),
    },
    {
      title: t('list.colStatus'),
      dataIndex: 'status',
      key: 'status',
      width: 130,
      render: (status: CourseStatus) => renderStatusTag(status),
    },
    {
      title: t('list.colActions'),
      key: 'actions',
      width: 250,
      render: (_, record) => {
        const isActionLoading = actionLoadingId === record.id;
        const willPublish = record.status !== 'published';

        return (
          <Space size="small">
            {/* View live/preview */}
            <Tooltip title={t('list.previewTooltip')}>
              <Link to={`/courses/${record.slug}`} target="_blank">  
                <Button
                  size="small"
                  aria-label={t('list.previewTooltip')}
                  icon={<EyeIcon />}
                  style={{ borderRadius: 4 }}
                />
              </Link>
            </Tooltip>

            {/* Curriculum Builder */}
            <Tooltip title={t('list.builderTooltip')}>
              <Link to={`/teacher/courses/${record.id}/builder`}>
                <Button
                  size="small"
                  aria-label={t('list.builderTooltip')}
                  icon={<ListIcon />}
                  style={{ borderRadius: 4 }}
                />
              </Link>
            </Tooltip>

            {/* View Enrolled Students & Progress */}
            <Tooltip title={t('list.studentsTooltip')}>
              <Link to={`/teacher/courses/${record.id}/students`}>
                <Button
                  size="small"
                  aria-label={t('list.studentsTooltip')}
                  icon={<UsersIcon />}
                  style={{
                    borderRadius: 4,
                    backgroundColor: 'var(--c-success-bg)',
                    borderColor: 'var(--c-success-border)',
                    color: '#16a34a',
                  }}
                />
              </Link>
            </Tooltip>

            {/* Edit details */}
            <Tooltip title={t('list.editTooltip')}>
              <Button
                aria-label={t('list.editTooltip')}
                size="small"
                icon={<PencilIcon />}
                onClick={() => handleOpenEditModal(record)}
                style={{ borderRadius: 4 }}
              />
            </Tooltip>

            {/* Toggle Published / Draft */}
            <Popconfirm
              title={willPublish ? t('list.publishConfirmTitle') : t('list.draftConfirmTitle')}
              description={
                willPublish
                  ? t('list.publishConfirmDesc')
                  : t('list.draftConfirmDesc')
              }
              okText={willPublish ? t('list.publish') : t('common:courseStatus.draft')}
              cancelText={t('common:actions.cancel')}
              okButtonProps={{
                style: willPublish
                  ? {
                      backgroundColor: token.colorPrimary,
                      color: 'var(--c-ink-fixed)',
                      border: `1px solid ${token.colorText}`,
                    }
                  : undefined,
              }}
              onConfirm={() => handleToggleStatus(record)}
            >
              <Tooltip title={willPublish ? t('list.publishTooltip') : t('list.unpublishTooltip')}>
                <Button
                  aria-label={willPublish ? t('list.publishTooltip') : t('list.unpublishTooltip')}
                  size="small"
                  loading={isActionLoading}
                  icon={willPublish ? <GlobeIcon /> : <ClockIcon />}
                  style={{
                    borderRadius: 4,
                    borderColor: willPublish ? '#059669' : undefined,
                    color: willPublish ? '#059669' : undefined,
                  }}
                />
              </Tooltip>
            </Popconfirm>

            {/* Delete Course */}
            <Popconfirm
              title={t('list.deleteConfirmTitle')}
              description={t('list.deleteConfirmDesc')}
              okText={t('common:actions.delete')}
              cancelText={t('common:actions.cancel')}
              okButtonProps={{ danger: true }}
              onConfirm={() => handleDeleteCourse(record)}
            >
              <Tooltip title={t('list.deleteTooltip')}>
                <Button
                  aria-label={t('list.deleteTooltip')}
                  size="small"
                  danger
                  loading={isActionLoading}
                  icon={<Trash2Icon />}
                  style={{ borderRadius: 4 }}
                />
              </Tooltip>
            </Popconfirm>
          </Space>
        );
      },
    },
  ];

  const renderEmptyState = () => {
    const isFiltered = searchKeyword.trim() !== '' || levelFilter !== 'all' || statusFilter !== 'all';
    return (
      <div style={{ padding: '40px 0', textAlign: 'center' }}>
        <div
          style={{
            width: 64,
            height: 64,
            borderRadius: '50%',
            backgroundColor: 'var(--c-surface-sunken)',
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
            marginBottom: 16,
            border: `1px solid ${token.colorBorder}`,
          }}
        >
          <BookIcon style={{ fontSize: 28, color: token.colorTextSecondary }} />
        </div>
        <Title level={4} style={{ margin: '0 0 8px', color: token.colorText }}>
          {isFiltered ? t('list.emptyFilteredTitle') : t('list.emptyTitle')}
        </Title>
        <Paragraph type="secondary" style={{ maxWidth: 420, margin: '0 auto 16px' }}>
          {isFiltered
            ? t('list.emptyFilteredDesc')
            : t('list.emptyDesc')}
        </Paragraph>
        {isFiltered ? (
          <Button onClick={handleResetFilters} style={{ borderRadius: 4 }}>
            {t('list.clearFilters')}
          </Button>
        ) : (
          <Button
            type="primary"
            icon={<PlusIcon />}
            onClick={handleOpenCreateModal}
            style={{
              backgroundColor: token.colorPrimary,
              color: 'var(--c-ink-fixed)',
              border: `1px solid ${token.colorText}`,
              borderRadius: 4,
              fontWeight: 600,
              boxShadow: '2px 2px 0 0 var(--c-shadow)',
            }}
          >
            {t('list.createFirst')}
          </Button>
        )}
      </div>
    );
  };

  return (
    <div style={{ maxWidth: 1200, margin: '0 auto', paddingBottom: 40 }}>
      {/* Header Banner */}
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'flex-start',
          flexWrap: 'wrap',
          gap: 16,
          marginBottom: 28,
        }}
      >
        <div>
          <Space direction="horizontal" size="small" style={{ marginBottom: 6 }}>
            <BookIcon style={{ color: token.colorPrimary, fontSize: 18 }} />
            <Text
              strong
              style={{
                textTransform: 'uppercase',
                letterSpacing: 1,
                fontSize: 12,
                color: token.colorTextSecondary,
              }}
            >
              {t('list.eyebrow')}
            </Text>
          </Space>
          <Title
            level={1}
            style={{
              margin: 0,
              fontSize: 32,
              letterSpacing: -0.5,
              color: token.colorText,
            }}
          >
            {t('list.pageTitle')}
          </Title>
          <Paragraph
            type="secondary"
            style={{
              fontSize: 15,
              marginTop: 6,
              marginBottom: 0,
              maxWidth: 700,
            }}
          >
            {t('list.pageSubtitle')}
          </Paragraph>
        </div>

        {/* Primary CTA: Create Course */}
        <Button
          type="primary"
          icon={<PlusIcon />}
          size="large"
          onClick={handleOpenCreateModal}
          style={{
            backgroundColor: token.colorPrimary,
            color: 'var(--c-ink-fixed)',
            border: `1px solid ${token.colorText}`,
            borderRadius: 4,
            fontWeight: 700,
            boxShadow: '2px 2px 0 0 var(--c-shadow)',
            height: 44,
            padding: '0 20px',
          }}
        >
          {t('list.createNew')}
        </Button>
      </div>

      {/* Metric Counters */}
      <Row gutter={[16, 16]} style={{ marginBottom: 24 }}>
        <Col xs={12} sm={6}>
          <Card
            bordered
            style={{
              borderRadius: 8,
              borderColor: token.colorBorder,
              boxShadow: '2px 2px 0 0 var(--c-shadow)',
              height: '100%',
            }}
            styles={{ body: { padding: '16px 20px' } }}
          >
            <Space direction="vertical" size={2}>
              <Text type="secondary" style={{ fontSize: 13, textTransform: 'uppercase' }}>
                <BookIcon style={{ marginRight: 6 }} />
                {t('list.statTotal')}
              </Text>
              <Title level={3} style={{ margin: 0, fontSize: 28, color: token.colorText }}>
                {stats.total}
              </Title>
            </Space>
          </Card>
        </Col>

        <Col xs={12} sm={6}>
          <Card
            bordered
            style={{
              borderRadius: 8,
              borderColor: token.colorBorder,
              boxShadow: '2px 2px 0 0 var(--c-shadow)',
              height: '100%',
            }}
            styles={{ body: { padding: '16px 20px' } }}
          >
            <Space direction="vertical" size={2}>
              <Text type="secondary" style={{ fontSize: 13, textTransform: 'uppercase' }}>
                <CircleCheckIcon style={{ marginRight: 6 }} />
                {t('list.statPublished')}
              </Text>
              <Title level={3} style={{ margin: 0, fontSize: 28, color: 'var(--c-success-text)' }}>
                {stats.published}
              </Title>
            </Space>
          </Card>
        </Col>

        <Col xs={12} sm={6}>
          <Card
            bordered
            style={{
              borderRadius: 8,
              borderColor: token.colorBorder,
              boxShadow: '2px 2px 0 0 var(--c-shadow)',
              height: '100%',
            }}
            styles={{ body: { padding: '16px 20px' } }}
          >
            <Space direction="vertical" size={2}>
              <Text type="secondary" style={{ fontSize: 13, textTransform: 'uppercase' }}>
                <PencilIcon style={{ marginRight: 6 }} />
                {t('list.statDrafts')}
              </Text>
              <Title level={3} style={{ margin: 0, fontSize: 28, color: 'var(--c-warning-text)' }}>
                {stats.drafts}
              </Title>
            </Space>
          </Card>
        </Col>

        <Col xs={12} sm={6}>
          <Card
            bordered
            style={{
              borderRadius: 8,
              borderColor: token.colorBorder,
              boxShadow: '2px 2px 0 0 var(--c-shadow)',
              height: '100%',
            }}
            styles={{ body: { padding: '16px 20px' } }}
          >
            <Space direction="vertical" size={2}>
              <Text type="secondary" style={{ fontSize: 13, textTransform: 'uppercase' }}>
                <UsersIcon style={{ marginRight: 6 }} />
                {t('list.statStudents')}
              </Text>
              <Title level={3} style={{ margin: 0, fontSize: 28, color: 'var(--c-indigo-text)' }}>
                {stats.students}
              </Title>
            </Space>
          </Card>
        </Col>
      </Row>

      {/* Main Table Card */}
      <Card
        bordered
        style={{
          borderRadius: 8,
          borderColor: token.colorBorder,
          boxShadow: '2px 2px 0 0 var(--c-shadow)',
          backgroundColor: token.colorBgContainer,
        }}
        styles={{ body: { padding: 24 } }}
      >
        {/* Filters Toolbar */}
        <Row
          gutter={[16, 16]}
          justify="space-between"
          align="middle"
          style={{ marginBottom: 20 }}
        >
          <Col xs={24} lg={18}>
            <Space wrap size="middle">
              <Input
                aria-label={t('list.searchPlaceholder')}
                placeholder={t('list.searchPlaceholder')}
                prefix={<SearchIcon style={{ color: token.colorTextSecondary }} />}
                value={searchKeyword}
                onChange={(e) => setSearchKeyword(e.target.value)}
                onPressEnter={handleSearch}
                style={{ width: 280, borderRadius: 4 }}
                allowClear
              />

              <Select
                aria-label={t('common:filters.level')}
                value={levelFilter}
                onChange={(val) => setLevelFilter(val)}
                style={{ width: 150, borderRadius: 4 }}
              >
                <Option value="all">{t('list.allLevels')}</Option>
                <Option value="beginner">{t('common:level.beginner')}</Option>
                <Option value="intermediate">{t('common:level.intermediate')}</Option>
                <Option value="advanced">{t('common:level.advanced')}</Option>
              </Select>

              <Select
                aria-label={t('common:filters.status')}
                value={statusFilter}
                onChange={(val) => setStatusFilter(val)}
                style={{ width: 140, borderRadius: 4 }}
              >
                <Option value="all">{t('list.allStatuses')}</Option>
                <Option value="published">{t('common:courseStatus.published')}</Option>
                <Option value="draft">{t('common:courseStatus.draft')}</Option>
                <Option value="hidden">{t('common:courseStatus.hidden')}</Option>
              </Select>

              <Button
                type="primary"
                onClick={handleSearch}
                style={{
                  borderRadius: 4,
                  backgroundColor: token.colorPrimary,
                  color: 'var(--c-ink-fixed)',
                  border: `1px solid ${token.colorText}`,
                  boxShadow: '1px 1px 0 0 var(--c-shadow)',
                  fontWeight: 600,
                }}
              >
                {t('list.filter')}
              </Button>

              {(searchKeyword || levelFilter !== 'all' || statusFilter !== 'all') && (
                <Button
                  icon={<RotateCwIcon />}
                  onClick={handleResetFilters}
                  style={{ borderRadius: 4 }}
                >
                  {t('list.reset')}
                </Button>
              )}
            </Space>
          </Col>

          <Col xs={24} lg={6} style={{ textAlign: 'right' }}>
            <Text type="secondary" style={{ fontSize: 13 }}>
              <Trans
                i18nKey="list.showing"
                ns="teacherCourses"
                values={{ shown: courses.length, total: pagination.total }}
                components={{ b: <Text strong /> }}
              />
            </Text>
          </Col>
        </Row>

        {/* Courses Table */}
        <Table
          columns={columns}
          dataSource={courses}
          rowKey="id"
          loading={loading}
          locale={{ emptyText: renderEmptyState() }}
          pagination={{
            current: pagination.page,
            pageSize: pagination.limit,
            total: pagination.total,
            showSizeChanger: true,
            pageSizeOptions: ['5', '10', '20'],
            showTotal: (total, range) =>
              t('list.showTotal', { from: range[0], to: range[1], total }),
          }}
          onChange={handleTableChange}
          scroll={{ x: 800 }}
          style={{
            border: `1px solid ${token.colorBorder}`,
            borderRadius: 6,
          }}
        />
      </Card>

      {/* Modal Tạo & Sửa khóa học */}
      <CourseFormModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        onSuccess={handleModalSuccess}
        courseToEdit={courseToEdit}
      />
    </div>
  );
};

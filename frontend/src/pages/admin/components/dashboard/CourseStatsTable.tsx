import React, { useState } from 'react';
import { Button, Input, Select, Space, Table, Tag, Typography, theme } from 'antd';
import type { ColumnsType, TablePaginationConfig } from 'antd/es/table';
import type { SorterResult } from 'antd/es/table/interface';
import { SearchIcon } from "../../../../components/icons";
import { useQuery, keepPreviousData } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { getAdminCourseStatsApi } from '../../../../api/admin-stats.api';
import type {
  CourseStatsItem,
  CourseStatsQuery,
  TimeRangeQuery,
} from '../../../../types/admin-stats.types';
import { formatNumber, formatVnd } from './formatters';

const { Text } = Typography;

interface CourseStatsTableProps {
  timeRange: TimeRangeQuery;
}

const STATUS_COLOR: Record<string, { bg: string; text: string; labelKey: string }> = {
  published: { bg: 'var(--c-success-bg)', text: 'var(--c-success-text)', labelKey: 'common:courseStatus.published' },
  draft: { bg: 'var(--c-warning-bg)', text: 'var(--c-warning-text)', labelKey: 'common:courseStatus.draft' },
  hidden: { bg: 'var(--c-surface-sunken)', text: 'var(--c-text-muted)', labelKey: 'common:courseStatus.hidden' },
};

export const CourseStatsTable: React.FC<CourseStatsTableProps> = ({
  timeRange,
}) => {
  const { t } = useTranslation('adminDashboard');
  const { token } = theme.useToken();
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const [searchInput, setSearchInput] = useState('');
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState<CourseStatsQuery['status']>();
  const [level, setLevel] = useState<CourseStatsQuery['level']>();
  const [sortBy, setSortBy] =
    useState<CourseStatsQuery['sortBy']>('enrollmentsInPeriod');
  const [sortOrder, setSortOrder] =
    useState<CourseStatsQuery['sortOrder']>('desc');

  const queryParams: CourseStatsQuery = {
    ...timeRange,
    page,
    limit,
    ...(search && { search }),
    ...(status && { status }),
    ...(level && { level }),
    sortBy,
    sortOrder,
  };

  const { data, isLoading, isFetching } = useQuery({
    queryKey: ['admin-stats-courses', queryParams],
    queryFn: () => getAdminCourseStatsApi(queryParams),
    placeholderData: keepPreviousData,
  });

  const handleTableChange = (
    pagination: TablePaginationConfig,
    _filters: Record<string, unknown>,
    sorter: SorterResult<CourseStatsItem> | SorterResult<CourseStatsItem>[]
  ) => {
    setPage(pagination.current ?? 1);
    setLimit(pagination.pageSize ?? 10);

    const activeSorter = Array.isArray(sorter) ? sorter[0] : sorter;
    if (activeSorter?.field && activeSorter?.order) {
      setSortBy(activeSorter.field as CourseStatsQuery['sortBy']);
      setSortOrder(activeSorter.order === 'ascend' ? 'asc' : 'desc');
    } else {
      setSortBy('enrollmentsInPeriod');
      setSortOrder('desc');
    }
  };

  const columns: ColumnsType<CourseStatsItem> = [
    {
      title: t('courseStats.columns.course'),
      dataIndex: 'title',
      key: 'title',
      render: (_, record) => (
        <div>
          <Text strong style={{ display: 'block' }}>
            {record.title}
          </Text>
          <Text type="secondary" style={{ fontSize: 12 }}>
            {t('courseStats.instructor')}: {record.lecturerName}
          </Text>
        </div>
      ),
    },
    {
      title: t('courseStats.columns.status'),
      dataIndex: 'status',
      key: 'status',
      width: 115,
      render: (val: string | null) => {
        const cfg = STATUS_COLOR[val ?? 'draft'] ?? STATUS_COLOR.draft;
        return (
          <Tag
            style={{
              borderRadius: 9999,
              border: 'none',
              backgroundColor: cfg.bg,
              color: cfg.text,
              fontWeight: 600,
            }}
          >
            {t(cfg.labelKey)}
          </Tag>
        );
      },
    },
    {
      title: t('courseStats.columns.price'),
      dataIndex: 'price',
      key: 'price',
      sorter: true,
      align: 'right',
      width: 120,
      render: (val: number) => (val > 0 ? formatVnd(val) : t('courseStats.free')),
    },
    {
      title: t('courseStats.columns.enrollmentsInPeriod'),
      dataIndex: 'enrollmentsInPeriod',
      key: 'enrollmentsInPeriod',
      sorter: true,
      defaultSortOrder: 'descend',
      align: 'right',
      width: 155,
      render: (val: number) => <Text strong>{formatNumber(val)}</Text>,
    },
    {
      title: t('courseStats.columns.totalStudents'),
      dataIndex: 'totalEnrollments',
      key: 'totalEnrollments',
      sorter: true,
      align: 'right',
      width: 125,
      render: (val: number) => formatNumber(val),
    },
    {
      title: t('courseStats.columns.estimatedRevenue'),
      dataIndex: 'estimatedRevenue',
      key: 'estimatedRevenue',
      sorter: true,
      align: 'right',
      width: 155,
      render: (val: number) => formatVnd(val),
    },
    {
      title: t('courseStats.columns.completion'),
      dataIndex: 'completionRate',
      key: 'completionRate',
      sorter: true,
      align: 'right',
      width: 120,
      render: (val: number) => (
        <Text strong style={{ color: token.colorSuccess }}>
          {val}%
        </Text>
      ),
    },
    {
      title: t('courseStats.columns.comments'),
      dataIndex: 'commentsCount',
      key: 'commentsCount',
      sorter: true,
      align: 'right',
      width: 110,
      render: (val: number) => formatNumber(val),
    },
  ];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
      <Space wrap style={{ justifyContent: 'space-between', width: '100%' }}>
        <Space wrap>
          <Input.Search
            enterButton={<Button aria-label={t('common:actions.search')} icon={<SearchIcon />} />}
            aria-label={t('courseStats.searchPlaceholder')}
            placeholder={t('courseStats.searchPlaceholder')}
            allowClear
            value={searchInput}
            onChange={(e) => {
              setSearchInput(e.target.value);
              if (!e.target.value) {
                setSearch('');
                setPage(1);
              }
            }}
            onSearch={(val) => {
              setSearch(val.trim());
              setPage(1);
            }}
            prefix={<SearchIcon />}
            style={{ width: 260 }}
          />
          <Select
            aria-label={t('courseStats.columns.status')}
            placeholder={t('courseStats.columns.status')}
            allowClear
            value={status}
            onChange={(val) => {
              setStatus(val);
              setPage(1);
            }}
            style={{ width: 140 }}
            options={[
              { label: t('common:courseStatus.published'), value: 'published' },
              { label: t('common:courseStatus.draft'), value: 'draft' },
              { label: t('common:courseStatus.hidden'), value: 'hidden' },
            ]}
          />
          <Select
            aria-label={t('courseStats.levelPlaceholder')}
            placeholder={t('courseStats.levelPlaceholder')}
            allowClear
            value={level}
            onChange={(val) => {
              setLevel(val);
              setPage(1);
            }}
            style={{ width: 145 }}
            options={[
              { label: t('common:level.beginner'), value: 'beginner' },
              { label: t('common:level.intermediate'), value: 'intermediate' },
              { label: t('common:level.advanced'), value: 'advanced' },
            ]}
          />
        </Space>
      </Space>

      <Table<CourseStatsItem>
        rowKey="id"
        columns={columns}
        dataSource={data?.data ?? []}
        loading={isLoading || isFetching}
        scroll={{ x: 900 }}
        onChange={handleTableChange}
        pagination={{
          current: data?.pagination?.page ?? page,
          pageSize: data?.pagination?.limit ?? limit,
          total: data?.pagination?.total ?? 0,
          showSizeChanger: true,
          pageSizeOptions: ['5', '10', '20', '50'],
          showTotal: (total) => t('courseStats.total', { count: total }),
        }}
      />
    </div>
  );
};

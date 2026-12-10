import React, { useState } from 'react';
import { Button, Card, Col, Input, Progress, Row, Space, Table, Tag, Typography, theme } from 'antd';
import type { ColumnsType, TablePaginationConfig } from 'antd/es/table';
import type { SorterResult } from 'antd/es/table/interface';
import { CircleCheckIcon, CircleHelpIcon, CirclePlayIcon, FileTextIcon, SearchIcon } from "../../../../components/icons";
import { useQuery, keepPreviousData } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { getAdminLearningQualityStatsApi } from '../../../../api/admin-stats.api';
import type {
  LearningQualityQuery,
  QuizQualityItem,
  TimeRangeQuery,
} from '../../../../types/admin-stats.types';
import { formatNumber } from './formatters';

const { Text } = Typography;

interface LearningQualityTabProps {
  timeRange: TimeRangeQuery;
}

const LESSON_TYPE_META: Record<
  'video' | 'quiz' | 'text',
  { labelKey: string; icon: React.ReactNode; color: string }
> = {
  video: { labelKey: 'learningQuality.lessonType.video', icon: <CirclePlayIcon />, color: 'var(--c-info-text)' },
  quiz: { labelKey: 'learningQuality.lessonType.quiz', icon: <CircleHelpIcon />, color: 'var(--c-success-text)' },
  text: { labelKey: 'learningQuality.lessonType.text', icon: <FileTextIcon />, color: 'var(--c-warning-text)' },
};

export const LearningQualityTab: React.FC<LearningQualityTabProps> = ({
  timeRange,
}) => {
  const { t } = useTranslation('adminDashboard');
  const { token } = theme.useToken();
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const [searchInput, setSearchInput] = useState('');
  const [search, setSearch] = useState('');
  const [sortBy, setSortBy] =
    useState<LearningQualityQuery['sortBy']>('attemptsInPeriod');
  const [sortOrder, setSortOrder] =
    useState<LearningQualityQuery['sortOrder']>('desc');

  const queryParams: LearningQualityQuery = {
    ...timeRange,
    page,
    limit,
    ...(search && { search }),
    sortBy,
    sortOrder,
  };

  const { data, isLoading, isFetching } = useQuery({
    queryKey: ['admin-stats-learning-quality', queryParams],
    queryFn: () => getAdminLearningQualityStatsApi(queryParams),
    placeholderData: keepPreviousData,
  });

  const summary = data?.data?.summary;

  const handleTableChange = (
    pagination: TablePaginationConfig,
    _filters: Record<string, unknown>,
    sorter: SorterResult<QuizQualityItem> | SorterResult<QuizQualityItem>[]
  ) => {
    setPage(pagination.current ?? 1);
    setLimit(pagination.pageSize ?? 10);

    const activeSorter = Array.isArray(sorter) ? sorter[0] : sorter;
    if (activeSorter?.field && activeSorter?.order) {
      setSortBy(activeSorter.field as LearningQualityQuery['sortBy']);
      setSortOrder(activeSorter.order === 'ascend' ? 'asc' : 'desc');
    } else {
      setSortBy('attemptsInPeriod');
      setSortOrder('desc');
    }
  };

  const columns: ColumnsType<QuizQualityItem> = [
    {
      title: t('learningQuality.columns.quizLesson'),
      dataIndex: 'quizTitle',
      key: 'quizTitle',
      render: (_, record) => (
        <div>
          <Text strong style={{ display: 'block' }}>
            {record.quizTitle}
          </Text>
          <Text type="secondary" style={{ fontSize: 12 }}>
            {t('learningQuality.course')}: {record.courseTitle}
          </Text>
        </div>
      ),
    },
    {
      title: t('learningQuality.columns.passingScore'),
      dataIndex: 'passingScore',
      key: 'passingScore',
      align: 'right',
      width: 120,
      render: (val: number) => t('learningQuality.points', { count: val }),
    },
    {
      title: t('learningQuality.columns.attemptsInPeriod'),
      dataIndex: 'attemptsInPeriod',
      key: 'attemptsInPeriod',
      sorter: true,
      defaultSortOrder: 'descend',
      align: 'right',
      width: 145,
      render: (val: number) => <Text strong>{formatNumber(val)}</Text>,
    },
    {
      title: t('learningQuality.passRate'),
      dataIndex: 'passRate',
      key: 'passRate',
      sorter: true,
      align: 'right',
      width: 125,
      render: (val: number) => (
        <Tag
          style={{
            borderRadius: 9999,
            border: 'none',
            backgroundColor: val >= 60 ? 'var(--c-success-bg)' : 'var(--c-danger-bg)',
            color: val >= 60 ? token.colorSuccess : token.colorError,
            fontWeight: 600,
          }}
        >
          {val}%
        </Tag>
      ),
    },
    {
      title: t('learningQuality.avgScore'),
      dataIndex: 'averageScore',
      key: 'averageScore',
      sorter: true,
      align: 'right',
      width: 110,
      render: (val: number) => <Text strong>{val}</Text>,
    },
  ];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      {/* Summary Row */}
      <Row gutter={[16, 16]}>
        <Col xs={24} md={10}>
          <Card
            size="small"
            style={{
              borderRadius: 8,
              border: `1px solid ${token.colorBorder}`,
              backgroundColor: 'var(--c-layout)',
              height: '100%',
            }}
          >
            <Row gutter={12}>
              <Col span={8}>
                <Text type="secondary" style={{ fontSize: 12 }}>
                  {t('learningQuality.quizSubmissions')}
                </Text>
                <div style={{ fontSize: 20, fontWeight: 700, marginTop: 4 }}>
                  {formatNumber(summary?.quizAttemptsInPeriod ?? 0)}
                </div>
              </Col>
              <Col span={8}>
                <Text type="secondary" style={{ fontSize: 12 }}>
                  {t('learningQuality.passRate')}
                </Text>
                <div
                  style={{
                    fontSize: 20,
                    fontWeight: 700,
                    marginTop: 4,
                    color: token.colorSuccess,
                  }}
                >
                  <CircleCheckIcon style={{ marginRight: 4, fontSize: 16 }} />
                  {summary?.quizPassRate ?? 0}%
                </div>
              </Col>
              <Col span={8}>
                <Text type="secondary" style={{ fontSize: 12 }}>
                  {t('learningQuality.avgScore')}
                </Text>
                <div style={{ fontSize: 20, fontWeight: 700, marginTop: 4 }}>
                  {summary?.averageQuizScore ?? 0}
                </div>
              </Col>
            </Row>
          </Card>
        </Col>

        <Col xs={24} md={14}>
          <Card
            size="small"
            style={{
              borderRadius: 8,
              border: `1px solid ${token.colorBorder}`,
              backgroundColor: 'var(--c-layout)',
              height: '100%',
            }}
          >
            <Row gutter={[16, 8]}>
              {(summary?.lessonProgressByType ?? []).map((item) => {
                const meta = LESSON_TYPE_META[item.lessonType];
                return (
                  <Col key={item.lessonType} xs={24} sm={8}>
                    <div
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        fontSize: 12,
                        marginBottom: 2,
                      }}
                    >
                      <Space size={4}>
                        <span style={{ color: meta.color }}>{meta.icon}</span>
                        <Text>{t(meta.labelKey)}</Text>
                      </Space>
                      <Text strong>{item.completionRate}%</Text>
                    </div>
                    <Progress
                      percent={item.completionRate}
                      showInfo={false}
                      strokeColor={meta.color}
                      size="small"
                    />
                  </Col>
                );
              })}
            </Row>
          </Card>
        </Col>
      </Row>

      {/* Search + Quiz Table */}
      <Space wrap>
        <Input.Search
          enterButton={<Button aria-label={t('common:actions.search')} icon={<SearchIcon />} />}
          aria-label={t('learningQuality.searchPlaceholder')}
          placeholder={t('learningQuality.searchPlaceholder')}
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
          style={{ width: 300 }}
        />
      </Space>

      <Table<QuizQualityItem>
        rowKey="quizId"
        columns={columns}
        dataSource={data?.data?.quizzes ?? []}
        loading={isLoading || isFetching}
        scroll={{ x: 760 }}
        onChange={handleTableChange}
        pagination={{
          current: data?.pagination?.page ?? page,
          pageSize: data?.pagination?.limit ?? limit,
          total: data?.pagination?.total ?? 0,
          showSizeChanger: true,
          pageSizeOptions: ['5', '10', '20', '50'],
          showTotal: (total) => t('learningQuality.total', { count: total }),
        }}
      />
    </div>
  );
};

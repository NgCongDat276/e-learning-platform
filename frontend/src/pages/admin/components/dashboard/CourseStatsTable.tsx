import React, { useState } from 'react';
import { Input, Select, Space, Table, Tag, Typography, theme } from 'antd';
import type { ColumnsType, TablePaginationConfig } from 'antd/es/table';
import type { SorterResult } from 'antd/es/table/interface';
import { SearchOutlined } from '@ant-design/icons';
import { useQuery, keepPreviousData } from '@tanstack/react-query';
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

const STATUS_COLOR: Record<string, { bg: string; text: string; label: string }> = {
  published: { bg: '#ecfdf5', text: '#059669', label: 'Đã xuất bản' },
  draft: { bg: '#fef3c7', text: '#b45309', label: 'Bản nháp' },
  hidden: { bg: '#f5f5f5', text: '#525252', label: 'Đã ẩn' },
};

export const CourseStatsTable: React.FC<CourseStatsTableProps> = ({
  timeRange,
}) => {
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
      title: 'Khóa học',
      dataIndex: 'title',
      key: 'title',
      render: (_, record) => (
        <div>
          <Text strong style={{ display: 'block' }}>
            {record.title}
          </Text>
          <Text type="secondary" style={{ fontSize: 12 }}>
            Giảng viên: {record.lecturerName}
          </Text>
        </div>
      ),
    },
    {
      title: 'Trạng thái',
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
            {cfg.label}
          </Tag>
        );
      },
    },
    {
      title: 'Giá',
      dataIndex: 'price',
      key: 'price',
      sorter: true,
      align: 'right',
      width: 120,
      render: (val: number) => (val > 0 ? formatVnd(val) : 'Miễn phí'),
    },
    {
      title: 'Lượt đăng ký học (trong kỳ)',
      dataIndex: 'enrollmentsInPeriod',
      key: 'enrollmentsInPeriod',
      sorter: true,
      defaultSortOrder: 'descend',
      align: 'right',
      width: 155,
      render: (val: number) => <Text strong>{formatNumber(val)}</Text>,
    },
    {
      title: 'Tổng học viên',
      dataIndex: 'totalEnrollments',
      key: 'totalEnrollments',
      sorter: true,
      align: 'right',
      width: 125,
      render: (val: number) => formatNumber(val),
    },
    {
      title: 'Doanh thu ước tính',
      dataIndex: 'estimatedRevenue',
      key: 'estimatedRevenue',
      sorter: true,
      align: 'right',
      width: 155,
      render: (val: number) => formatVnd(val),
    },
    {
      title: 'Hoàn thành',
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
      title: 'Bình luận',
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
            placeholder="Tìm khóa học hoặc giảng viên..."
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
            prefix={<SearchOutlined />}
            style={{ width: 260 }}
          />
          <Select
            placeholder="Trạng thái"
            allowClear
            value={status}
            onChange={(val) => {
              setStatus(val);
              setPage(1);
            }}
            style={{ width: 140 }}
            options={[
              { label: 'Đã xuất bản', value: 'published' },
              { label: 'Bản nháp', value: 'draft' },
              { label: 'Đã ẩn', value: 'hidden' },
            ]}
          />
          <Select
            placeholder="Trình độ"
            allowClear
            value={level}
            onChange={(val) => {
              setLevel(val);
              setPage(1);
            }}
            style={{ width: 145 }}
            options={[
              { label: 'Cơ bản', value: 'beginner' },
              { label: 'Trung cấp', value: 'intermediate' },
              { label: 'Nâng cao', value: 'advanced' },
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
          showTotal: (total) => `Tổng ${total} khóa học`,
        }}
      />
    </div>
  );
};

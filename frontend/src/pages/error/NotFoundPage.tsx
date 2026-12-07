import React from 'react';
import { Link } from 'react-router-dom';
import { Button, Result } from 'antd';

export const NotFoundPage: React.FC = () => {
  return (
    <div style={{ minHeight: '70vh', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '40px 24px' }}>
      <Result
        status="404"
        title="404"
        subTitle="Xin lỗi, trang bạn truy cập không tồn tại hoặc đã được di chuyển."
        extra={
          <Link to="/">
            <Button type="primary" size="large">
              Về trang chủ
            </Button>
          </Link>
        }
      />
    </div>
  );
};

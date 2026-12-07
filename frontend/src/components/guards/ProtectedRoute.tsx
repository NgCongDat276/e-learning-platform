import React from 'react';
import { Navigate, useLocation, Link, Outlet } from 'react-router-dom';
import { Spin, Result, Button } from 'antd';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../../context/useAuth';
import type { UserRole } from '../../types/auth.types';

interface ProtectedRouteProps {
  children?: React.ReactNode;
  allowedRoles?: UserRole[];
}

export const ProtectedRoute: React.FC<ProtectedRouteProps> = ({
  children,
  allowedRoles,
}) => {
  const { user, isAuthenticated, isLoading } = useAuth();
  const location = useLocation();
  const { t } = useTranslation('layout');

  if (isLoading) {
    return (
      <div
        style={{
          minHeight: '60vh',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <Spin size="large" />
      </div>
    );
  }

  if (!isAuthenticated || !user) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  if (allowedRoles && allowedRoles.length > 0 && !allowedRoles.includes(user.role)) {
    return (
      <div style={{ padding: '80px 24px', textAlign: 'center' }}>
        <Result
          status="403"
          title="403"
          subTitle={t('forbidden.message')}
          extra={
            <Link to="/">
              <Button type="primary">{t('backToHome')}</Button>
            </Link>
          }
        />
      </div>
    );
  }

  return children ? <>{children}</> : <Outlet />;
};

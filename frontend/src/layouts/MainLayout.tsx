import React, { useState } from "react";
import { Link, Outlet, useNavigate, useLocation } from "react-router-dom";
import {
  Layout,
  Typography,
  Space,
  Tag,
  Dropdown,
  Avatar,
  theme,
  Menu,
  Button,
  Drawer,
} from "antd";
import type { MenuProps } from "antd";
import {
  BookOutlined,
  UserOutlined,
  LogoutOutlined,
  DashboardOutlined,
  AppstoreOutlined,
  TeamOutlined,
  ReadOutlined,
  CreditCardOutlined,
  WalletOutlined,
  DollarOutlined,
  MenuOutlined,
} from "@ant-design/icons";
import { useAuth } from "../context/useAuth";
import { useIsMobile } from "../hooks/useIsMobile";
import { NotificationBell } from "../components/NotificationBell";

const { Header, Content, Footer } = Layout;
const { Text } = Typography;

const ROLE_LABELS: Record<string, string> = {
  admin: "Quản trị viên",
  lecturer: "Giảng viên",
  student: "Học viên",
};

export const MainLayout: React.FC = () => {
  const { token } = theme.useToken();
  const { user, logout, isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const isMobile = useIsMobile();
  const [menuOpen, setMenuOpen] = useState(false);

  const openMenu = () => setMenuOpen(true);
  const closeMenu = () => setMenuOpen(false);

  const handleLogout = () => {
    logout();
    navigate("/login");
  };

  const isAdmin = user?.role?.toLowerCase() === "admin";
  const isLecturer = user?.role?.toLowerCase() === "lecturer";

  const userMenuItems: MenuProps["items"] = [
    {
      key: "user-header",
      disabled: true,
      label: (
        <div style={{ padding: "4px 0" }}>
          <Text strong style={{ display: "block", color: token.colorText }}>
            {user?.full_name}
          </Text>
          <Text type="secondary" style={{ fontSize: 12 }}>
            {user?.email}
          </Text>
          {user?.role && (
            <div style={{ marginTop: 4 }}>
              <Tag
                style={{
                  borderRadius: 9999,
                  fontSize: 10,
                  textTransform: "uppercase",
                  fontWeight: 700,
                  border: `1px solid ${token.colorBorder}`,
                  backgroundColor: isAdmin
                    ? "#fef08a"
                    : isLecturer
                      ? "#e0e7ff"
                      : "#f5f5f5",
                  color: isAdmin
                    ? "#713f12"
                    : isLecturer
                      ? "#3730a3"
                      : token.colorTextSecondary,
                }}
              >
                {ROLE_LABELS[user.role.toLowerCase()] ?? user.role}
              </Tag>
            </div>
          )}
        </div>
      ),
    },
    { type: "divider" },
    {
      key: "profile",
      icon: <UserOutlined />,
      label: <Link to="/profile">Hồ sơ của tôi</Link>,
    },
    {
      key: "my-courses",
      icon: <ReadOutlined />,
      label: <Link to="/my-courses">Khóa học của tôi</Link>,
    },
    {
      key: "my-orders",
      icon: <CreditCardOutlined />,
      label: <Link to="/my-orders">Đơn hàng của tôi</Link>,
    },
    ...(isAdmin
      ? [
          {
            key: "admin-dashboard",
            icon: <DashboardOutlined />,
            label: <Link to="/admin/dashboard">Bảng điều khiển quản trị</Link>,
          },
          {
            key: "admin-users",
            icon: <TeamOutlined />,
            label: <Link to="/admin/users">Quản lý người dùng</Link>,
          },
          {
            key: "admin-finance",
            icon: <DollarOutlined />,
            label: <Link to="/admin/finance">Tài chính & Chi trả</Link>,
          },
        ]
      : []),
    ...(isLecturer
      ? [
          {
            key: "teacher-courses",
            icon: <DashboardOutlined />,
            label: <Link to="/teacher/courses">Không gian giảng dạy</Link>,
          },
          {
            key: "teacher-revenue",
            icon: <WalletOutlined />,
            label: <Link to="/teacher/revenue">Doanh thu & Ví</Link>,
          },
        ]
      : []),
    { type: "divider" },
    {
      key: "logout",
      danger: true,
      icon: <LogoutOutlined />,
      label: "Đăng xuất",
      onClick: handleLogout,
    },
  ];

  const navMenuItems: MenuProps["items"] = [
    {
      key: "/",
      icon: <AppstoreOutlined />,
      label: <Link to="/">Trang chủ</Link>,
    },
    {
      key: "/courses",
      icon: <BookOutlined />,
      label: <Link to="/courses">Khóa học</Link>,
    },
    ...(isAuthenticated
      ? [
          {
            key: "/my-courses",
            icon: <ReadOutlined />,
            label: <Link to="/my-courses">Khóa học của tôi</Link>,
          },
        ]
      : []),
    ...(isLecturer
      ? [
          {
            key: "/teacher/courses",
            icon: <DashboardOutlined />,
            label: <Link to="/teacher/courses">Không gian giảng dạy</Link>,
          },
          {
            key: "/teacher/revenue",
            icon: <WalletOutlined />,
            label: <Link to="/teacher/revenue">Doanh thu & Ví</Link>,
          },
        ]
      : []),
    ...(isAdmin
      ? [
          {
            key: "/admin/dashboard",
            icon: <DashboardOutlined />,
            label: <Link to="/admin/dashboard">Bảng điều khiển</Link>,
          },
          {
            key: "/admin/users",
            icon: <TeamOutlined />,
            label: <Link to="/admin/users">Quản lý người dùng</Link>,
          },
          {
            key: "/admin/finance",
            icon: <DollarOutlined />,
            label: <Link to="/admin/finance">Tài chính & Chi trả</Link>,
          },
        ]
      : []),
  ];

  return (
    <Layout
      style={{ minHeight: "100vh", backgroundColor: token.colorBgLayout }}
    >
      {/* Top Header */}
      <Header
        style={{
          position: "sticky",
          top: 0,
          zIndex: 100,
          backgroundColor: token.colorBgContainer,
          borderBottom: `1px solid ${token.colorBorder}`,
          padding: isMobile ? "0 16px" : "0 28px",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          height: 64,
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: isMobile ? 12 : 28,
            flex: 1,
            minWidth: 0,
          }}
        >
          <Link
            to="/"
            style={{
              textDecoration: "none",
              display: "flex",
              alignItems: "center",
              flexShrink: 0,
            }}
          >
            <Space size="small" align="center">
              <BookOutlined style={{ fontSize: 22, color: token.colorText }} />
              <Text
                strong
                style={{
                  fontSize: 17,
                  letterSpacing: -0.5,
                  color: token.colorText,
                }}
              >
                EDUTECH{" "}
                <span
                  style={{
                    color: token.colorPrimary,
                    background: token.colorText,
                    padding: "2px 6px",
                    borderRadius: 4,
                    fontSize: 13,
                    fontWeight: 700,
                  }}
                >
                  LMS
                </span>
              </Text>
            </Space>
          </Link>

          {!isMobile && (
            <Menu
              mode="horizontal"
              selectedKeys={[location.pathname]}
              items={navMenuItems}
              style={{
                borderBottom: "none",
                backgroundColor: "transparent",
                flex: 1,
                minWidth: 0,
              }}
            />
          )}
        </div>

        {/* User Dropdown or Guest Auth Buttons */}
        {isAuthenticated && user ? (
          <Space size={isMobile ? "small" : "middle"} align="center">
            {!isMobile && (
              <Tag
                style={{
                  textTransform: "uppercase",
                  fontWeight: 600,
                  fontSize: 11,
                  borderRadius: 9999,
                  backgroundColor: token.colorBgLayout,
                  borderColor: token.colorBorder,
                }}
              >
                {ROLE_LABELS[user.role.toLowerCase()] ?? user.role}
              </Tag>
            )}

            <NotificationBell />

            <Dropdown
              menu={{ items: userMenuItems }}
              placement="bottomRight"
              arrow
            >
              <div
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 8,
                  cursor: "pointer",
                  padding: "4px 10px",
                  borderRadius: token.borderRadius,
                  border: `1px solid ${token.colorBorder}`,
                  backgroundColor: token.colorBgContainer,
                  boxShadow: "1px 1px 0px 0px #262626",
                }}
              >
                <Avatar
                  style={{
                    backgroundColor: token.colorPrimary,
                    color: token.colorText,
                    fontWeight: 700,
                  }}
                  src={user.avatar_url || undefined}
                  size="small"
                >
                  {user.full_name?.charAt(0).toUpperCase() || "U"}
                </Avatar>
                {!isMobile && (
                  <Text strong style={{ fontSize: 13 }}>
                    {user.full_name}
                  </Text>
                )}
              </div>
            </Dropdown>

            {isMobile && (
              <Button
                type="text"
                aria-label="Menu"
                icon={<MenuOutlined />}
                onClick={openMenu}
              />
            )}
          </Space>
        ) : isMobile ? (
          <Button
            type="text"
            aria-label="Menu"
            icon={<MenuOutlined />}
            onClick={openMenu}
          />
        ) : (
          <Space size="small">
            <Link to="/login">
              <Button style={{ fontWeight: 600, borderRadius: 4 }}>
                Đăng nhập
              </Button>
            </Link>
            <Link to="/register">
              <Button
                type="primary"
                style={{
                  fontWeight: 600,
                  backgroundColor: token.colorPrimary,
                  color: token.colorText,
                  border: `1px solid ${token.colorText}`,
                  boxShadow: "1px 1px 0px 0px #262626",
                  borderRadius: 4,
                }}
              >
                Bắt đầu ngay
              </Button>
            </Link>
          </Space>
        )}
      </Header>

      {/* Mobile navigation drawer */}
      <Drawer
        open={menuOpen}
        onClose={closeMenu}
        placement="right"
        size={280}
        title="EDUTECH LMS"
        styles={{ body: { padding: 0 } }}
      >
        <Menu
          mode="inline"
          selectedKeys={[location.pathname]}
          items={navMenuItems}
          onClick={closeMenu}
          style={{ borderInlineEnd: "none" }}
        />
        {!isAuthenticated && (
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              gap: 12,
              padding: 16,
            }}
          >
            <Link to="/login" onClick={closeMenu}>
              <Button block>Đăng nhập</Button>
            </Link>
            <Link to="/register" onClick={closeMenu}>
              <Button type="primary" block>
                Bắt đầu ngay
              </Button>
            </Link>
          </div>
        )}
      </Drawer>

      {/* Main Body */}
      <Content
        style={{
          maxWidth: 1160,
          width: "100%",
          margin: "0 auto",
          padding: isMobile ? "16px" : "32px 24px",
          flex: 1,
        }}
      >
        <Outlet />
      </Content>

      {/* Footer */}
      <Footer
        style={{
          textAlign: "center",
          backgroundColor: token.colorBgContainer,
          borderTop: `1px solid ${token.colorBorder}`,
          padding: "20px 24px",
          color: token.colorTextSecondary,
          fontSize: 13,
        }}
      >
        <Text type="secondary">
          EDUTECH LMS © 2026. Hệ thống thiết kế Editorial Broadsheet & Ant Design
          Tokens.
        </Text>
      </Footer>
    </Layout>
  );
};

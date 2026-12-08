import React, { useState } from "react";
import { Link, Outlet, useNavigate, useLocation } from "react-router-dom";
import { useTranslation } from "react-i18next";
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
import { BookIcon, BookOpenIcon, CircleHelpIcon, CreditCardIcon, DollarSignIcon, LayoutDashboardIcon, LayoutGridIcon, LogOutIcon, MenuIcon, UserIcon, UsersIcon, WalletIcon } from "../components/icons";
import { useAuth } from "../context/useAuth";
import { useIsMobile } from "../hooks/useIsMobile";
import { NotificationBell } from "../components/NotificationBell";
import { LanguageSwitcher } from "../components/LanguageSwitcher";
import { ThemeToggle } from "../components/ThemeToggle";
import { SkipLink } from "../components/SkipLink";

const { Header, Content, Footer } = Layout;
const { Text } = Typography;

export const MainLayout: React.FC = () => {
  const { token } = theme.useToken();
  const { t } = useTranslation("layout");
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
  const roleLabel = user?.role
    ? t(`common:role.${user.role.toLowerCase()}`, { defaultValue: user.role })
    : "";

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
                  fontSize: 12,
                  textTransform: "uppercase",
                  fontWeight: 700,
                  border: `1px solid ${token.colorBorder}`,
                  backgroundColor: isAdmin
                    ? "var(--c-warning-bg)"
                    : isLecturer
                      ? "var(--c-info-bg)"
                      : "var(--c-surface-sunken)",
                  color: isAdmin
                    ? "var(--c-warning-text)"
                    : isLecturer
                      ? "var(--c-info-text)"
                      : token.colorTextSecondary,
                }}
              >
                {roleLabel}
              </Tag>
            </div>
          )}
        </div>
      ),
    },
    { type: "divider" },
    {
      key: "profile",
      icon: <UserIcon />,
      label: <Link to="/profile">{t("userMenu.profile")}</Link>,
    },
    {
      key: "my-courses",
      icon: <BookOpenIcon />,
      label: <Link to="/my-courses">{t("nav.myCourses")}</Link>,
    },
    {
      key: "my-orders",
      icon: <CreditCardIcon />,
      label: <Link to="/my-orders">{t("userMenu.myOrders")}</Link>,
    },
    ...(isAdmin
      ? [
          {
            key: "admin-dashboard",
            icon: <LayoutDashboardIcon />,
            label: <Link to="/admin/dashboard">{t("userMenu.adminDashboard")}</Link>,
          },
          {
            key: "admin-users",
            icon: <UsersIcon />,
            label: <Link to="/admin/users">{t("nav.userManagement")}</Link>,
          },
          {
            key: "admin-finance",
            icon: <DollarSignIcon />,
            label: <Link to="/admin/finance">{t("nav.financePayouts")}</Link>,
          },
        ]
      : []),
    ...(isLecturer
      ? [
          {
            key: "teacher-courses",
            icon: <LayoutDashboardIcon />,
            label: <Link to="/teacher/courses">{t("nav.teachingWorkspace")}</Link>,
          },
          {
            key: "teacher-revenue",
            icon: <WalletIcon />,
            label: <Link to="/teacher/revenue">{t("nav.revenueWallet")}</Link>,
          },
        ]
      : []),
    { type: "divider" },
    {
      key: "logout",
      danger: true,
      icon: <LogOutIcon />,
      label: t("userMenu.signOut"),
      onClick: handleLogout,
    },
  ];

  const navMenuItems: MenuProps["items"] = [
    // Signed-in users land on the courses page, so "Home" is only for guests
    ...(isAuthenticated
      ? []
      : [
          {
            key: "/",
            icon: <LayoutGridIcon />,
            label: <Link to="/">{t("nav.home")}</Link>,
          },
        ]),
    {
      key: "/courses",
      icon: <BookIcon />,
      label: <Link to="/courses">{t("nav.courses")}</Link>,
    },
    ...(isAuthenticated
      ? [
          {
            key: "/my-courses",
            icon: <BookOpenIcon />,
            label: <Link to="/my-courses">{t("nav.myCourses")}</Link>,
          },
        ]
      : []),
    ...(isLecturer
      ? [
          {
            key: "/teacher/courses",
            icon: <LayoutDashboardIcon />,
            label: <Link to="/teacher/courses">{t("nav.teachingWorkspace")}</Link>,
          },
          {
            key: "/teacher/revenue",
            icon: <WalletIcon />,
            label: <Link to="/teacher/revenue">{t("nav.revenueWallet")}</Link>,
          },
        ]
      : []),
    ...(isAdmin
      ? [
          {
            key: "/admin/dashboard",
            icon: <LayoutDashboardIcon />,
            label: <Link to="/admin/dashboard">{t("nav.dashboard")}</Link>,
          },
          {
            key: "/admin/users",
            icon: <UsersIcon />,
            label: <Link to="/admin/users">{t("nav.userManagement")}</Link>,
          },
          {
            key: "/admin/finance",
            icon: <DollarSignIcon />,
            label: <Link to="/admin/finance">{t("nav.financePayouts")}</Link>,
          },
        ]
      : []),
    {
      key: "/faq",
      icon: <CircleHelpIcon />,
      label: <Link to="/faq">{t("nav.faq")}</Link>,
    },
  ];

  return (
    <Layout
      className="paper-bg"
      style={{ minHeight: "100vh", backgroundColor: token.colorBgLayout }}
    >
      <SkipLink />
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
              <BookIcon style={{ fontSize: 22, color: token.colorText }} />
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
                    background: "var(--c-ink-fixed)",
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
                  fontSize: 12,
                  borderRadius: 9999,
                  backgroundColor: token.colorBgLayout,
                  borderColor: token.colorBorder,
                }}
              >
                {roleLabel}
              </Tag>
            )}

            {!isMobile && <LanguageSwitcher />}
            {!isMobile && <ThemeToggle />}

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
                  boxShadow: "1px 1px 0px 0px var(--c-shadow)",
                }}
              >
                <Avatar
                  style={{
                    backgroundColor: token.colorPrimary,
                    color: "var(--c-ink-fixed)",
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
                aria-label={t("menu")}
                icon={<MenuIcon />}
                onClick={openMenu}
              />
            )}
          </Space>
        ) : isMobile ? (
          <Button
            type="text"
            aria-label={t("menu")}
            icon={<MenuIcon />}
            onClick={openMenu}
          />
        ) : (
          <Space size="small">
            <LanguageSwitcher />
            <ThemeToggle />
            <Link to="/login">
              <Button style={{ fontWeight: 600, borderRadius: 4 }}>
                {t("auth.signIn")}
              </Button>
            </Link>
            <Link to="/register">
              <Button
                type="primary"
                style={{
                  fontWeight: 600,
                  backgroundColor: token.colorPrimary,
                  color: "var(--c-ink-fixed)",
                  border: `1px solid ${token.colorText}`,
                  boxShadow: "1px 1px 0px 0px var(--c-shadow)",
                  borderRadius: 4,
                }}
              >
                {t("auth.getStarted")}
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
        <div style={{ padding: "8px 16px", display: "flex", alignItems: "center", gap: 12 }}>
          <LanguageSwitcher />
          <ThemeToggle />
        </div>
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
              <Button block>{t("auth.signIn")}</Button>
            </Link>
            <Link to="/register" onClick={closeMenu}>
              <Button type="primary" block>
                {t("auth.getStarted")}
              </Button>
            </Link>
          </div>
        )}
      </Drawer>

      {/* Main Body */}
      <Content
        id="main-content"
        style={{
          maxWidth: 1160,
          width: "100%",
          margin: "0 auto",
          padding: isMobile ? "16px" : "32px 24px",
          flex: 1,
        }}
      >
        <div key={location.pathname} className="page-enter">
          <Outlet />
        </div>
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
        <Text type="secondary" style={{ display: "block" }}>
          {t("footer.thesis")}
        </Text>
        <Text type="secondary" style={{ display: "block", marginTop: 4 }}>
          {t("footer.copyright")}
        </Text>
      </Footer>
    </Layout>
  );
};

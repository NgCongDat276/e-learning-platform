import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import {
  Button,
  Typography,
  Space,
  Tag,
  Dropdown,
  Avatar,
  Drawer,
  theme,
} from "antd";
import type { MenuProps } from "antd";
import {
  BookOutlined,
  UserAddOutlined,
  UserOutlined,
  LogoutOutlined,
  DashboardOutlined,
  TeamOutlined,
  CreditCardOutlined,
  WalletOutlined,
  DollarOutlined,
  MenuOutlined,
} from "@ant-design/icons";
import { useAuth } from "../../../context/useAuth";
import { useIsMobile } from "../../../hooks/useIsMobile";
import { NotificationBell } from "../../../components/NotificationBell";
import { LanguageSwitcher } from "../../../components/LanguageSwitcher";
import { ThemeToggle } from "../../../components/ThemeToggle";

const { Text } = Typography;

// Below this width the nav links and auth buttons no longer fit in one row.
const HEADER_COMPACT_WIDTH = 1100;

const NAV_LINKS = [
  { labelKey: "header.nav.courses", to: "/courses" },
  { labelKey: "header.nav.methodology", href: "#methodology" },
  { labelKey: "header.nav.interactive", href: "#interactive-demo" },
  { labelKey: "header.nav.teach", href: "#teach-with-us" },
  { labelKey: "header.nav.faq", href: "#faq" },
];

interface NavLinkProps {
  item: (typeof NAV_LINKS)[number];
  color: string;
  onClick?: () => void;
}

const NavLink: React.FC<NavLinkProps> = ({ item, color, onClick }) => {
  const { t } = useTranslation("home");
  const style = {
    color,
    textDecoration: "none",
    fontWeight: 500,
    fontSize: 14,
    whiteSpace: "nowrap" as const,
  };

  return item.to ? (
    <Link to={item.to} style={style} onClick={onClick}>
      {t(item.labelKey)}
    </Link>
  ) : (
    <a href={item.href} style={style} onClick={onClick}>
      {t(item.labelKey)}
    </a>
  );
};

export const HomeHeader: React.FC = () => {
  const { token } = theme.useToken();
  const { t } = useTranslation("home");
  const { user, isAuthenticated, logout } = useAuth();
  const navigate = useNavigate();
  const isMobile = useIsMobile(HEADER_COMPACT_WIDTH);
  const [menuOpen, setMenuOpen] = useState(false);

  const openMenu = () => setMenuOpen(true);
  const closeMenu = () => setMenuOpen(false);

  const handleLogout = () => {
    logout();
    navigate("/");
  };

  const isAdmin = user?.role?.toLowerCase() === "admin";
  const isLecturer = user?.role?.toLowerCase() === "lecturer";
  const roleLabel = user?.role
    ? t(`common:role.${user.role.toLowerCase()}`, { defaultValue: user.role })
    : "";

  const userMenuItems: MenuProps["items"] = [
    {
      key: "user-info",
      disabled: true,
      label: (
        <div style={{ padding: "6px 4px" }}>
          <Text
            strong
            style={{ display: "block", color: token.colorText, fontSize: 14 }}
          >
            {user?.full_name}
          </Text>
          <Text type="secondary" style={{ fontSize: 12 }}>
            {user?.email}
          </Text>
          {user?.lecturer_request?.status === "pending" && (
            <div style={{ marginTop: 6 }}>
              <Tag
                style={{
                  fontSize: 10,
                  backgroundColor: "var(--c-warning-bg)",
                  color: "var(--c-warning-text)",
                  borderColor: "var(--c-warning-border)",
                  borderRadius: 9999,
                }}
              >
                {t("header.applicantPending")}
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
      label: <Link to="/profile">{t("header.userMenu.accountSettings")}</Link>,
    },
    {
      key: "my-orders",
      icon: <CreditCardOutlined />,
      label: <Link to="/my-orders">{t("header.userMenu.myOrders")}</Link>,
    },
    ...(isAdmin
      ? [
          {
            key: "admin-dashboard",
            icon: <DashboardOutlined />,
            label: <Link to="/admin/dashboard">{t("header.userMenu.adminDashboard")}</Link>,
          },
          {
            key: "admin-users",
            icon: <TeamOutlined />,
            label: <Link to="/admin/users">{t("header.userMenu.userManagement")}</Link>,
          },
          {
            key: "admin-finance",
            icon: <DollarOutlined />,
            label: <Link to="/admin/finance">{t("header.userMenu.financePayouts")}</Link>,
          },
        ]
      : []),
    ...(isLecturer
      ? [
          {
            key: "teacher-courses",
            icon: <DashboardOutlined />,
            label: <Link to="/teacher/courses">{t("header.userMenu.teachingWorkspace")}</Link>,
          },
          {
            key: "teacher-revenue",
            icon: <WalletOutlined />,
            label: <Link to="/teacher/revenue">{t("header.userMenu.revenueWallet")}</Link>,
          },
        ]
      : [
          {
            key: "courses",
            icon: <BookOutlined />,
            label: <Link to="/my-courses">{t("header.userMenu.myCourses")}</Link>,
          },
        ]),
    { type: "divider" },
    {
      key: "logout",
      danger: true,
      icon: <LogoutOutlined />,
      label: t("header.userMenu.signOut"),
      onClick: handleLogout,
    },
  ];

  return (
    <header
      style={{
        borderBottom: `1px solid ${token.colorBorder}`,
        backgroundColor: token.colorBgContainer,
        position: "sticky",
        top: 0,
        zIndex: 100,
      }}
    >
      <div
        style={{
          maxWidth: 1280,
          margin: "0 auto",
          padding: isMobile ? "12px 16px" : "16px 24px",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 16,
        }}
      >
        {/* Brand Logo & Platform Badge */}
        <Link
          to="/"
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: 10,
            textDecoration: "none",
            whiteSpace: "nowrap",
          }}
        >
          <div
            style={{
              width: 34,
              height: 34,
              backgroundColor: "var(--c-ink-fixed)",
              borderRadius: token.borderRadius,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              boxShadow: "var(--shadow-hard)",
            }}
          >
            <BookOutlined style={{ color: token.colorPrimary, fontSize: 18 }} />
          </div>
          <div style={{ display: "flex", alignItems: "baseline", gap: 6 }}>
            <Text
              strong
              style={{
                fontSize: 20,
                letterSpacing: -0.6,
                color: token.colorText,
              }}
            >
              EDUTECH
            </Text>
            <span
              style={{
                fontSize: 11,
                fontWeight: 700,
                backgroundColor: token.colorPrimary,
                color: "var(--c-ink-fixed)",
                padding: "2px 6px",
                borderRadius: token.borderRadius,
                border: `1px solid ${token.colorText}`,
              }}
            >
              LMS
            </span>
          </div>
        </Link>

        {/* Editorial Navigation Links */}
        {!isMobile && (
          <nav style={{ display: "flex", alignItems: "center", gap: 24 }}>
            {NAV_LINKS.map((item) => (
              <NavLink key={item.labelKey} item={item} color={token.colorText} />
            ))}
          </nav>
        )}

        {/* Right Action / Auth Buttons */}
        <div>
          {isAuthenticated && user ? (
            <Space size={isMobile ? "small" : "middle"} align="center">
              {!isMobile && (
                <Tag
                  style={{
                    textTransform: "uppercase",
                    fontWeight: 700,
                    fontSize: 11,
                    borderRadius: 9999,
                    backgroundColor: isAdmin
                      ? "var(--c-warning-bg)"
                      : isLecturer
                        ? "var(--c-info-bg)"
                        : token.colorBgLayout,
                    borderColor: isAdmin
                      ? "#ca8a04"
                      : isLecturer
                        ? "var(--c-info-border)"
                        : token.colorBorder,
                    color: isAdmin
                      ? "var(--c-warning-text)"
                      : isLecturer
                        ? "var(--c-info-text)"
                        : token.colorText,
                    padding: "2px 10px",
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
                    boxShadow: "var(--shadow-hard)",
                  }}
                >
                  <Avatar
                    style={{
                      backgroundColor: token.colorPrimary,
                      color: "var(--c-ink-fixed)",
                      fontWeight: 700,
                    }}
                    size="small"
                    src={user.avatar_url || undefined}
                  >
                    {user.full_name?.charAt(0).toUpperCase() || "U"}
                  </Avatar>
                  {!isMobile && (
                    <Text strong style={{ fontSize: 14 }}>
                      {user.full_name}
                    </Text>
                  )}
                </div>
              </Dropdown>
              {isMobile && (
                <Button
                  type="text"
                  aria-label={t("header.menu")}
                  icon={<MenuOutlined />}
                  onClick={openMenu}
                />
              )}
            </Space>
          ) : isMobile ? (
            <Button
              type="text"
              aria-label={t("header.menu")}
              icon={<MenuOutlined />}
              onClick={openMenu}
            />
          ) : (
            <Space size="small">
              <LanguageSwitcher />
              <ThemeToggle />
              <Link to="/login">
                <Button
                  size="middle"
                  style={{
                    fontWeight: 600,
                    borderRadius: token.borderRadius,
                  }}
                >
                  {t("header.signIn")}
                </Button>
              </Link>
              <Link to="/register">
                <Button
                  type="primary"
                  size="middle"
                  icon={<UserAddOutlined />}
                  style={{
                    fontWeight: 600,
                    borderRadius: token.borderRadius,
                    boxShadow: "var(--shadow-hard)",
                  }}
                >
                  {t("header.getStartedFree")}
                </Button>
              </Link>
            </Space>
          )}
        </div>
      </div>

      <Drawer
        open={menuOpen}
        onClose={closeMenu}
        placement="right"
        size={280}
        title="EDUTECH LMS"
      >
        <nav style={{ display: "flex", flexDirection: "column", gap: 20 }}>
          {NAV_LINKS.map((item) => (
            <NavLink
              key={item.labelKey}
              item={item}
              color={token.colorText}
              onClick={closeMenu}
            />
          ))}
        </nav>
        <div style={{ marginTop: 24, display: "flex", alignItems: "center", gap: 12 }}>
          <LanguageSwitcher />
          <ThemeToggle />
        </div>
        {!isAuthenticated && (
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              gap: 12,
              marginTop: 24,
            }}
          >
            <Link to="/login" onClick={closeMenu}>
              <Button block>{t("header.signIn")}</Button>
            </Link>
            <Link to="/register" onClick={closeMenu}>
              <Button type="primary" block icon={<UserAddOutlined />}>
                {t("header.getStartedFree")}
              </Button>
            </Link>
          </div>
        )}
      </Drawer>
    </header>
  );
};

import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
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

const { Text } = Typography;

const NAV_LINKS = [
  { label: "Khóa học", to: "/courses" },
  { label: "Phương pháp", href: "#methodology" },
  { label: "Trải nghiệm tương tác", href: "#interactive-demo" },
  { label: "Trở thành giảng viên", href: "#teach-with-us" },
  { label: "Câu hỏi thường gặp", href: "#faq" },
];

const ROLE_LABELS: Record<string, string> = {
  admin: "Quản trị viên",
  lecturer: "Giảng viên",
  student: "Học viên",
};

interface NavLinkProps {
  item: (typeof NAV_LINKS)[number];
  color: string;
  onClick?: () => void;
}

const NavLink: React.FC<NavLinkProps> = ({ item, color, onClick }) => {
  const style = {
    color,
    textDecoration: "none",
    fontWeight: 500,
    fontSize: 14,
  };

  return item.to ? (
    <Link to={item.to} style={style} onClick={onClick}>
      {item.label}
    </Link>
  ) : (
    <a href={item.href} style={style} onClick={onClick}>
      {item.label}
    </a>
  );
};

export const HomeHeader: React.FC = () => {
  const { token } = theme.useToken();
  const { user, isAuthenticated, logout } = useAuth();
  const navigate = useNavigate();
  const isMobile = useIsMobile();
  const [menuOpen, setMenuOpen] = useState(false);

  const openMenu = () => setMenuOpen(true);
  const closeMenu = () => setMenuOpen(false);

  const handleLogout = () => {
    logout();
    navigate("/");
  };

  const isAdmin = user?.role?.toLowerCase() === "admin";
  const isLecturer = user?.role?.toLowerCase() === "lecturer";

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
                  backgroundColor: "#fef3c7",
                  color: "#b45309",
                  borderColor: "#fcd34d",
                  borderRadius: 9999,
                }}
              >
                Đơn đang chờ duyệt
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
      label: <Link to="/profile">Cài đặt tài khoản</Link>,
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
      : [
          {
            key: "courses",
            icon: <BookOutlined />,
            label: <Link to="/my-courses">Khóa học của tôi</Link>,
          },
        ]),
    { type: "divider" },
    {
      key: "logout",
      danger: true,
      icon: <LogoutOutlined />,
      label: "Đăng xuất",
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
          maxWidth: 1200,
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
              backgroundColor: token.colorText,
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
                color: token.colorText,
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
          <nav style={{ display: "flex", alignItems: "center", gap: 28 }}>
            {NAV_LINKS.map((item) => (
              <NavLink key={item.label} item={item} color={token.colorText} />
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
                      ? "#fef08a"
                      : isLecturer
                        ? "#e0e7ff"
                        : token.colorBgLayout,
                    borderColor: isAdmin
                      ? "#ca8a04"
                      : isLecturer
                        ? "#a5b4fc"
                        : token.colorBorder,
                    color: isAdmin
                      ? "#713f12"
                      : isLecturer
                        ? "#3730a3"
                        : token.colorText,
                    padding: "2px 10px",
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
                    boxShadow: "var(--shadow-hard)",
                  }}
                >
                  <Avatar
                    style={{
                      backgroundColor: token.colorPrimary,
                      color: token.colorText,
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
                <Button
                  size="middle"
                  style={{
                    fontWeight: 600,
                    borderRadius: token.borderRadius,
                  }}
                >
                  Đăng nhập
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
                  Bắt đầu miễn phí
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
              key={item.label}
              item={item}
              color={token.colorText}
              onClick={closeMenu}
            />
          ))}
        </nav>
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
              <Button block>Đăng nhập</Button>
            </Link>
            <Link to="/register" onClick={closeMenu}>
              <Button type="primary" block icon={<UserAddOutlined />}>
                Bắt đầu miễn phí
              </Button>
            </Link>
          </div>
        )}
      </Drawer>
    </header>
  );
};

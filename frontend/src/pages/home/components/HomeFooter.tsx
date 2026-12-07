import React from 'react';
import { Link } from 'react-router-dom';
import { Row, Col, Typography, Space, theme } from 'antd';
import { BookOutlined } from '@ant-design/icons';

const { Text, Paragraph } = Typography;

export const HomeFooter: React.FC = () => {
  const { token } = theme.useToken();

  return (
    <footer
      style={{
        borderTop: `1px solid ${token.colorBorder}`,
        backgroundColor: token.colorBgContainer,
        padding: '64px 24px 36px 24px',
      }}
    >
      <div style={{ maxWidth: 1200, margin: '0 auto' }}>
        <Row gutter={[48, 36]}>
          <Col xs={24} md={8}>
            <div style={{ display: 'inline-flex', alignItems: 'center', gap: 8, marginBottom: 16 }}>
              <div
                style={{
                  width: 28,
                  height: 28,
                  backgroundColor: token.colorText,
                  borderRadius: token.borderRadius,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <BookOutlined style={{ color: token.colorPrimary, fontSize: 15 }} />
              </div>
              <Text strong style={{ fontSize: 18, letterSpacing: -0.5 }}>
                EDUTECH LMS
              </Text>
            </div>
            <Paragraph type="secondary" style={{ fontSize: 13, lineHeight: 1.6, maxWidth: 320 }}>
              Nền tảng học tập theo phong cách editorial broadsheet dành cho những người làm kỹ thuật nghiêm túc.
              Xây dựng với kiểu chữ chính xác, design token chặt chẽ và chiều sâu thực tiễn.
            </Paragraph>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <span
                style={{
                  width: 8,
                  height: 8,
                  borderRadius: '50%',
                  backgroundColor: token.colorSuccess,
                  display: 'inline-block',
                }}
              />
              <Text type="secondary" style={{ fontSize: 12 }}>
                Mọi hệ thống nền tảng đang hoạt động bình thường (Xuân 2026)
              </Text>
            </div>
          </Col>

          <Col xs={12} sm={8} md={5}>
            <Text
              strong
              style={{
                display: 'block',
                fontSize: 14,
                marginBottom: 14,
                textTransform: 'uppercase',
                letterSpacing: 0.5,
              }}
            >
              Chương trình học
            </Text>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8, fontSize: 13 }}>
              <a href="#curricula" style={{ color: token.colorTextSecondary, textDecoration: 'none' }}>
                Kiến trúc Web
              </a>
              <a href="#curricula" style={{ color: token.colorTextSecondary, textDecoration: 'none' }}>
                Đám mây & Hạ tầng
              </a>
              <a href="#curricula" style={{ color: token.colorTextSecondary, textDecoration: 'none' }}>
                Thuật toán & Khoa học máy tính
              </a>
              <a href="#curricula" style={{ color: token.colorTextSecondary, textDecoration: 'none' }}>
                Bảo mật & Kiểm toán
              </a>
            </div>
          </Col>

          <Col xs={12} sm={8} md={5}>
            <Text
              strong
              style={{
                display: 'block',
                fontSize: 14,
                marginBottom: 14,
                textTransform: 'uppercase',
                letterSpacing: 0.5,
              }}
            >
              Nền tảng
            </Text>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8, fontSize: 13 }}>
              <a href="#methodology" style={{ color: token.colorTextSecondary, textDecoration: 'none' }}>
                Phương pháp
              </a>
              <a href="#interactive-demo" style={{ color: token.colorTextSecondary, textDecoration: 'none' }}>
                Trình mô phỏng tương tác
              </a>
              <a href="#faq" style={{ color: token.colorTextSecondary, textDecoration: 'none' }}>
                Câu hỏi thường gặp
              </a>
              <Link to="/profile" style={{ color: token.colorTextSecondary, textDecoration: 'none' }}>
                Cài đặt tài khoản
              </Link>
            </div>
          </Col>

          <Col xs={24} sm={8} md={6}>
            <Text
              strong
              style={{
                display: 'block',
                fontSize: 14,
                marginBottom: 14,
                textTransform: 'uppercase',
                letterSpacing: 0.5,
              }}
            >
              Giảng viên
            </Text>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8, fontSize: 13 }}>
              <a href="#teach-with-us" style={{ color: token.colorTextSecondary, textDecoration: 'none' }}>
                Đăng ký giảng dạy
              </a>
              <a href="#teach-with-us" style={{ color: token.colorTextSecondary, textDecoration: 'none' }}>
                Tiêu chuẩn sư phạm
              </a>
              <Link to="/teacher/courses" style={{ color: token.colorTextSecondary, textDecoration: 'none' }}>
                Không gian giảng dạy
              </Link>
              <Link to="/admin/users" style={{ color: token.colorTextSecondary, textDecoration: 'none' }}>
                Cổng quản trị
              </Link>
            </div>
          </Col>
        </Row>

        <div
          style={{
            marginTop: 48,
            paddingTop: 24,
            borderTop: `1px solid ${token.colorBorder}`,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: 12,
          }}
        >
          <Text type="secondary" style={{ fontSize: 13 }}>
            EDUTECH LMS © 2026. Xây dựng với hệ thống thiết kế Lime-Marker Editorial Broadsheet & Ant Design Tokens.
          </Text>
          <Space size="middle" style={{ fontSize: 12 }}>
            <span style={{ color: token.colorTextSecondary }}>Tiếng Việt</span>
            <span style={{ color: token.colorTextSecondary }}>Chính sách bảo mật</span>
            <span style={{ color: token.colorTextSecondary }}>Điều khoản dịch vụ</span>
          </Space>
        </div>
      </div>
    </footer>
  );
};

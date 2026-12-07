import React from 'react';
import { Link } from 'react-router-dom';
import { Row, Col, Typography, Tag, Button, theme } from 'antd';
import { SolutionOutlined } from '@ant-design/icons';
import { useAuth } from '../../../context/useAuth';

const { Title, Paragraph, Text } = Typography;

export const TeachWithUsSection: React.FC = () => {
  const { token } = theme.useToken();
  const { isAuthenticated } = useAuth();

  return (
    <section id="teach-with-us" style={{ maxWidth: 1200, margin: '0 auto 80px', padding: '0 24px' }}>
      <div
        style={{
          backgroundColor: '#262626',
          color: '#fcfff7',
          borderRadius: token.borderRadiusLG,
          padding: '56px 48px',
          border: '2px solid #262626',
          boxShadow: '4px 4px 0 0 #a3e635',
        }}
      >
        <Row gutter={[48, 36]} align="middle">
          <Col xs={24} lg={14}>
            <Tag
              style={{
                borderRadius: 9999,
                fontWeight: 700,
                fontSize: 11,
                backgroundColor: token.colorPrimary,
                color: '#262626',
                border: 'none',
                marginBottom: 16,
                textTransform: 'uppercase',
              }}
            >
              Chương trình đối tác giảng viên
            </Tag>
            <Title
              level={2}
              style={{
                color: '#fcfff7',
                fontSize: 'clamp(28px, 4vw, 40px)',
                letterSpacing: -1,
                margin: '0 0 16px 0',
              }}
            >
              Bạn là kỹ sư cao cấp hay nhà giáo dục?{' '}
              <span className="font-editorial" style={{ fontStyle: 'italic', color: token.colorPrimary }}>
                Hãy chia sẻ nghề của bạn.
              </span>
            </Title>
            <Paragraph style={{ color: '#d4d4d4', fontSize: 16, lineHeight: 1.6, marginBottom: 28 }}>
              Chúng tôi duy trì tiêu chuẩn sư phạm cao nhất trong giáo dục kỹ thuật. Đăng ký trở thành giảng viên,
              để đội ngũ của chúng tôi xem xét hồ sơ năng lực và sử dụng không gian soạn khóa học cùng quy trình xử lý video thống nhất.
            </Paragraph>

            <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap' }}>
              <Link to={isAuthenticated ? '/profile' : '/register'}>
                <Button
                  type="primary"
                  size="large"
                  icon={<SolutionOutlined />}
                  style={{
                    height: 46,
                    padding: '0 28px',
                    fontWeight: 600,
                    backgroundColor: token.colorPrimary,
                    borderColor: token.colorPrimary,
                    color: '#262626',
                    boxShadow: '2px 2px 0 0 #ffffff',
                  }}
                >
                  Đăng ký giảng dạy trên Edutech
                </Button>
              </Link>
              <a href="#faq">
                <Button
                  size="large"
                  style={{
                    height: 46,
                    padding: '0 24px',
                    backgroundColor: 'transparent',
                    borderColor: '#737373',
                    color: '#ffffff',
                    fontWeight: 500,
                  }}
                >
                  Xem hướng dẫn
                </Button>
              </a>
            </div>
          </Col>

          <Col xs={24} lg={10}>
            <div
              style={{
                backgroundColor: '#303030',
                borderRadius: token.borderRadiusLG,
                padding: '28px',
                border: '1px solid #404040',
              }}
            >
              <Title level={4} style={{ color: '#ffffff', fontSize: 16, marginBottom: 20 }}>
                Quy trình trở thành giảng viên gồm ba bước
              </Title>

              <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
                <div style={{ display: 'flex', gap: 14 }}>
                  <div
                    style={{
                      width: 28,
                      height: 28,
                      borderRadius: '50%',
                      backgroundColor: token.colorPrimary,
                      color: '#262626',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      fontWeight: 700,
                      fontSize: 13,
                      flexShrink: 0,
                    }}
                  >
                    1
                  </div>
                  <div>
                    <Text strong style={{ color: '#ffffff', fontSize: 14, display: 'block' }}>
                      Đăng ký & nộp hồ sơ năng lực
                    </Text>
                    <Text style={{ color: '#a3a3a3', fontSize: 13 }}>
                      Chọn Giảng viên khi đăng ký và cung cấp bằng cấp, CV chuyên môn cùng lĩnh vực chuyên sâu của bạn.
                    </Text>
                  </div>
                </div>

                <div style={{ display: 'flex', gap: 14 }}>
                  <div
                    style={{
                      width: 28,
                      height: 28,
                      borderRadius: '50%',
                      backgroundColor: token.colorPrimary,
                      color: '#262626',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      fontWeight: 700,
                      fontSize: 13,
                      flexShrink: 0,
                    }}
                  >
                    2
                  </div>
                  <div>
                    <Text strong style={{ color: '#ffffff', fontSize: 14, display: 'block' }}>
                      Quản trị viên xác minh & xét duyệt
                    </Text>
                    <Text style={{ color: '#a3a3a3', fontSize: 13 }}>
                      Đội ngũ quản trị kiểm tra hồ sơ ứng viên để đảm bảo chiều sâu thực tiễn trong ngành.
                    </Text>
                  </div>
                </div>

                <div style={{ display: 'flex', gap: 14 }}>
                  <div
                    style={{
                      width: 28,
                      height: 28,
                      borderRadius: '50%',
                      backgroundColor: token.colorPrimary,
                      color: '#262626',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      fontWeight: 700,
                      fontSize: 13,
                      flexShrink: 0,
                    }}
                  >
                    3
                  </div>
                  <div>
                    <Text strong style={{ color: '#ffffff', fontSize: 14, display: 'block' }}>
                      Xuất bản & tạo doanh thu
                    </Text>
                    <Text style={{ color: '#a3a3a3', fontSize: 13 }}>
                      Truy cập không gian giảng dạy, soạn khóa học, sắp xếp các chương video và hướng dẫn học viên.
                    </Text>
                  </div>
                </div>
              </div>
            </div>
          </Col>
        </Row>
      </div>
    </section>
  );
};

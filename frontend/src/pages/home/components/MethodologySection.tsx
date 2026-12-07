import React from 'react';
import { Row, Col, Typography, Tag, theme } from 'antd';

const { Title, Paragraph, Text } = Typography;

export const MethodologySection: React.FC = () => {
  const { token } = theme.useToken();

  return (
    <section
      id="methodology"
      style={{
        backgroundColor: token.colorBgContainer,
        borderTop: `1px solid ${token.colorBorder}`,
        borderBottom: `1px solid ${token.colorBorder}`,
        padding: '80px 24px',
      }}
    >
      <div style={{ maxWidth: 1200, margin: '0 auto' }}>
        <div style={{ textAlign: 'center', maxWidth: 720, margin: '0 auto 56px' }}>
          <Tag
            style={{
              borderRadius: 9999,
              fontWeight: 600,
              fontSize: 11,
              textTransform: 'uppercase',
              backgroundColor: '#dcfff1',
              borderColor: '#7ee2b8',
              color: '#262626',
              marginBottom: 8,
            }}
          >
            Khung sư phạm
          </Tag>
          <Title level={2} style={{ fontSize: 36, letterSpacing: -1, margin: '6px 0 12px 0' }}>
            Tiêu chuẩn Edutech Broadsheet
          </Title>
          <Text type="secondary" style={{ fontSize: 16 }}>
            Ba nguyên tắc kỹ thuật giúp người làm phần mềm chuyển từ người quan sát thụ động thành người tự chủ xây dựng sản phẩm.
          </Text>
        </div>

        <Row gutter={[32, 32]}>
          <Col xs={24} md={8}>
            <div
              style={{
                padding: '32px 28px',
                backgroundColor: token.colorBgLayout,
                border: `1px solid ${token.colorBorder}`,
                borderRadius: token.borderRadiusLG,
                height: '100%',
              }}
            >
              <div
                style={{
                  fontSize: 48,
                  fontWeight: 800,
                  color: token.colorTextSecondary,
                  lineHeight: 1,
                  marginBottom: 16,
                  fontFamily: 'var(--font-fraunces)',
                  fontStyle: 'italic',
                }}
              >
                01
              </div>
              <Title level={4} style={{ fontSize: 20, marginBottom: 12, letterSpacing: -0.4 }}>
                Kiến trúc Vertical-Slice
              </Title>
              <Paragraph type="secondary" style={{ fontSize: 14, lineHeight: 1.6, margin: 0 }}>
                Chúng tôi không dạy cú pháp rời rạc hay những đoạn mã minh họa gượng ép. Mỗi khóa học xây dựng một ứng dụng hoàn chỉnh từ đầu đến cuối:
                lược đồ cơ sở dữ liệu, xác thực JWT, controller phía backend, bộ nhớ đệm phía client và xử lý tài nguyên trên đám mây.
              </Paragraph>
            </div>
          </Col>

          <Col xs={24} md={8}>
            <div
              style={{
                padding: '32px 28px',
                backgroundColor: token.colorBgLayout,
                border: `1px solid ${token.colorBorder}`,
                borderRadius: token.borderRadiusLG,
                height: '100%',
              }}
            >
              <div
                style={{
                  fontSize: 48,
                  fontWeight: 800,
                  color: token.colorPrimary,
                  lineHeight: 1,
                  marginBottom: 16,
                  fontFamily: 'var(--font-fraunces)',
                  fontStyle: 'italic',
                }}
              >
                02
              </div>
              <Title level={4} style={{ fontSize: 20, marginBottom: 12, letterSpacing: -0.4 }}>
                Bài kiểm tra chẩn đoán chính xác
              </Title>
              <Paragraph type="secondary" style={{ fontSize: 14, lineHeight: 1.6, margin: 0 }}>
                Xem video thụ động chỉ tạo ra ảo giác đã nắm vững kiến thức. Các bài kiểm tra tự động theo từng chương giúp bạn kiểm tra
                khả năng ra quyết định, kèm giải thích ngay lập tức và các mốc chẩn đoán.
              </Paragraph>
            </div>
          </Col>

          <Col xs={24} md={8}>
            <div
              style={{
                padding: '32px 28px',
                backgroundColor: token.colorBgLayout,
                border: `1px solid ${token.colorBorder}`,
                borderRadius: token.borderRadiusLG,
                height: '100%',
              }}
            >
              <div
                style={{
                  fontSize: 48,
                  fontWeight: 800,
                  color: token.colorTextSecondary,
                  lineHeight: 1,
                  marginBottom: 16,
                  fontFamily: 'var(--font-fraunces)',
                  fontStyle: 'italic',
                }}
              >
                03
              </div>
              <Title level={4} style={{ fontSize: 20, marginBottom: 12, letterSpacing: -0.4 }}>
                Giảng viên được kiểm duyệt
              </Title>
              <Paragraph type="secondary" style={{ fontSize: 14, lineHeight: 1.6, margin: 0 }}>
                Ai cũng có thể quay video, nhưng chỉ những chuyên gia đã được xác minh mới giảng dạy trên Edutech. Mỗi đơn đăng ký giảng viên
                đều được quản trị viên đánh giá kỹ lưỡng về bằng cấp, dự án trong hồ sơ năng lực và chiều sâu chuyên môn.
              </Paragraph>
            </div>
          </Col>
        </Row>
      </div>
    </section>
  );
};

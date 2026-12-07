export interface QuizOption {
  id: number;
  text: string;
  isCorrect: boolean;
}

export interface QuizQuestionData {
  prompt: string;
  options: QuizOption[];
  explanation: string;
}

export const QUIZ_DEMO_DATA: QuizQuestionData = {
  prompt:
    'Trong một nền tảng phát video có lưu lượng lớn, vì sao nên tải lên trực tiếp bằng presigned URL thay vì đưa các tệp video lớn đi qua máy chủ API chính?',
  options: [
    {
      id: 0,
      text: 'Loại bỏ hoàn toàn nút thắt về bộ nhớ và băng thông của máy chủ ứng dụng bằng cách chuyển việc tiếp nhận dữ liệu trực tiếp lên kho lưu trữ đám mây.',
      isCorrect: true,
    },
    {
      id: 1,
      text: 'Tự động mã hóa máy trạm của lập trình viên bằng khóa bảo mật phần cứng cục bộ.',
      isCorrect: false,
    },
    {
      id: 2,
      text: 'Chuyển các khung hình video thành ảnh thu nhỏ JPEG ngay bên trong công cụ cơ sở dữ liệu PostgreSQL.',
      isCorrect: false,
    },
    {
      id: 3,
      text: 'Ngăn trình duyệt web thiết lập bất kỳ kết nối HTTPS nào với máy chủ.',
      isCorrect: false,
    },
  ],
  explanation:
    'Chính xác! Presigned URL cấp quyền tải lên có thời hạn trực tiếp tới kho lưu trữ đối tượng trên đám mây (S3/R2), giúp máy chủ API Node.js không bị cạn kiệt bộ nhớ hay quá tải luồng khi truyền hàng gigabyte dữ liệu media.',
};

export interface FaqItem {
  key: string;
  question: string;
  answer: string;
}

export const FAQ_DATA: FaqItem[] = [
  {
    key: '1',
    question: 'Edutech khác gì so với các thư viện video trực tuyến thông thường?',
    answer:
      'Các nền tảng video truyền thống chỉ tập trung vào việc gõ code theo mẫu một cách bề mặt, thiếu bối cảnh kiến trúc. Edutech tổ chức nội dung khóa học theo các lát cắt dọc hoàn chỉnh, trong đó mỗi bài học gắn trực tiếp với thiết kế lược đồ, xử lý lỗi, kiểm tra bảo mật và các bài kiểm tra chẩn đoán tự động theo từng chương.',
  },
  {
    key: '2',
    question: 'Chứng chỉ hoàn thành khóa học có được công nhận và xác minh được không?',
    answer:
      'Có. Khi bạn hoàn thành 100% bài học trong một khóa học đã xuất bản và đạt tối thiểu 80% ở tất cả bài kiểm tra chương, hệ thống sẽ cấp chứng chỉ hoàn thành có chữ ký mật mã cùng đường dẫn xác minh công khai vĩnh viễn.',
  },
  {
    key: '3',
    question: 'Tiêu chí để trở thành giảng viên được duyệt là gì?',
    answer:
      'Ứng viên cần nộp trình độ học vấn (ví dụ: Cử nhân, Thạc sĩ, Tiến sĩ hoặc chứng nhận chuyên gia trong ngành) cùng CV hoặc hồ sơ năng lực hợp lệ. Quản trị viên của nền tảng sẽ xem xét từng đơn để đảm bảo giảng viên có kinh nghiệm thực tế trong ngành hoặc kinh nghiệm giảng dạy. Nếu bị từ chối, ứng viên có thể cập nhật trình độ và đăng ký lại từ trang hồ sơ của mình.',
  },
  {
    key: '4',
    question: 'Tôi có thể học trên cả máy tính và thiết bị di động không?',
    answer:
      'Có. Toàn bộ nền tảng được xây dựng với các thành phần bố cục responsive của Ant Design và CSS hiện đại, cho phép bạn xem bài học, xem lại mã mẫu và làm bài kiểm tra mượt mà trên trình duyệt máy tính, máy tính bảng và màn hình điện thoại.',
  },
];

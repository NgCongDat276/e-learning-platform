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
    'In a high-throughput video streaming platform, why is direct presigned URL upload preferred over routing large video files through your primary API server?',
  options: [
    {
      id: 0,
      text: 'It completely eliminates application server memory & bandwidth bottlenecks by offloading ingestion directly to cloud storage.',
      isCorrect: true,
    },
    {
      id: 1,
      text: 'It automatically encrypts the developer workstation using local hardware security keys.',
      isCorrect: false,
    },
    {
      id: 2,
      text: 'It converts video frames into JPEG thumbnails directly inside the PostgreSQL database engine.',
      isCorrect: false,
    },
    {
      id: 3,
      text: 'It prevents web browsers from establishing any HTTPS connections with the server.',
      isCorrect: false,
    },
  ],
  explanation:
    'Correct! Presigned URLs grant time-limited upload permissions directly to cloud object storage (S3/R2), preventing the Node.js API server from suffering memory exhaustion or thread saturation while transferring gigabytes of media.',
};

export interface FaqItem {
  key: string;
  question: string;
  answer: string;
}

export const FAQ_DATA: FaqItem[] = [
  {
    key: '1',
    question: 'How does Edutech differ from general online video libraries?',
    answer:
      'Traditional video platforms focus on superficial copy-along coding without architectural context. Edutech organizes curricula around full vertical slices, where each lesson connects directly to schema design, error handling, security validations, and chapter-by-chapter automated diagnostic testing.',
  },
  {
    key: '2',
    question: 'Are course completion certificates accredited and verifiable?',
    answer:
      'Yes. Once you complete 100% of the lessons in a published curriculum and score at least 80% on all chapter quizzes, a cryptographically signed completion certificate is issued with a permanent public verification URL.',
  },
  {
    key: '3',
    question: 'What are the criteria for becoming an approved Lecturer?',
    answer:
      "Applicants must submit their academic qualifications (e.g. Bachelor's, Master's, Doctorate, or Industry Expert credentials) and a valid CV or portfolio. Our platform administrators review each application to ensure instructors possess authentic industry or teaching experience. If rejected, candidates can update their qualifications and re-apply from their profile.",
  },
  {
    key: '4',
    question: 'Can I access courses across desktop and mobile devices?',
    answer:
      'Yes. The entire platform is built with responsive Ant Design layout primitives and modern CSS, allowing you to watch lessons, review code samples, and take quizzes seamlessly across desktop browsers, tablets, and mobile screens.',
  },
];

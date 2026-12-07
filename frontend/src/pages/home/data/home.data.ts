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

// prompt / text / explanation / question / answer hold i18n keys in the `home` namespace
export const QUIZ_DEMO_DATA: QuizQuestionData = {
  prompt: 'quiz.prompt',
  options: [
    {
      id: 0,
      text: 'quiz.options.0',
      isCorrect: true,
    },
    {
      id: 1,
      text: 'quiz.options.1',
      isCorrect: false,
    },
    {
      id: 2,
      text: 'quiz.options.2',
      isCorrect: false,
    },
    {
      id: 3,
      text: 'quiz.options.3',
      isCorrect: false,
    },
  ],
  explanation: 'quiz.explanation',
};

export interface FaqItem {
  key: string;
  question: string;
  answer: string;
}

export const FAQ_DATA: FaqItem[] = [
  { key: '1', question: 'faq.items.1.question', answer: 'faq.items.1.answer' },
  { key: '2', question: 'faq.items.2.question', answer: 'faq.items.2.answer' },
  { key: '3', question: 'faq.items.3.question', answer: 'faq.items.3.answer' },
  { key: '4', question: 'faq.items.4.question', answer: 'faq.items.4.answer' },
];

export interface FaqItem {
  key: string;
  question: string;
  answer: string;
}

export const FAQ_DATA: FaqItem[] = Array.from({ length: 8 }, (_, i) => ({
  key: String(i + 1),
  question: `faq.items.${i + 1}.question`,
  answer: `faq.items.${i + 1}.answer`,
}));
